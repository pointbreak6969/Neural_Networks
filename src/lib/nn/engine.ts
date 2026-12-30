import { createRng } from "./preprocessing";
import {
  ActivationType,
  EdgeSnapshot,
  LayerTelemetry,
  NetworkConfig,
  NetworkSnapshot,
  NeuronSnapshot,
  PreprocessedDataset,
  SamplePrediction,
  TrainingMetrics,
} from "./types";

const EPS_BN = 1e-5;
const EPS_ADAM = 1e-8;
const BN_MOMENTUM = 0.1;

function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

function gelu(z: number): number {
  const c = Math.sqrt(2 / Math.PI);
  return 0.5 * z * (1 + Math.tanh(c * (z + 0.044715 * z * z * z)));
}

function geluDeriv(z: number): number {
  const c = Math.sqrt(2 / Math.PI);
  const inner = c * (z + 0.044715 * z * z * z);
  const t = Math.tanh(inner);
  const sech2 = 1 - t * t;
  const dInner = c * (1 + 3 * 0.044715 * z * z);
  return 0.5 * (1 + t) + 0.5 * z * sech2 * dInner;
}

export function applyActivation(z: number, type: ActivationType): number {
  switch (type) {
    case "relu":
      return z > 0 ? z : 0;
    case "leaky_relu":
      return z > 0 ? z : 0.05 * z;
    case "tanh":
      return Math.tanh(z);
    case "sigmoid":
      return sigmoid(z);
    case "gelu":
      return gelu(z);
    case "linear":
      return z;
  }
}

export function activationDerivative(z: number, type: ActivationType): number {
  switch (type) {
    case "relu":
      return z > 0 ? 1 : 0;
    case "leaky_relu":
      return z > 0 ? 1 : 0.05;
    case "tanh": {
      const t = Math.tanh(z);
      return 1 - t * t;
    }
    case "sigmoid": {
      const s = sigmoid(z);
      return s * (1 - s);
    }
    case "gelu":
      return geluDeriv(z);
    case "linear":
      return 1;
  }
}

interface LayerState {
  inSize: number;
  outSize: number;
  isOutput: boolean;
  // Parameters
  W: number[][]; // [inSize][outSize]
  b: number[]; // [outSize]
  gamma: number[]; // [outSize] (used for hidden layers when norm != none)
  beta: number[]; // [outSize]
  // BatchNorm running stats
  runningMean: number[];
  runningVar: number[];
  // Optimizer states (1st & 2nd moments)
  mW: number[][];
  vW: number[][];
  mb: number[];
  vb: number[];
  mGamma: number[];
  vGamma: number[];
  mBeta: number[];
  vBeta: number[];
  // Cached forward pass arrays (for batch size m)
  lastInput: number[][]; // [m][inSize]
  lastZ: number[][]; // [m][outSize] pre-norm
  lastZHat: number[][]; // [m][outSize] normalized
  lastZTilde: number[][]; // [m][outSize] scale+shift
  lastActPreDrop: number[][]; // [m][outSize] after activation
  lastA: number[][]; // [m][outSize] after inverted dropout
  lastDropMask: number[][]; // [m][outSize] 0 or 1/(1-p)
  lastBatchMean: number[]; // [outSize] (BN) or [m] (LN)
  lastBatchVar: number[]; // [outSize] (BN) or [m] (LN)
  lastInvStd: number[];
  // Cached gradients from latest backward pass
  gradW: number[][];
  gradB: number[];
  gradGamma: number[];
  gradBeta: number[];
  lastGradZ: number[][]; // [m][outSize]
  lastGradA: number[][]; // [m][outSize]
}

function zeros2D(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => new Array(cols).fill(0));
}

function clampSafe(v: number, limit = 1e4): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(-limit, Math.min(limit, v));
}

export class NeuralNetworkEngine {
  public inputSize: number;
  public config: NetworkConfig;
  public layers: LayerState[] = [];
  public epoch = 0;
  public stepCount = 0;
  private rng: () => number;
  private seed: number;
  private lastBatchIndices: number[] = [];
  private lastTrainLoss = 0.6931;
  private lastValLoss = 0.6931;
  private lastTrainAcc = 0.5;
  private lastValAcc = 0.5;
  private explodingFlag = false;

  constructor(inputSize: number, config: NetworkConfig, seed = 1337) {
    this.inputSize = inputSize;
    this.config = { ...config, hiddenLayers: [...config.hiddenLayers] };
    this.seed = seed;
    this.rng = createRng(seed);
    this.rebuild(true);
  }

  private randNormal(): number {
    const u1 = Math.max(1e-7, this.rng());
    const u2 = this.rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  private initWeight(inSize: number, outSize: number): number {
    switch (this.config.init) {
      case "zero":
        return 0;
      case "he":
        return this.randNormal() * Math.sqrt(2 / Math.max(1, inSize));
      case "xavier":
        return this.randNormal() * Math.sqrt(2 / Math.max(1, inSize + outSize));
      case "large":
        return this.randNormal() * 2.6;
    }
  }

  private createLayer(
    inSize: number,
    outSize: number,
    isOutput: boolean,
    prev?: LayerState
  ): LayerState {
    const W = zeros2D(inSize, outSize);
    for (let i = 0; i < inSize; i++) {
      for (let j = 0; j < outSize; j++) {
        if (prev && i < prev.inSize && j < prev.outSize) {
          W[i][j] = prev.W[i][j];
        } else {
          W[i][j] = this.initWeight(inSize, outSize);
        }
      }
    }
    const b = new Array(outSize).fill(0);
    const gamma = new Array(outSize).fill(1);
    const beta = new Array(outSize).fill(0);
    const runningMean = new Array(outSize).fill(0);
    const runningVar = new Array(outSize).fill(1);

    if (prev) {
      for (let j = 0; j < Math.min(outSize, prev.outSize); j++) {
        b[j] = prev.b[j];
        gamma[j] = prev.gamma[j];
        beta[j] = prev.beta[j];
        runningMean[j] = prev.runningMean[j];
        runningVar[j] = prev.runningVar[j];
      }
    }

    return {
      inSize,
      outSize,
      isOutput,
      W,
      b,
      gamma,
      beta,
      runningMean,
      runningVar,
      mW: zeros2D(inSize, outSize),
      vW: zeros2D(inSize, outSize),
      mb: new Array(outSize).fill(0),
      vb: new Array(outSize).fill(0),
      mGamma: new Array(outSize).fill(0),
      vGamma: new Array(outSize).fill(0),
      mBeta: new Array(outSize).fill(0),
      vBeta: new Array(outSize).fill(0),
      lastInput: [],
      lastZ: [],
      lastZHat: [],
      lastZTilde: [],
      lastActPreDrop: [],
      lastA: [],
      lastDropMask: [],
      lastBatchMean: new Array(outSize).fill(0),
      lastBatchVar: new Array(outSize).fill(1),
      lastInvStd: new Array(outSize).fill(1),
      gradW: zeros2D(inSize, outSize),
      gradB: new Array(outSize).fill(0),
      gradGamma: new Array(outSize).fill(0),
      gradBeta: new Array(outSize).fill(0),
      lastGradZ: [],
      lastGradA: [],
    };
  }

  public rebuild(resetWeights = true, newSeed?: number): void {
    if (newSeed !== undefined) this.seed = newSeed;
    if (resetWeights) {
      this.rng = createRng(this.seed);
      this.epoch = 0;
      this.stepCount = 0;
      this.explodingFlag = false;
    }

    const sizes = [this.inputSize, ...this.config.hiddenLayers, 1];
    const oldLayers = resetWeights ? [] : this.layers;
    const nextLayers: LayerState[] = [];

    for (let l = 0; l < sizes.length - 1; l++) {
      const isOutput = l === sizes.length - 2;
      const prev = oldLayers[l];
      nextLayers.push(this.createLayer(sizes[l], sizes[l + 1], isOutput, prev));
    }
    this.layers = nextLayers;
  }

  public updateConfig(partial: Partial<NetworkConfig>, preserveWeights = true): void {
    const archChanged =
      partial.hiddenLayers !== undefined &&
      JSON.stringify(partial.hiddenLayers) !==
        JSON.stringify(this.config.hiddenLayers);
    const initChanged = partial.init !== undefined && partial.init !== this.config.init;

    this.config = {
      ...this.config,
      ...partial,
      hiddenLayers: partial.hiddenLayers
        ? [...partial.hiddenLayers]
        : [...this.config.hiddenLayers],
    };

    if (initChanged) {
      this.rebuild(true);
    } else if (archChanged) {
      this.rebuild(!preserveWeights);
    }
  }

  public setInputSize(newInputSize: number, preserveWeights = false): void {
    if (newInputSize !== this.inputSize) {
      this.inputSize = newInputSize;
      this.rebuild(!preserveWeights);
    }
  }

  public setWeight(layerIdx: number, fromIdx: number, toIdx: number, value: number): void {
    const l = this.layers[layerIdx];
    if (!l || fromIdx >= l.inSize || toIdx >= l.outSize) return;
    l.W[fromIdx][toIdx] = value;
  }

  public setBias(layerIdx: number, neuronIdx: number, value: number): void {
    // layerIdx here is network layer index (1..L), so parameter layer is layerIdx - 1
    const l = this.layers[layerIdx - 1];
    if (!l || neuronIdx >= l.outSize) return;
    l.b[neuronIdx] = value;
  }

  public setGamma(layerIdx: number, neuronIdx: number, value: number): void {
    const l = this.layers[layerIdx - 1];
    if (!l || neuronIdx >= l.outSize) return;
    l.gamma[neuronIdx] = value;
  }

  public setBeta(layerIdx: number, neuronIdx: number, value: number): void {
    const l = this.layers[layerIdx - 1];
    if (!l || neuronIdx >= l.outSize) return;
    l.beta[neuronIdx] = value;
  }

  /**
   * Forward pass on a batch X of shape [m][inputSize].
   * Returns predicted probabilities yHat[m].
   */
  public forwardBatch(
    X: number[][],
    isTraining: boolean,
    cacheState = true
  ): number[] {
    const m = X.length;
    let currentA = X;

    for (let lIdx = 0; lIdx < this.layers.length; lIdx++) {
      const layer = this.layers[lIdx];
      const { inSize, outSize, isOutput, W, b, gamma, beta } = layer;
      const useBN = !isOutput && this.config.normalization === "batchnorm";
      const useLN = !isOutput && this.config.normalization === "layernorm";

      // 1. Linear: Z = A_prev @ W + b (note: if useBN, bias cancels mathematically; we still include b unless BN, or show b=0 effect)
      const Z = zeros2D(m, outSize);
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < outSize; j++) {
          let sum = useBN ? 0 : b[j];
          for (let k = 0; k < inSize; k++) {
            sum += currentA[i][k] * W[k][j];
          }
          if (!Number.isFinite(sum) || Math.abs(sum) > 1e4) {
            this.explodingFlag = true;
          }
          Z[i][j] = clampSafe(sum, 500);
        }
      }

      // 2. Normalization (BatchNorm or LayerNorm on hidden layers)
      const ZHat = zeros2D(m, outSize);
      const ZTilde = zeros2D(m, outSize);
      let meanArr: number[] = new Array(outSize).fill(0);
      let varArr: number[] = new Array(outSize).fill(1);
      let invStdArr: number[] = new Array(outSize).fill(1);

      if (useBN) {
        if (isTraining && m > 1) {
          for (let j = 0; j < outSize; j++) {
            let mu = 0;
            for (let i = 0; i < m; i++) mu += Z[i][j];
            mu /= m;

            let v = 0;
            for (let i = 0; i < m; i++) {
              const d = Z[i][j] - mu;
              v += d * d;
            }
            v /= m;

            const invStd = 1 / Math.sqrt(v + EPS_BN);
            meanArr[j] = mu;
            varArr[j] = v;
            invStdArr[j] = invStd;

            // Update running stats for inference (with Bessel's correction m/(m-1))
            if (cacheState) {
              const unbiasedVar = (v * m) / Math.max(1, m - 1);
              layer.runningMean[j] =
                (1 - BN_MOMENTUM) * layer.runningMean[j] + BN_MOMENTUM * mu;
              layer.runningVar[j] =
                (1 - BN_MOMENTUM) * layer.runningVar[j] +
                BN_MOMENTUM * unbiasedVar;
            }

            for (let i = 0; i < m; i++) {
              const zh = (Z[i][j] - mu) * invStd;
              ZHat[i][j] = zh;
              ZTilde[i][j] = gamma[j] * zh + beta[j];
            }
          }
        } else {
          // Inference mode (or single sample): use frozen running statistics!
          for (let j = 0; j < outSize; j++) {
            const mu = layer.runningMean[j];
            const v = layer.runningVar[j];
            const invStd = 1 / Math.sqrt(Math.max(0, v) + EPS_BN);
            meanArr[j] = mu;
            varArr[j] = v;
            invStdArr[j] = invStd;
            for (let i = 0; i < m; i++) {
              const zh = (Z[i][j] - mu) * invStd;
              ZHat[i][j] = zh;
              ZTilde[i][j] = gamma[j] * zh + beta[j];
            }
          }
        }
      } else if (useLN) {
        // LayerNorm: normalize across features j for each sample i independently!
        meanArr = new Array(m).fill(0);
        varArr = new Array(m).fill(1);
        invStdArr = new Array(m).fill(1);
        for (let i = 0; i < m; i++) {
          let mu = 0;
          for (let j = 0; j < outSize; j++) mu += Z[i][j];
          mu /= Math.max(1, outSize);

          let v = 0;
          for (let j = 0; j < outSize; j++) {
            const d = Z[i][j] - mu;
            v += d * d;
          }
          v /= Math.max(1, outSize);
          const invStd = 1 / Math.sqrt(v + EPS_BN);

          meanArr[i] = mu;
          varArr[i] = v;
          invStdArr[i] = invStd;

          for (let j = 0; j < outSize; j++) {
            const zh = (Z[i][j] - mu) * invStd;
            ZHat[i][j] = zh;
            ZTilde[i][j] = gamma[j] * zh + beta[j];
          }
        }
      } else {
        for (let i = 0; i < m; i++) {
          for (let j = 0; j < outSize; j++) {
            ZHat[i][j] = Z[i][j];
            ZTilde[i][j] = Z[i][j];
          }
        }
      }

      // 3. Activation (Sigmoid on output layer for binary classification, chosen activation on hidden)
      const ActPreDrop = zeros2D(m, outSize);
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < outSize; j++) {
          ActPreDrop[i][j] = isOutput
            ? sigmoid(ZTilde[i][j])
            : applyActivation(ZTilde[i][j], this.config.activation);
        }
      }

      // 4. Inverted Dropout (only on hidden layers during training!)
      const A = zeros2D(m, outSize);
      const dropMask = zeros2D(m, outSize);
      const p = !isOutput && isTraining ? this.config.dropoutRate : 0;
      const keepProb = Math.max(0.05, 1 - p);
      const scale = p > 0 ? 1 / keepProb : 1;

      if (p > 0) {
        // Use per-neuron batch mask OR per-sample mask; per-sample mask is true Dropout!
        // Note: For visual clarity on the inspected sample, we store each sample's mask in lastDropMask.
        for (let i = 0; i < m; i++) {
          for (let j = 0; j < outSize; j++) {
            const keep = this.rng() >= p;
            dropMask[i][j] = keep ? scale : 0;
            A[i][j] = ActPreDrop[i][j] * dropMask[i][j];
          }
        }
      } else {
        for (let i = 0; i < m; i++) {
          for (let j = 0; j < outSize; j++) {
            dropMask[i][j] = 1;
            A[i][j] = ActPreDrop[i][j];
          }
        }
      }

      if (cacheState) {
        layer.lastInput = currentA;
        layer.lastZ = Z;
        layer.lastZHat = ZHat;
        layer.lastZTilde = ZTilde;
        layer.lastActPreDrop = ActPreDrop;
        layer.lastA = A;
        layer.lastDropMask = dropMask;
        layer.lastBatchMean = meanArr;
        layer.lastBatchVar = varArr;
        layer.lastInvStd = invStdArr;
      }

      currentA = A;
    }

    return currentA.map((row) => row[0]);
  }

  public computeLoss(yHat: number[], yTrue: number[]): number {
    const m = Math.max(1, yHat.length);
    let total = 0;
    for (let i = 0; i < m; i++) {
      const p = Math.max(1e-7, Math.min(1 - 1e-7, yHat[i]));
      const y = yTrue[i];
      if (this.config.loss === "bce") {
        total += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      } else {
        const diff = yHat[i] - y;
        total += diff * diff;
      }
    }
    return total / m;
  }

  /**
   * Exact backpropagation through all layers including BatchNorm, LayerNorm,
   * Inverted Dropout, Activation derivatives, and L1/L2 penalties.
   */
  public backwardBatch(yHat: number[], yTrue: number[]): void {
    const m = Math.max(1, yHat.length);

    // Output layer gradient dL/dZTilde
    let dA: number[][] = zeros2D(m, 1);
    for (let i = 0; i < m; i++) {
      const yh = yHat[i];
      const y = yTrue[i];
      if (this.config.loss === "bce") {
        // Exact BCE + Sigmoid cancellation: dL/dz = (yHat - y) / m
        // Store directly as upstream into output ZTilde below
        dA[i][0] = (yh - y) / m;
      } else {
        // MSE + Sigmoid: dL/dz = (2/m)*(yHat - y) * yHat*(1 - yHat)
        dA[i][0] = ((2 * (yh - y)) / m) * yh * (1 - yh);
      }
    }

    for (let lIdx = this.layers.length - 1; lIdx >= 0; lIdx--) {
      const layer = this.layers[lIdx];
      const { inSize, outSize, isOutput, W, gamma } = layer;
      const useBN = !isOutput && this.config.normalization === "batchnorm";
      const useLN = !isOutput && this.config.normalization === "layernorm";

      let dZTilde: number[][];
      if (isOutput) {
        // dA already holds dL/dZTilde for output layer
        dZTilde = dA;
        layer.lastGradA = dA;
      } else {
        layer.lastGradA = dA;
        dZTilde = zeros2D(m, outSize);
        for (let i = 0; i < m; i++) {
          for (let j = 0; j < outSize; j++) {
            // Backprop through inverted dropout mask, then activation derivative
            const dPreDrop = dA[i][j] * layer.lastDropMask[i][j];
            const phiPrime = activationDerivative(
              layer.lastZTilde[i][j],
              this.config.activation
            );
            dZTilde[i][j] = clampSafe(dPreDrop * phiPrime, 1e3);
          }
        }
      }

      // Backprop through Normalization (if active on hidden layer)
      let dZ: number[][];
      if (useBN && m > 1 && !this.config.evalMode) {
        dZ = zeros2D(m, outSize);
        for (let j = 0; j < outSize; j++) {
          let sumDGamma = 0;
          let sumDBeta = 0;
          for (let i = 0; i < m; i++) {
            sumDGamma += dZTilde[i][j] * layer.lastZHat[i][j];
            sumDBeta += dZTilde[i][j];
          }
          layer.gradGamma[j] = clampSafe(sumDGamma, 1e3);
          layer.gradBeta[j] = clampSafe(sumDBeta, 1e3);

          const g = gamma[j];
          const sumDZHat = sumDBeta * g;
          const sumDZHatZHat = sumDGamma * g;
          const factor = layer.lastInvStd[j] / m;

          for (let i = 0; i < m; i++) {
            const dzh = dZTilde[i][j] * g;
            dZ[i][j] = clampSafe(
              factor * (m * dzh - sumDZHat - layer.lastZHat[i][j] * sumDZHatZHat),
              1e3
            );
          }
        }
      } else if (useLN) {
        dZ = zeros2D(m, outSize);
        for (let j = 0; j < outSize; j++) {
          let sumDGamma = 0;
          let sumDBeta = 0;
          for (let i = 0; i < m; i++) {
            sumDGamma += dZTilde[i][j] * layer.lastZHat[i][j];
            sumDBeta += dZTilde[i][j];
          }
          layer.gradGamma[j] = clampSafe(sumDGamma, 1e3);
          layer.gradBeta[j] = clampSafe(sumDBeta, 1e3);
        }
        // Per-sample 3-term LayerNorm backward across features j
        for (let i = 0; i < m; i++) {
          let sumDZHat = 0;
          let sumDZHatZHat = 0;
          for (let j = 0; j < outSize; j++) {
            const dzh = dZTilde[i][j] * gamma[j];
            sumDZHat += dzh;
            sumDZHatZHat += dzh * layer.lastZHat[i][j];
          }
          const factor = layer.lastInvStd[i] / Math.max(1, outSize);
          for (let j = 0; j < outSize; j++) {
            const dzh = dZTilde[i][j] * gamma[j];
            dZ[i][j] = clampSafe(
              factor *
                (outSize * dzh - sumDZHat - layer.lastZHat[i][j] * sumDZHatZHat),
              1e3
            );
          }
        }
      } else {
        dZ = dZTilde;
        layer.gradGamma.fill(0);
        layer.gradBeta.fill(0);
      }

      layer.lastGradZ = dZ;

      // Gradients for W and b (plus L1 / L2 penalties unless AdamW decouples L2)
      const decoupleL2 = this.config.optimizer === "adamw";
      for (let k = 0; k < inSize; k++) {
        for (let j = 0; j < outSize; j++) {
          let sum = 0;
          for (let i = 0; i < m; i++) {
            sum += layer.lastInput[i][k] * dZ[i][j];
          }
          const wVal = W[k][j];
          if (!decoupleL2 && this.config.l2Lambda > 0) {
            sum += this.config.l2Lambda * wVal;
          }
          if (this.config.l1Lambda > 0) {
            sum += this.config.l1Lambda * Math.sign(wVal);
          }
          if (Math.abs(sum) > 100) this.explodingFlag = true;
          layer.gradW[k][j] = clampSafe(sum, 100);
        }
      }

      for (let j = 0; j < outSize; j++) {
        if (useBN) {
          layer.gradB[j] = 0;
        } else {
          let sum = 0;
          for (let i = 0; i < m; i++) sum += dZ[i][j];
          layer.gradB[j] = clampSafe(sum, 100);
        }
      }

      // Propagate gradient to previous layer's activation: dA_prev = dZ @ W^T
      if (lIdx > 0) {
        const dAPrev = zeros2D(m, inSize);
        for (let i = 0; i < m; i++) {
          for (let k = 0; k < inSize; k++) {
            let sum = 0;
            for (let j = 0; j < outSize; j++) {
              sum += dZ[i][j] * W[k][j];
            }
            dAPrev[i][k] = clampSafe(sum, 1e3);
          }
        }
        dA = dAPrev;
      }
    }
  }

  private applyParamUpdate(
    val: number,
    grad: number,
    mVal: number,
    vVal: number,
    applyWeightDecay: boolean
  ): [number, number, number] {
    const lr = this.config.learningRate;
    const opt = this.config.optimizer;
    const t = Math.max(1, this.stepCount);

    if (opt === "sgd") {
      return [val - lr * grad, mVal, vVal];
    }
    if (opt === "momentum") {
      const beta = 0.9;
      const newM = beta * mVal + grad;
      return [val - lr * newM, newM, vVal];
    }
    if (opt === "rmsprop") {
      const beta2 = 0.99;
      const newV = beta2 * vVal + (1 - beta2) * grad * grad;
      return [val - (lr * grad) / (Math.sqrt(newV) + EPS_ADAM), mVal, newV];
    }
    // Adam / AdamW
    const beta1 = 0.9;
    const beta2 = 0.999;
    const newM = beta1 * mVal + (1 - beta1) * grad;
    const newV = beta2 * vVal + (1 - beta2) * grad * grad;
    const mHat = newM / (1 - Math.pow(beta1, t));
    const vHat = newV / (1 - Math.pow(beta2, t));
    let nextVal = val - (lr * mHat) / (Math.sqrt(vHat) + EPS_ADAM);
    if (opt === "adamw" && applyWeightDecay && this.config.l2Lambda > 0) {
      nextVal -= lr * this.config.l2Lambda * val;
    }
    return [nextVal, newM, newV];
  }

  public applyOptimizerStep(): void {
    this.stepCount += 1;
    const snapL1 = this.config.l1Lambda > 0;

    for (const layer of this.layers) {
      const { inSize, outSize, isOutput } = layer;
      const useNorm = !isOutput && this.config.normalization !== "none";

      for (let k = 0; k < inSize; k++) {
        for (let j = 0; j < outSize; j++) {
          const [nw, nm, nv] = this.applyParamUpdate(
            layer.W[k][j],
            layer.gradW[k][j],
            layer.mW[k][j],
            layer.vW[k][j],
            true
          );
          // Soft-threshold tiny weights under L1 regularization so pruning becomes crisp!
          if (snapL1 && Math.abs(nw) < this.config.learningRate * this.config.l1Lambda * 0.5) {
            layer.W[k][j] = 0;
          } else {
            layer.W[k][j] = clampSafe(nw, 50);
          }
          layer.mW[k][j] = nm;
          layer.vW[k][j] = nv;
        }
      }

      for (let j = 0; j < outSize; j++) {
        if (!useNorm || this.config.normalization === "layernorm") {
          const [nb, nm, nv] = this.applyParamUpdate(
            layer.b[j],
            layer.gradB[j],
            layer.mb[j],
            layer.vb[j],
            false
          );
          layer.b[j] = clampSafe(nb, 50);
          layer.mb[j] = nm;
          layer.vb[j] = nv;
        }
        if (useNorm) {
          const [ng, nmg, nvg] = this.applyParamUpdate(
            layer.gamma[j],
            layer.gradGamma[j],
            layer.mGamma[j],
            layer.vGamma[j],
            false
          );
          const [nbt, nmbt, nvbt] = this.applyParamUpdate(
            layer.beta[j],
            layer.gradBeta[j],
            layer.mBeta[j],
            layer.vBeta[j],
            false
          );
          layer.gamma[j] = clampSafe(ng, 20);
          layer.mGamma[j] = nmg;
          layer.vGamma[j] = nvg;
          layer.beta[j] = clampSafe(nbt, 20);
          layer.mBeta[j] = nmbt;
          layer.vBeta[j] = nvbt;
        }
      }
    }
  }

  /**
   * Run one full training epoch over shuffled mini-batches of trainIndices,
   * then evaluate train & validation metrics cleanly in eval mode,
   * and leave the final mini-batch cached (including the inspected sample!) so
   * the 3D scene shows live training states (active Dropout, BatchNorm stats, gradients).
   */
  public trainEpoch(dataset: PreprocessedDataset, inspectedSampleIdx = 0): void {
    this.explodingFlag = false;
    const trainIdx = [...dataset.trainIndices];
    if (trainIdx.length === 0) return;

    // Fisher-Yates shuffle
    for (let i = trainIdx.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [trainIdx[i], trainIdx[j]] = [trainIdx[j], trainIdx[i]];
    }

    const bs = Math.max(2, Math.min(this.config.batchSize, trainIdx.length));

    for (let start = 0; start < trainIdx.length; start += bs) {
      const batchIndices = trainIdx.slice(start, start + bs);
      if (batchIndices.length < 2 && trainIdx.length >= 2) continue;
      const X = batchIndices.map((idx) => dataset.samples[idx].features);
      const y = batchIndices.map((idx) => dataset.samples[idx].label);
      const yHat = this.forwardBatch(X, !this.config.evalMode, true);
      this.backwardBatch(yHat, y);
      this.applyOptimizerStep();
    }

    this.epoch += 1;
    this.evaluateAndCache(dataset, inspectedSampleIdx);
  }

  /**
   * Runs a single forward+backward pass on a mini-batch containing inspectedSampleIdx
   * WITHOUT updating weights (used for interactive step-by-step mode and instant parameter edits!).
   */
  public evaluateAndCache(dataset: PreprocessedDataset, inspectedSampleIdx = 0): void {
    const trainX = dataset.trainIndices.map((i) => dataset.samples[i].features);
    const trainY = dataset.trainIndices.map((i) => dataset.samples[i].label);
    const valX = dataset.valIndices.map((i) => dataset.samples[i].features);
    const valY = dataset.valIndices.map((i) => dataset.samples[i].label);

    // Evaluate metrics in deterministic eval mode (no dropout, BN running stats)
    if (trainX.length > 0) {
      const pTrain = this.forwardBatch(trainX, false, false);
      this.lastTrainLoss = this.computeLoss(pTrain, trainY);
      let ok = 0;
      for (let i = 0; i < pTrain.length; i++) {
        if ((pTrain[i] >= 0.5 ? 1 : 0) === trainY[i]) ok++;
      }
      this.lastTrainAcc = ok / pTrain.length;
    }

    if (valX.length > 0) {
      const pVal = this.forwardBatch(valX, false, false);
      this.lastValLoss = this.computeLoss(pVal, valY);
      let ok = 0;
      for (let i = 0; i < pVal.length; i++) {
        if ((pVal[i] >= 0.5 ? 1 : 0) === valY[i]) ok++;
      }
      this.lastValAcc = ok / pVal.length;
    } else {
      this.lastValLoss = this.lastTrainLoss;
      this.lastValAcc = this.lastTrainAcc;
    }

    // Now cache a representative mini-batch starting at inspectedSampleIdx so
    // the 3D scene reflects live Train vs Eval mode (BatchNorm, Dropout, Backprop grads)!
    const safeIdx = Math.max(0, Math.min(inspectedSampleIdx, dataset.samples.length - 1));
    const bs = Math.max(3, Math.min(this.config.batchSize, dataset.samples.length));
    const batchIndices = [safeIdx];
    for (const idx of dataset.trainIndices) {
      if (batchIndices.length >= bs) break;
      if (idx !== safeIdx) batchIndices.push(idx);
    }
    this.lastBatchIndices = batchIndices;
    const X = batchIndices.map((idx) => dataset.samples[idx].features);
    const y = batchIndices.map((idx) => dataset.samples[idx].label);

    const yHat = this.forwardBatch(X, !this.config.evalMode, true);
    this.backwardBatch(yHat, y);
  }

  public predictGrid(
    dataset: PreprocessedDataset,
    resolution = 26
  ): { values: number[]; resolution: number } {
    const nonOutlierX1 = dataset.samples
      .filter((s) => !s.isOutlier)
      .map((s) => s.rawX1);
    const nonOutlierX2 = dataset.samples
      .filter((s) => !s.isOutlier)
      .map((s) => s.imputedX2);
    const min1 = Math.min(...nonOutlierX1);
    const max1 = Math.max(...nonOutlierX1);
    const min2 = Math.min(...nonOutlierX2);
    const max2 = Math.max(...nonOutlierX2);
    const mid1 = (min1 + max1) * 0.5;
    const span1 = Math.max(1e-5, (max1 - min1) * 0.55);
    const mid2 = (min2 + max2) * 0.5;
    const span2 = Math.max(1e-5, (max2 - min2) * 0.55);

    const gridInputs: number[][] = [];
    for (let r = 0; r < resolution; r++) {
      // y goes top (+1.2) to bottom (-1.2)
      const ny = 1.2 - (r / (resolution - 1)) * 2.4;
      const rawX2 = mid2 + ny * span2;
      for (let c = 0; c < resolution; c++) {
        const nx = -1.2 + (c / (resolution - 1)) * 2.4;
        const rawX1 = mid1 + nx * span1;
        gridInputs.push(dataset.transformPoint(rawX1, rawX2, "LA", false));
      }
    }

    const values = this.forwardBatch(gridInputs, false, false);
    return { values, resolution };
  }

  /**
   * Evaluates every sample in the dataset (both Train & Validation) cleanly
   * in deterministic eval mode so the live Output Dataset table shows exact
   * predicted probabilities, classes, residuals, and per-sample losses.
   */
  public evaluateAllSamples(dataset: PreprocessedDataset): SamplePrediction[] {
    if (dataset.samples.length === 0) return [];
    const X = dataset.samples.map((s) => s.features);
    const preds = this.forwardBatch(X, false, false);
    return dataset.samples.map((s, idx) => {
      const pred = preds[idx] ?? 0.5;
      const predClass: 0 | 1 = pred >= 0.5 ? 1 : 0;
      const pSafe = Math.max(1e-7, Math.min(1 - 1e-7, pred));
      const loss =
        this.config.loss === "bce"
          ? -(s.label * Math.log(pSafe) + (1 - s.label) * Math.log(1 - pSafe))
          : (pred - s.label) ** 2;
      return {
        index: idx,
        id: s.id,
        pred,
        predClass,
        label: s.label,
        correct: predClass === s.label,
        error: pred - s.label,
        loss,
      };
    });
  }

  public getSnapshot(dataset: PreprocessedDataset): NetworkSnapshot {
    const sampleIdx = this.lastBatchIndices[0] ?? 0;
    const sample = dataset.samples[sampleIdx] ?? dataset.samples[0];
    const m = Math.max(1, this.lastBatchIndices.length);

    const layerSnapshots: NeuronSnapshot[][] = [];

    // Layer 0: Input Layer
    const inputLayer: NeuronSnapshot[] = sample.features.map((val, j) => ({
      layerIdx: 0,
      neuronIdx: j,
      label: dataset.featureNames[j] ?? `x${j + 1}`,
      kind: "input",
      preAct: val,
      normed: val,
      postNorm: val,
      activation: val,
      bias: 0,
      gamma: 1,
      beta: 0,
      batchMean: 0,
      batchVar: 1,
      runningMean: 0,
      runningVar: 1,
      dropped: false,
      dead: false,
      dropoutScale: 1,
      gradZ: 0,
      gradA: 0,
      gradBias: 0,
      gradGamma: 0,
      gradBeta: 0,
    }));
    layerSnapshots.push(inputLayer);

    // Hidden & Output Layers
    const telemetry: LayerTelemetry[] = [];
    const edges: EdgeSnapshot[] = [];
    let totalWeights = 0;
    let prunedWeights = 0;
    let firstLayerGrad = 0;
    let maxLayerGrad = 0;
    let gradSumAll = 0;

    for (let lIdx = 0; lIdx < this.layers.length; lIdx++) {
      const layer = this.layers[lIdx];
      const netLayerIdx = lIdx + 1;
      const useBN = !layer.isOutput && this.config.normalization === "batchnorm";
      const useLN = !layer.isOutput && this.config.normalization === "layernorm";

      const neurons: NeuronSnapshot[] = [];
      let sumAbsGrad = 0;
      let maxAbsGrad = 0;
      let sumAct = 0;
      let deadCount = 0;
      let droppedCount = 0;

      for (let j = 0; j < layer.outSize; j++) {
        const z = layer.lastZ[0]?.[j] ?? 0;
        const zh = layer.lastZHat[0]?.[j] ?? z;
        const zt = layer.lastZTilde[0]?.[j] ?? z;
        const a = layer.lastA[0]?.[j] ?? 0;
        const mask = layer.lastDropMask[0]?.[j] ?? 1;
        const dropped = !layer.isOutput && mask === 0;
        const dead =
          !layer.isOutput &&
          !dropped &&
          this.config.activation === "relu" &&
          zt <= 0;

        const gZ = layer.lastGradZ[0]?.[j] ?? 0;
        const gA = layer.lastGradA[0]?.[j] ?? 0;

        // Mean abs grad across batch for telemetry
        let neuronBatchGrad = 0;
        for (let i = 0; i < m; i++) {
          neuronBatchGrad += Math.abs(layer.lastGradZ[i]?.[j] ?? 0);
        }
        neuronBatchGrad /= m;
        sumAbsGrad += neuronBatchGrad;
        if (neuronBatchGrad > maxAbsGrad) maxAbsGrad = neuronBatchGrad;

        sumAct += a;
        if (dead) deadCount++;
        if (dropped) droppedCount++;

        neurons.push({
          layerIdx: netLayerIdx,
          neuronIdx: j,
          label: layer.isOutput ? "ŷ (Prob)" : `h${netLayerIdx}.${j + 1}`,
          kind: layer.isOutput ? "output" : "hidden",
          preAct: z,
          normed: zh,
          postNorm: zt,
          activation: a,
          bias: useBN ? 0 : layer.b[j],
          gamma: layer.gamma[j],
          beta: layer.beta[j],
          batchMean: useLN ? (layer.lastBatchMean[0] ?? 0) : (layer.lastBatchMean[j] ?? 0),
          batchVar: useLN ? (layer.lastBatchVar[0] ?? 1) : (layer.lastBatchVar[j] ?? 1),
          runningMean: layer.runningMean[j] ?? 0,
          runningVar: layer.runningVar[j] ?? 1,
          dropped,
          dead,
          dropoutScale: mask,
          gradZ: gZ,
          gradA: gA,
          gradBias: layer.gradB[j] ?? 0,
          gradGamma: layer.gradGamma[j] ?? 0,
          gradBeta: layer.gradBeta[j] ?? 0,
        });
      }

      layerSnapshots.push(neurons);

      const meanAct = sumAct / Math.max(1, layer.outSize);
      const varAct =
        neurons.reduce((s, n) => s + (n.activation - meanAct) ** 2, 0) /
        Math.max(1, layer.outSize);
      const meanAbsGrad = sumAbsGrad / Math.max(1, layer.outSize);

      if (lIdx === 0) firstLayerGrad = meanAbsGrad;
      if (maxAbsGrad > maxLayerGrad) maxLayerGrad = maxAbsGrad;
      gradSumAll += meanAbsGrad;

      const avgBnMean =
        layer.lastBatchMean.reduce((s, v) => s + v, 0) /
        Math.max(1, layer.lastBatchMean.length);
      const avgBnVar =
        layer.lastBatchVar.reduce((s, v) => s + v, 0) /
        Math.max(1, layer.lastBatchVar.length);

      telemetry.push({
        layerIdx: netLayerIdx,
        name: layer.isOutput ? "Output" : `Hidden ${netLayerIdx}`,
        size: layer.outSize,
        meanAbsGrad,
        maxAbsGrad,
        meanAct,
        stdAct: Math.sqrt(varAct),
        deadCount,
        droppedCount,
        bnMean: avgBnMean,
        bnVar: avgBnVar,
      });

      // Build edge snapshots between layerSnapshots[lIdx] -> layerSnapshots[netLayerIdx]
      const prevNeurons = layerSnapshots[lIdx];
      for (let k = 0; k < layer.inSize; k++) {
        for (let j = 0; j < layer.outSize; j++) {
          const w = layer.W[k][j];
          const pruned = Math.abs(w) < 0.02;
          totalWeights++;
          if (pruned) prunedWeights++;
          edges.push({
            id: `e-${lIdx}-${k}-${j}`,
            layerIdx: lIdx,
            fromIdx: k,
            toIdx: j,
            weight: w,
            gradWeight: layer.gradW[k][j] ?? 0,
            pruned,
            dropped: prevNeurons[k].dropped || neurons[j].dropped,
          });
        }
      }
    }

    const outLayer = layerSnapshots[layerSnapshots.length - 1];
    const samplePred = outLayer[0]?.activation ?? 0.5;
    const sampleLoss = this.computeLoss([samplePred], [sample.label]);

    const avgGradNorm = gradSumAll / Math.max(1, telemetry.length);
    let gradHealth: TrainingMetrics["gradHealth"] = "healthy";
    if (this.explodingFlag || maxLayerGrad > 5) {
      gradHealth = "exploding";
    } else if (avgGradNorm < 1e-7) {
      gradHealth = "zero";
    } else if (this.layers.length >= 3 && firstLayerGrad < 0.0012) {
      gradHealth = "vanishing";
    }

    return {
      layers: layerSnapshots,
      edges,
      telemetry,
      metrics: {
        epoch: this.epoch,
        trainLoss: this.lastTrainLoss,
        valLoss: this.lastValLoss,
        trainAcc: this.lastTrainAcc,
        valAcc: this.lastValAcc,
        sparsity: totalWeights > 0 ? prunedWeights / totalWeights : 0,
        gradHealth,
        avgGradNorm,
      },
      sampleId: sample.id,
      sampleIndex: sampleIdx,
      sampleRawX1: sample.rawX1,
      sampleRawX2: sample.rawX2,
      sampleLabel: sample.label,
      samplePred,
      sampleLoss,
      batchSizeUsed: m,
    };
  }
}

import {
  DatasetId,
  NetworkConfig,
  NetworkSnapshot,
  PreprocessConfig,
} from "./types";

export interface Mission {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced" | "Boss";
  xp: number;
  dataset: DatasetId;
  noise: number;
  includeOutlier: boolean;
  initialNetwork: NetworkConfig;
  initialPreprocess: PreprocessConfig;
  briefing: string;
  hint: string;
  formula: string;
  objectiveText: string;
  checkComplete: (
    snap: NetworkSnapshot,
    net: NetworkConfig,
    prep: PreprocessConfig
  ) => boolean;
}

export const MISSIONS: Mission[] = [
  {
    id: "break-linear-wall",
    number: 1,
    title: "Break the Linear Wall",
    subtitle: "Why non-linear activations are mandatory",
    difficulty: "Beginner",
    xp: 100,
    dataset: "xor",
    noise: 0.08,
    includeOutlier: false,
    initialNetwork: {
      hiddenLayers: [4, 4],
      activation: "linear",
      normalization: "none",
      init: "xavier",
      optimizer: "adam",
      loss: "bce",
      learningRate: 0.05,
      dropoutRate: 0,
      l1Lambda: 0,
      l2Lambda: 0,
      evalMode: false,
      batchSize: 16,
    },
    initialPreprocess: {
      scaling: "zscore",
      encoding: "onehot",
      imputation: "median",
    },
    briefing:
      "Right now this 2-hidden-layer network uses Linear activation. Press Play and watch—no matter how long it trains, stacking linear layers collapses into a single straight line and gets stuck around 50% on XOR!",
    hint: "Switch Activation from Linear to ReLU or Tanh, then train until Validation Accuracy exceeds 92%.",
    formula: "W^{(2)}(W^{(1)}x + b^{(1)}) + b^{(2)} = W_{\\text{eff}}x + b_{\\text{eff}}",
    objectiveText: "Reach ≥ 92% Validation Accuracy on XOR",
    checkComplete: (snap, net) =>
      net.activation !== "linear" && snap.metrics.valAcc >= 0.92 && snap.metrics.epoch >= 3,
  },
  {
    id: "escape-symmetry",
    number: 2,
    title: "Escape the Symmetry Trap",
    subtitle: "Why zero weight initialization breaks learning",
    difficulty: "Beginner",
    xp: 120,
    dataset: "circle",
    noise: 0.08,
    includeOutlier: false,
    initialNetwork: {
      hiddenLayers: [5, 4],
      activation: "relu",
      normalization: "none",
      init: "zero",
      optimizer: "adam",
      loss: "bce",
      learningRate: 0.04,
      dropoutRate: 0,
      l1Lambda: 0,
      l2Lambda: 0,
      evalMode: false,
      batchSize: 16,
    },
    initialPreprocess: {
      scaling: "zscore",
      encoding: "onehot",
      imputation: "median",
    },
    briefing:
      "Every weight starts at 0.0! Watch the 3D network: every hidden neuron produces identical outputs, receives identical gradients, and refuses to specialize. Break the symmetry!",
    hint: "Change Initialization from Zero to He (Kaiming) or Xavier, then train to separate the inner and outer rings.",
    formula: "W_{k,j} \\sim \\mathcal{N}\\!\\left(0,\\; \\frac{2}{n_{\\text{in}}}\\right)",
    objectiveText: "Switch away from Zero Init & reach ≥ 92% Val Accuracy on Circle",
    checkComplete: (snap, net) =>
      net.init !== "zero" && snap.metrics.valAcc >= 0.92 && snap.metrics.epoch >= 3,
  },
  {
    id: "vanishing-gradient",
    number: 3,
    title: "Revive the Vanishing Gradient",
    subtitle: "Deep Sigmoid saturation vs. ReLU + BatchNorm",
    difficulty: "Intermediate",
    xp: 150,
    dataset: "circle",
    noise: 0.08,
    includeOutlier: false,
    initialNetwork: {
      hiddenLayers: [5, 5, 5, 5],
      activation: "sigmoid",
      normalization: "none",
      init: "xavier",
      optimizer: "sgd",
      loss: "bce",
      learningRate: 0.15,
      dropoutRate: 0,
      l1Lambda: 0,
      l2Lambda: 0,
      evalMode: false,
      batchSize: 16,
    },
    initialPreprocess: {
      scaling: "zscore",
      encoding: "onehot",
      imputation: "median",
    },
    briefing:
      "This 4-layer Sigmoid network suffers from Vanishing Gradients! Look at the Layer Gradient Meter—since σ'(z) ≤ 0.25, gradients shrink exponentially (0.25⁴ ≈ 0.004) before reaching Layer 1.",
    hint: "Switch Activation to ReLU (or Leaky ReLU / GELU), turn on BatchNorm, and use He Init or Adam to revive early layers.",
    formula: "\\left|\\frac{\\partial L}{\\partial Z^{(1)}}\\right| \\propto \\prod_{l=2}^{L} \\sigma'(z^{(l-1)}) \\le 0.25^{L-1}",
    objectiveText: "Restore healthy gradient flow & reach ≥ 93% Val Accuracy",
    checkComplete: (snap) =>
      snap.metrics.gradHealth === "healthy" &&
      snap.metrics.valAcc >= 0.93 &&
      snap.metrics.epoch >= 5,
  },
  {
    id: "survive-outlier",
    number: 4,
    title: "Survive the Billionaire Outlier",
    subtitle: "Feature scaling on real mixed-scale Loan Approval data",
    difficulty: "Intermediate",
    xp: 160,
    dataset: "loan",
    noise: 0.1,
    includeOutlier: true,
    initialNetwork: {
      hiddenLayers: [4, 3],
      activation: "relu",
      normalization: "none",
      init: "he",
      optimizer: "sgd",
      loss: "bce",
      learningRate: 0.05,
      dropoutRate: 0,
      l1Lambda: 0,
      l2Lambda: 0,
      evalMode: false,
      batchSize: 16,
    },
    initialPreprocess: {
      scaling: "none",
      encoding: "onehot",
      imputation: "median",
    },
    briefing:
      "Income is in $25k–$500k (with a $500,000 billionaire outlier!) while Credit Years is 1–12. With Scaling OFF, the loss contours stretch by >10,000× and raw inputs blow up neurons!",
    hint: "Enable Robust Scaling (Median/IQR) or Z-Score Standardization in Data Preprocessing, then train with Adam or SGD to >85% Val Accuracy.",
    formula: "x' = \\frac{x - \\text{Median}(x)}{Q_3 - Q_1}",
    objectiveText: "Apply Feature Scaling & reach ≥ 85% Val Accuracy on Loan data",
    checkComplete: (snap, _net, prep) =>
      prep.scaling !== "none" && snap.metrics.valAcc >= 0.85 && snap.metrics.epoch >= 5,
  },
  {
    id: "batchnorm-power",
    number: 5,
    title: "Unleash Batch Normalization",
    subtitle: "Smoothing internal distributions with γ and β halos",
    difficulty: "Intermediate",
    xp: 180,
    dataset: "xor",
    noise: 0.1,
    includeOutlier: false,
    initialNetwork: {
      hiddenLayers: [5, 5, 4],
      activation: "tanh",
      normalization: "none",
      init: "large",
      optimizer: "sgd",
      loss: "bce",
      learningRate: 0.08,
      dropoutRate: 0,
      l1Lambda: 0,
      l2Lambda: 0,
      evalMode: false,
      batchSize: 16,
    },
    initialPreprocess: {
      scaling: "zscore",
      encoding: "onehot",
      imputation: "median",
    },
    briefing:
      "Large initial weights push Tanh into flat saturation zones where derivatives vanish. Turn on Batch Normalization to watch the cyan BN halos recenter pre-activations to mean 0, variance 1!",
    hint: "Enable BatchNorm (keep or adjust optimizer) and watch the glowing BN rings rescue the saturated activations!",
    formula: "\\tilde{z}_{i,j} = \\gamma_j \\frac{z_{i,j} - \\mu_{B,j}}{\\sqrt{\\sigma_{B,j}^2 + \\epsilon}} + \\beta_j",
    objectiveText: "Enable BatchNorm & reach ≥ 92% Val Accuracy",
    checkComplete: (snap, net) =>
      net.normalization === "batchnorm" &&
      snap.metrics.valAcc >= 0.92 &&
      snap.metrics.epoch >= 5,
  },
  {
    id: "dropout-regularization",
    number: 6,
    title: "Tame Overfitting with Dropout",
    subtitle: "Watch inverted dropout silence co-adapting neurons",
    difficulty: "Advanced",
    xp: 200,
    dataset: "clusters",
    noise: 0.34,
    includeOutlier: false,
    initialNetwork: {
      hiddenLayers: [7, 7, 5],
      activation: "relu",
      normalization: "none",
      init: "he",
      optimizer: "adam",
      loss: "bce",
      learningRate: 0.04,
      dropoutRate: 0,
      l1Lambda: 0,
      l2Lambda: 0,
      evalMode: false,
      batchSize: 16,
    },
    initialPreprocess: {
      scaling: "zscore",
      encoding: "onehot",
      imputation: "median",
    },
    briefing:
      "This oversized network on noisy data memorizes training noise! Turn on Inverted Dropout (watch neurons phase into red wireframe ghosts during training) and add L2 Weight Decay to keep Validation Loss low.",
    hint: "Set Dropout Rate to 0.2–0.4 and L2 Weight Decay > 0.002, then train and compare Train vs Val Loss.",
    formula: "a_{\\text{drop}} = \\frac{r \\odot a}{1 - p}, \\quad r_j \\sim \\text{Bernoulli}(1 - p)",
    objectiveText: "Use Dropout (≥ 0.2) + L2 Decay & achieve Val Loss < 0.45",
    checkComplete: (snap, net) =>
      net.dropoutRate >= 0.2 &&
      net.l2Lambda > 0 &&
      snap.metrics.valLoss < 0.45 &&
      snap.metrics.epoch >= 8,
  },
  {
    id: "l1-sparsity",
    number: 7,
    title: "Prune to Sparsity (L1 Lasso)",
    subtitle: "Shrink redundant synapses to exact zero in 3D",
    difficulty: "Advanced",
    xp: 220,
    dataset: "circle",
    noise: 0.06,
    includeOutlier: false,
    initialNetwork: {
      hiddenLayers: [6, 6],
      activation: "relu",
      normalization: "batchnorm",
      init: "he",
      optimizer: "adam",
      loss: "bce",
      learningRate: 0.04,
      dropoutRate: 0,
      l1Lambda: 0,
      l2Lambda: 0,
      evalMode: false,
      batchSize: 16,
    },
    initialPreprocess: {
      scaling: "zscore",
      encoding: "onehot",
      imputation: "median",
    },
    briefing:
      "L1 Regularization applies a constant push −λ·sign(w) toward zero, pruning unnecessary connections right out of the 3D graph! Watch unused synapses fade away while accuracy stays high.",
    hint: "Increase L1 Regularization to ~0.008–0.015 and train until ≥ 30% of weights are pruned while keeping ≥ 88% Val Accuracy.",
    formula: "L_{\\text{total}} = L_{\\text{data}} + \\lambda \\sum |w|, \\quad \\frac{\\partial}{\\partial w}|w| = \\text{sign}(w)",
    objectiveText: "Prune ≥ 30% of weights (Sparsity) with ≥ 88% Val Accuracy",
    checkComplete: (snap, net) =>
      net.l1Lambda > 0 &&
      snap.metrics.sparsity >= 0.3 &&
      snap.metrics.valAcc >= 0.88 &&
      snap.metrics.epoch >= 10,
  },
  {
    id: "spiral-boss",
    number: 8,
    title: "Boss: Conquer the Spiral Galaxy",
    subtitle: "Combine architecture, normalization, and AdamW",
    difficulty: "Boss",
    xp: 350,
    dataset: "spiral",
    noise: 0.08,
    includeOutlier: false,
    initialNetwork: {
      hiddenLayers: [3],
      activation: "sigmoid",
      normalization: "none",
      init: "xavier",
      optimizer: "sgd",
      loss: "bce",
      learningRate: 0.05,
      dropoutRate: 0,
      l1Lambda: 0,
      l2Lambda: 0,
      evalMode: false,
      batchSize: 16,
    },
    initialPreprocess: {
      scaling: "zscore",
      encoding: "onehot",
      imputation: "median",
    },
    briefing:
      "The two intertwined spiral arms require deep non-linear folding! Design your own architecture (e.g., 6 → 6 → 5), pick ReLU/GELU/Tanh, enable BatchNorm or LayerNorm, and unleash Adam/AdamW.",
    hint: "Add hidden layers (2–3 layers with 6–8 neurons each), switch to Tanh/ReLU/GELU + BatchNorm + AdamW (lr ≈ 0.03–0.05), and train!",
    formula: "\\theta_{t+1} = \\theta_t - \\eta \\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t} + \\epsilon} - \\eta\\lambda\\theta_t",
    objectiveText: "Reach ≥ 90% Validation Accuracy on the Spiral Galaxy",
    checkComplete: (snap) => snap.metrics.valAcc >= 0.9 && snap.metrics.epoch >= 10,
  },
];

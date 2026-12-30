export type ActivationType =
  | "relu"
  | "leaky_relu"
  | "tanh"
  | "sigmoid"
  | "gelu"
  | "linear";

export type NormalizationType = "none" | "batchnorm" | "layernorm";

export type InitType = "he" | "xavier" | "zero" | "large";

export type OptimizerType = "sgd" | "momentum" | "rmsprop" | "adam" | "adamw";

export type LossType = "bce" | "mse";

export type ScalingType = "none" | "zscore" | "minmax" | "robust";

export type EncodingType = "onehot" | "ordinal" | "target";

export type ImputationType = "median" | "mean_flag" | "zero";

export type DatasetId = "exam" | "xor" | "circle" | "spiral" | "loan" | "clusters";

export type CityCategory = "NYC" | "LA" | "Chicago";

export type StepPhase =
  | "idle"
  | "forward"
  | "normalize"
  | "loss"
  | "backward"
  | "update";

export interface RawDataPoint {
  id: string;
  rawX1: number;
  rawX2: number;
  category?: CityCategory;
  missingX2?: boolean;
  label: 0 | 1;
  split: "train" | "val";
  isOutlier?: boolean;
}

export interface PreprocessConfig {
  scaling: ScalingType;
  encoding: EncodingType;
  imputation: ImputationType;
}

export interface FeatureStats {
  name: string;
  mean: number;
  std: number;
  min: number;
  max: number;
  median: number;
  q1: number;
  q3: number;
  iqr: number;
}

export interface ProcessedSample {
  id: string;
  rawX1: number;
  rawX2: number;
  imputedX2: number;
  wasMissingX2: boolean;
  category?: CityCategory;
  features: number[];
  plotX: number; // 2D display x in [-1, 1] or scaled view
  plotY: number;
  label: 0 | 1;
  split: "train" | "val";
  isOutlier?: boolean;
}

export interface PreprocessedDataset {
  samples: ProcessedSample[];
  trainIndices: number[];
  valIndices: number[];
  featureNames: string[];
  stats: [FeatureStats, FeatureStats];
  targetMap: Record<CityCategory, number>;
  missingTrainCount: number;
  conditionNumberApprox: number;
  hasCategories: boolean;
  hasMissing: boolean;
  transformPoint: (
    rawX1: number,
    rawX2: number,
    category?: CityCategory,
    missingX2?: boolean
  ) => number[];
}

export interface NetworkConfig {
  hiddenLayers: number[];
  activation: ActivationType;
  normalization: NormalizationType;
  init: InitType;
  optimizer: OptimizerType;
  loss: LossType;
  learningRate: number;
  dropoutRate: number;
  l1Lambda: number;
  l2Lambda: number;
  evalMode: boolean;
  batchSize: number;
}

export interface NeuronSnapshot {
  layerIdx: number;
  neuronIdx: number;
  label: string;
  kind: "input" | "hidden" | "output";
  preAct: number; // z before norm
  normed: number; // z_hat after norm
  postNorm: number; // z_tilde = gamma * z_hat + beta
  activation: number; // a after activation (and inverted dropout)
  bias: number;
  gamma: number;
  beta: number;
  batchMean: number;
  batchVar: number;
  runningMean: number;
  runningVar: number;
  dropped: boolean;
  dead: boolean;
  dropoutScale: number;
  gradZ: number;
  gradA: number;
  gradBias: number;
  gradGamma: number;
  gradBeta: number;
}

export interface EdgeSnapshot {
  id: string;
  layerIdx: number; // weight matrix index: connects layerIdx -> layerIdx + 1
  fromIdx: number;
  toIdx: number;
  weight: number;
  gradWeight: number;
  pruned: boolean;
  dropped: boolean;
}

export interface LayerTelemetry {
  layerIdx: number;
  name: string;
  size: number;
  meanAbsGrad: number;
  maxAbsGrad: number;
  meanAct: number;
  stdAct: number;
  deadCount: number;
  droppedCount: number;
  bnMean: number;
  bnVar: number;
}

export interface TrainingMetrics {
  epoch: number;
  trainLoss: number;
  valLoss: number;
  trainAcc: number;
  valAcc: number;
  sparsity: number; // fraction of weights with |w| < 0.02
  gradHealth: "healthy" | "vanishing" | "exploding" | "zero";
  avgGradNorm: number;
}

export interface NetworkSnapshot {
  layers: NeuronSnapshot[][];
  edges: EdgeSnapshot[];
  telemetry: LayerTelemetry[];
  metrics: TrainingMetrics;
  sampleId: string;
  sampleIndex: number;
  sampleRawX1: number;
  sampleRawX2: number;
  sampleLabel: 0 | 1;
  samplePred: number;
  sampleLoss: number;
  batchSizeUsed: number;
}

export interface ConceptEvent {
  id: string;
  title: string;
  badge: string;
  tone: "cyan" | "amber" | "rose" | "emerald" | "violet";
  summary: string;
  formula: string;
  detail: string;
}

export interface SelectedElement {
  type: "neuron" | "edge";
  layerIdx: number;
  neuronIdx?: number;
  fromIdx?: number;
  toIdx?: number;
}

export interface SamplePrediction {
  index: number;
  id: string;
  pred: number;
  predClass: 0 | 1;
  label: 0 | 1;
  correct: boolean;
  error: number; // pred - label
  loss: number;
}

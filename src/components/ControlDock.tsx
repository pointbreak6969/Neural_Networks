"use client";

import React, { useState } from "react";
import { Minus, Plus } from "lucide-react";
import {
  ActivationType,
  DatasetId,
  EncodingType,
  ImputationType,
  InitType,
  LossType,
  NetworkConfig,
  NormalizationType,
  OptimizerType,
  PreprocessConfig,
  ScalingType,
} from "@/lib/nn/types";

interface ControlDockProps {
  activeTab?: DockTab;
  onTabChange?: (tab: DockTab) => void;
  datasetId: DatasetId;
  noise: number;
  preprocessConfig: PreprocessConfig;
  networkConfig: NetworkConfig;
  hasCategories: boolean;
  hasMissing: boolean;
  onChangeDataset: (id: DatasetId) => void;
  onChangeNoise: (noise: number) => void;
  onChangePreprocess: (patch: Partial<PreprocessConfig>) => void;
  onChangeNetwork: (patch: Partial<NetworkConfig>, resetWeights?: boolean) => void;
  onAddLayer: () => void;
  onRemoveLayer: () => void;
  onChangeLayerSize: (hiddenIdx: number, delta: number) => void;
}

export type DockTab = "brain" | "data" | "train";

export const ControlDock: React.FC<ControlDockProps> = ({
  activeTab,
  onTabChange,
  datasetId,
  noise,
  preprocessConfig,
  networkConfig,
  hasCategories,
  hasMissing,
  onChangeDataset,
  onChangeNoise,
  onChangePreprocess,
  onChangeNetwork,
  onAddLayer,
  onRemoveLayer,
  onChangeLayerSize,
}) => {
  const [internalTab, setInternalTab] = useState<DockTab>("brain");
  const tab = activeTab ?? internalTab;
  const setTab = (next: DockTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  const segBtn = (active: boolean, disabled = false) =>
    `h-8 rounded-[5px] px-2 text-xs font-medium transition ${
      disabled
        ? "cursor-not-allowed text-[var(--text-muted)] opacity-45"
        : active
        ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-white/15"
        : "text-[var(--text-secondary)] hover:bg-white/[0.04] hover:text-[var(--text-primary)]"
    }`;

  return (
    <div className="flex h-full flex-col bg-[var(--bg-panel)]">
      {/* Crisp Underline Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Network configuration categories"
        className="grid grid-cols-3 border-b border-[var(--border-subtle)] px-2"
      >
        {(
          [
            ["brain", "Network"],
            ["data", "Data"],
            ["train", "Training"],
          ] as [DockTab, string][]
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`relative h-10 text-xs font-semibold transition ${
                active
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-[2px] bg-[#F0C674]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Flat Hairline-Separated Controls */}
      <div className="flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto">
        {tab === "brain" && (
          <>
            {/* Topology Builder */}
            <section className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                  Hidden Layers
                  <span className="ml-1.5 font-mono text-[var(--text-secondary)] tabular-nums">
                    ({networkConfig.hiddenLayers.length})
                  </span>
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onRemoveLayer}
                    disabled={networkConfig.hiddenLayers.length === 0}
                    aria-label="Remove last hidden layer"
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onAddLayer}
                    disabled={networkConfig.hiddenLayers.length >= 4}
                    aria-label="Add hidden layer"
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {networkConfig.hiddenLayers.length === 0 ? (
                <p className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2.5 text-xs text-[#F0C674]">
                  0 hidden layers — pure linear logistic regression.
                </p>
              ) : (
                <div className="space-y-2">
                  {networkConfig.hiddenLayers.map((size, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-md bg-[var(--bg-inset)] px-3 py-1.5"
                    >
                      <span className="text-xs text-[var(--text-secondary)]">
                        Layer {idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onChangeLayerSize(idx, -1)}
                          disabled={size <= 1}
                          aria-label={`Remove neuron from hidden layer ${idx + 1}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <span className="w-5 text-center font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                          {size}
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeLayerSize(idx, 1)}
                          disabled={size >= 8}
                          aria-label={`Add neuron to hidden layer ${idx + 1}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Activation Function */}
            <section className="p-4">
              <h2 className="mb-2.5 text-xs font-semibold text-[var(--text-primary)]">
                Activation Function
              </h2>
              <div className="grid grid-cols-3 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                {(
                  [
                    ["relu", "ReLU"],
                    ["leaky_relu", "Leaky"],
                    ["tanh", "Tanh"],
                    ["sigmoid", "Sigmoid"],
                    ["gelu", "GELU"],
                    ["linear", "Linear"],
                  ] as [ActivationType, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={networkConfig.activation === id}
                    onClick={() => onChangeNetwork({ activation: id })}
                    className={segBtn(networkConfig.activation === id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {networkConfig.activation === "linear" && (
                <p className="mt-2 text-xs text-[#E06C75]">
                  Linear layers collapse into a single hyperplane.
                </p>
              )}
            </section>

            {/* Internal Normalization */}
            <section className="p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                  Normalization
                </h2>
                <span className="font-mono text-xs text-[var(--text-secondary)]">
                  {networkConfig.normalization === "batchnorm"
                    ? "μ_B, σ²_B"
                    : networkConfig.normalization === "layernorm"
                    ? "per-sample"
                    : "raw z"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                {(
                  [
                    ["none", "Off"],
                    ["batchnorm", "BatchNorm"],
                    ["layernorm", "LayerNorm"],
                  ] as [NormalizationType, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={networkConfig.normalization === id}
                    onClick={() => onChangeNetwork({ normalization: id })}
                    className={segBtn(networkConfig.normalization === id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            {/* Weight Initialization */}
            <section className="p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                  Weight Initialization
                </h2>
                <span className="text-xs text-[var(--text-muted)]">Resets</span>
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                {(
                  [
                    ["he", "He (ReLU)"],
                    ["xavier", "Xavier"],
                    ["zero", "All Zeros"],
                    ["large", "Large σ=2.6"],
                  ] as [InitType, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={networkConfig.init === id}
                    onClick={() => onChangeNetwork({ init: id }, true)}
                    className={segBtn(networkConfig.init === id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === "data" && (
          <>
            {/* Dataset */}
            <section className="p-4">
              <h2 className="mb-2.5 text-xs font-semibold text-[var(--text-primary)]">
                Dataset
              </h2>
              <div className="grid grid-cols-2 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                {(
                  [
                    ["exam", "Students"],
                    ["xor", "XOR"],
                    ["circle", "Ring"],
                    ["spiral", "Spiral"],
                    ["loan", "Loan Data"],
                    ["clusters", "Noisy Clusters"],
                  ] as [DatasetId, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={datasetId === id}
                    onClick={() => onChangeDataset(id)}
                    className={segBtn(datasetId === id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                Students is the class from the course. Loan Data mixes raw Income ($25k–$125k), missing Credit Years, and City categories.
              </p>

              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="noise-slider" className="text-xs text-[var(--text-secondary)]">
                    Sample Noise
                  </label>
                  <span className="font-mono text-xs text-[var(--text-primary)] tabular-nums">
                    {noise.toFixed(2)}
                  </span>
                </div>
                <input
                  id="noise-slider"
                  type="range"
                  min={0}
                  max={0.45}
                  step={0.02}
                  value={noise}
                  onChange={(e) => onChangeNoise(parseFloat(e.target.value))}
                  className="lab-slider"
                />
              </div>
            </section>

            {/* Feature Scaling */}
            <section className="p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                  Feature Scaling
                </h2>
                <span className="text-xs text-[var(--text-muted)]">Train-fit</span>
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                {(
                  [
                    ["none", "None (Raw)"],
                    ["zscore", "Z-Score"],
                    ["minmax", "Min-Max"],
                    ["robust", "Robust IQR"],
                  ] as [ScalingType, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={preprocessConfig.scaling === id}
                    onClick={() => onChangePreprocess({ scaling: id })}
                    className={segBtn(preprocessConfig.scaling === id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            {/* Categorical Encoding */}
            <section className="p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                  Categorical Encoding
                </h2>
                {!hasCategories && (
                  <span className="text-xs text-[var(--text-muted)]">Loan only</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                {(
                  [
                    ["onehot", "One-Hot"],
                    ["ordinal", "Ordinal"],
                    ["target", "Target"],
                  ] as [EncodingType, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    disabled={!hasCategories}
                    aria-pressed={preprocessConfig.encoding === id}
                    onClick={() => onChangePreprocess({ encoding: id })}
                    className={segBtn(preprocessConfig.encoding === id, !hasCategories)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            {/* Missing Imputation */}
            <section className="p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                  Missing Imputation
                </h2>
                {!hasMissing && (
                  <span className="text-xs text-[var(--text-muted)]">Loan only</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                {(
                  [
                    ["median", "Median"],
                    ["mean_flag", "Mean+Flag"],
                    ["zero", "Zero"],
                  ] as [ImputationType, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    disabled={!hasMissing}
                    aria-pressed={preprocessConfig.imputation === id}
                    onClick={() => onChangePreprocess({ imputation: id })}
                    className={segBtn(preprocessConfig.imputation === id, !hasMissing)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === "train" && (
          <>
            {/* Optimizer & Loss */}
            <section className="space-y-4 p-4">
              <div>
                <h2 className="mb-2.5 text-xs font-semibold text-[var(--text-primary)]">
                  Optimizer
                </h2>
                <div className="grid grid-cols-3 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                  {(
                    [
                      ["sgd", "SGD"],
                      ["momentum", "Momentum"],
                      ["rmsprop", "RMSProp"],
                      ["adam", "Adam"],
                      ["adamw", "AdamW"],
                    ] as [OptimizerType, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={networkConfig.optimizer === id}
                      onClick={() => onChangeNetwork({ optimizer: id })}
                      className={segBtn(networkConfig.optimizer === id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="mb-2.5 text-xs font-semibold text-[var(--text-primary)]">
                  Loss Function
                </h2>
                <div className="grid grid-cols-2 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                  {(
                    [
                      ["bce", "Cross-Entropy"],
                      ["mse", "MSE"],
                    ] as [LossType, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={networkConfig.loss === id}
                      onClick={() => onChangeNetwork({ loss: id })}
                      className={segBtn(networkConfig.loss === id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Learning Rate & Batch Size */}
            <section className="space-y-4 p-4">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="lr-slider" className="text-xs font-semibold text-[var(--text-primary)]">
                    Learning Rate (η)
                  </label>
                  <span className="font-mono text-xs text-[var(--text-primary)] tabular-nums">
                    {networkConfig.learningRate.toFixed(3)}
                  </span>
                </div>
                <input
                  id="lr-slider"
                  type="range"
                  min={0.002}
                  max={0.3}
                  step={0.002}
                  value={networkConfig.learningRate}
                  onChange={(e) =>
                    onChangeNetwork({ learningRate: parseFloat(e.target.value) })
                  }
                  className="lab-slider"
                />
              </div>

              <div>
                <h2 className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                  Mini-Batch Size (m)
                </h2>
                <div className="grid grid-cols-5 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
                  {[4, 8, 16, 32, 64].map((bs) => (
                    <button
                      key={bs}
                      type="button"
                      aria-pressed={networkConfig.batchSize === bs}
                      onClick={() => onChangeNetwork({ batchSize: bs })}
                      className={segBtn(networkConfig.batchSize === bs)}
                    >
                      {bs}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Regularization: Dropout, L2, L1 */}
            <section className="space-y-4 p-4">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="dropout-slider" className="text-xs font-semibold text-[var(--text-primary)]">
                    Inverted Dropout (p)
                  </label>
                  <span className="font-mono text-xs text-[#E06C75] tabular-nums">
                    {(networkConfig.dropoutRate * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  id="dropout-slider"
                  type="range"
                  min={0}
                  max={0.65}
                  step={0.05}
                  value={networkConfig.dropoutRate}
                  onChange={(e) =>
                    onChangeNetwork({ dropoutRate: parseFloat(e.target.value) })
                  }
                  className="lab-slider"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="l2-slider" className="text-xs font-semibold text-[var(--text-primary)]">
                    L2 Weight Decay (λ₂)
                  </label>
                  <span className="font-mono text-xs text-[var(--text-primary)] tabular-nums">
                    {networkConfig.l2Lambda.toFixed(4)}
                  </span>
                </div>
                <input
                  id="l2-slider"
                  type="range"
                  min={0}
                  max={0.04}
                  step={0.001}
                  value={networkConfig.l2Lambda}
                  onChange={(e) =>
                    onChangeNetwork({ l2Lambda: parseFloat(e.target.value) })
                  }
                  className="lab-slider"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="l1-slider" className="text-xs font-semibold text-[var(--text-primary)]">
                    L1 Sparsity / Prune (λ₁)
                  </label>
                  <span className="font-mono text-xs text-[var(--text-primary)] tabular-nums">
                    {networkConfig.l1Lambda.toFixed(4)}
                  </span>
                </div>
                <input
                  id="l1-slider"
                  type="range"
                  min={0}
                  max={0.025}
                  step={0.001}
                  value={networkConfig.l1Lambda}
                  onChange={(e) =>
                    onChangeNetwork({ l1Lambda: parseFloat(e.target.value) })
                  }
                  className="lab-slider"
                />
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

"use client";

import React from "react";
import { X } from "lucide-react";
import {
  NetworkConfig,
  NetworkSnapshot,
  SelectedElement,
} from "@/lib/nn/types";
import { MathFormula } from "./MathFormula";

interface LiveMathInspectorProps {
  snapshot: NetworkSnapshot;
  config: NetworkConfig;
  selected: SelectedElement | null;
  onClearSelection: () => void;
  onEditWeight: (layerIdx: number, fromIdx: number, toIdx: number, val: number) => void;
  onEditBias: (layerIdx: number, neuronIdx: number, val: number) => void;
  onEditGamma: (layerIdx: number, neuronIdx: number, val: number) => void;
  onEditBeta: (layerIdx: number, neuronIdx: number, val: number) => void;
}

export const LiveMathInspector: React.FC<LiveMathInspectorProps> = ({
  snapshot,
  config,
  selected,
  onClearSelection,
  onEditWeight,
  onEditBias,
  onEditGamma,
  onEditBeta,
}) => {
  if (!selected) {
    const outNeuron = snapshot.layers[snapshot.layers.length - 1]?.[0];
    const p = outNeuron?.activation ?? 0.5;
    const z = outNeuron?.preAct ?? 0;
    const y = snapshot.sampleLabel;
    const lossLatex =
      config.loss === "bce"
        ? `\\ell = -\\big[${y}\\ln(${p.toFixed(3)}) + ${1 - y}\\ln(${(1 - p).toFixed(3)})\\big] = ${snapshot.sampleLoss.toFixed(4)}`
        : `\\ell = (${p.toFixed(3)} - ${y})^2 = ${snapshot.sampleLoss.toFixed(4)}`;

    return (
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Output Evaluation
          </span>
          <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
            y = {y} · ŷ = {p.toFixed(3)}
          </span>
        </div>

        <div className="space-y-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          <div className="overflow-x-auto text-sm">
            <MathFormula
              latex={`\\hat{y} = \\sigma(${z.toFixed(2)}) = ${p.toFixed(4)}`}
            />
          </div>
          <div className="overflow-x-auto border-t border-[var(--border-subtle)] pt-2 text-xs">
            <MathFormula latex={lossLatex} />
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          Click any sphere or curved synapse in the 3D network to inspect its live dot product, BatchNorm stats, and adjust weights, bias, γ, or β manually.
        </p>
      </div>
    );
  }

  // SYNAPSE INSPECTOR
  if (selected.type === "edge") {
    const edge = snapshot.edges.find(
      (e) =>
        e.layerIdx === selected.layerIdx &&
        e.fromIdx === selected.fromIdx &&
        e.toIdx === selected.toIdx
    );
    if (!edge) return null;

    const fromNeuron = snapshot.layers[edge.layerIdx]?.[edge.fromIdx];
    const toNeuron = snapshot.layers[edge.layerIdx + 1]?.[edge.toIdx];
    const contrib = (fromNeuron?.activation ?? 0) * edge.weight;

    return (
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold text-[#F0C674]">
            Synapse · {fromNeuron?.label} → {toNeuron?.label}
          </div>
          <button
            type="button"
            onClick={onClearSelection}
            aria-label="Clear synapse selection"
            className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs">
          <MathFormula
            latex={`a_{\\text{in}} \\cdot w = (${(fromNeuron?.activation ?? 0).toFixed(2)})(${edge.weight.toFixed(3)}) = ${contrib.toFixed(3)}`}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="weight-override" className="text-xs font-medium text-[var(--text-primary)]">
              Weight (w)
            </label>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-[#F0C674] tabular-nums">
                {edge.weight.toFixed(3)}
              </span>
              <button
                type="button"
                onClick={() =>
                  onEditWeight(edge.layerIdx, edge.fromIdx, edge.toIdx, 0)
                }
                className="rounded border border-[var(--border-default)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs text-[var(--text-secondary)] hover:border-[#E06C75]/50 hover:text-[#E06C75]"
              >
                Prune (0)
              </button>
            </div>
          </div>
          <input
            id="weight-override"
            type="range"
            min={-3.5}
            max={3.5}
            step={0.05}
            value={Math.max(-3.5, Math.min(3.5, edge.weight))}
            onChange={(e) =>
              onEditWeight(
                edge.layerIdx,
                edge.fromIdx,
                edge.toIdx,
                parseFloat(e.target.value)
              )
            }
            className="lab-slider"
          />
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 font-mono text-xs tabular-nums">
          <span className="text-[var(--text-secondary)]">
            ∂L/∂w <span className="text-[#E06C75]">{edge.gradWeight.toFixed(4)}</span>
          </span>
          <span
            className={
              edge.dropped
                ? "text-[#E06C75]"
                : edge.pruned
                ? "text-[var(--text-secondary)]"
                : "text-[#73C991]"
            }
          >
            {edge.dropped ? "Severed" : edge.pruned ? "Pruned" : "Active"}
          </span>
        </div>
      </div>
    );
  }

  // NEURON INSPECTOR
  const neuron = snapshot.layers[selected.layerIdx]?.[selected.neuronIdx ?? 0];
  if (!neuron) return null;

  const incomingEdges = snapshot.edges.filter(
    (e) => e.layerIdx === neuron.layerIdx - 1 && e.toIdx === neuron.neuronIdx
  );
  const prevLayer = snapshot.layers[neuron.layerIdx - 1] ?? [];
  const isHidden = neuron.kind === "hidden";
  const hasNorm = isHidden && config.normalization !== "none";
  const isBN = isHidden && config.normalization === "batchnorm";

  const dotTerms = incomingEdges
    .slice(0, 3)
    .map((e) => {
      const aIn = prevLayer[e.fromIdx]?.activation ?? 0;
      return `(${aIn.toFixed(2)})(${e.weight.toFixed(2)})`;
    })
    .join(" + ");
  const extraCount = incomingEdges.length - 3;

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#F0C674]">
            Neuron {neuron.label}
          </span>
          <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
            {neuron.dropped ? "DROPPED" : neuron.dead ? "DEAD ReLU" : neuron.kind}
          </span>
        </div>
        <button
          type="button"
          onClick={onClearSelection}
          aria-label="Clear neuron selection"
          className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {neuron.kind === "input" ? (
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs">
          <p className="mb-1.5 text-[var(--text-secondary)]">Preprocessed input value:</p>
          <MathFormula
            latex={`x_{\\text{${neuron.label.replace(/[^a-zA-Z0-9]/g, "")}}} = ${neuron.activation.toFixed(4)}`}
          />
        </div>
      ) : (
        <div className="space-y-2">
          <div className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2.5 text-xs">
            <div className="mb-1 text-[11px] text-[var(--text-secondary)]">
              1. Linear {isBN ? "(bias cancels in BN)" : ""}
            </div>
            <MathFormula
              latex={`z = ${dotTerms}${extraCount > 0 ? " + \\dots" : ""}${
                isBN ? "" : ` + (${neuron.bias.toFixed(2)})`
              } = ${neuron.preAct.toFixed(3)}`}
            />
          </div>

          {hasNorm && (
            <div className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2.5 text-xs">
              <div className="mb-1 flex items-center justify-between text-[11px] text-[#58C4DD]">
                <span>{isBN ? "2. BatchNorm" : "2. LayerNorm"}</span>
                <span className="font-mono tabular-nums">
                  μ={(isBN && config.evalMode ? neuron.runningMean : neuron.batchMean).toFixed(2)}{" "}
                  σ²={(isBN && config.evalMode ? neuron.runningVar : neuron.batchVar).toFixed(2)}
                </span>
              </div>
              <MathFormula
                latex={`\\hat{z}=${neuron.normed.toFixed(2)},\\; \\tilde{z}=(${neuron.gamma.toFixed(2)})(${neuron.normed.toFixed(2)})+(${neuron.beta.toFixed(2)})=${neuron.postNorm.toFixed(3)}`}
              />
            </div>
          )}

          <div className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-2 text-xs">
            <MathFormula latex={`a = ${neuron.activation.toFixed(4)}`} />
            <span className="font-mono text-[#E06C75] tabular-nums">
              ∂L/∂z = {neuron.gradZ.toFixed(4)}
            </span>
          </div>

          {/* Interactive Sliders */}
          <div className="pt-1">
            {hasNorm ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="gamma-slider" className="text-[var(--text-secondary)]">
                      Scale γ
                    </label>
                    <span className="font-mono text-[var(--text-primary)] tabular-nums">
                      {neuron.gamma.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id="gamma-slider"
                    type="range"
                    min={-2.5}
                    max={3.0}
                    step={0.05}
                    value={Math.max(-2.5, Math.min(3.0, neuron.gamma))}
                    onChange={(e) =>
                      onEditGamma(
                        neuron.layerIdx,
                        neuron.neuronIdx,
                        parseFloat(e.target.value)
                      )
                    }
                    className="lab-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="beta-slider" className="text-[var(--text-secondary)]">
                      Shift β
                    </label>
                    <span className="font-mono text-[var(--text-primary)] tabular-nums">
                      {neuron.beta.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id="beta-slider"
                    type="range"
                    min={-2.5}
                    max={2.5}
                    step={0.05}
                    value={Math.max(-2.5, Math.min(2.5, neuron.beta))}
                    onChange={(e) =>
                      onEditBeta(
                        neuron.layerIdx,
                        neuron.neuronIdx,
                        parseFloat(e.target.value)
                      )
                    }
                    className="lab-slider"
                  />
                </div>
              </div>
            ) : (
              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="bias-slider" className="text-[var(--text-secondary)]">
                    Bias (b)
                  </label>
                  <span className="font-mono text-[var(--text-primary)] tabular-nums">
                    {neuron.bias.toFixed(2)}
                  </span>
                </div>
                <input
                  id="bias-slider"
                  type="range"
                  min={-3.0}
                  max={3.0}
                  step={0.05}
                  value={Math.max(-3.0, Math.min(3.0, neuron.bias))}
                  onChange={(e) =>
                    onEditBias(
                      neuron.layerIdx,
                      neuron.neuronIdx,
                      parseFloat(e.target.value)
                    )
                  }
                  className="lab-slider"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

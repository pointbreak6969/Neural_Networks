"use client";

import React from "react";
import { AlertOctagon, CheckCircle2, Flame } from "lucide-react";
import { NetworkSnapshot } from "@/lib/nn/types";

export interface HistoryPoint {
  epoch: number;
  trainLoss: number;
  valLoss: number;
  trainAcc: number;
  valAcc: number;
}

interface TelemetryPanelProps {
  snapshot: NetworkSnapshot;
  history: HistoryPoint[];
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({
  snapshot,
  history,
}) => {
  const { metrics, telemetry } = snapshot;

  const w = 264;
  const h = 84;
  const maxLoss = Math.max(
    0.8,
    ...history.map((pt) => Math.max(pt.trainLoss, pt.valLoss))
  );
  const toPoints = (key: "trainLoss" | "valLoss") => {
    if (history.length < 2) return "";
    return history
      .map((pt, i) => {
        const x = (i / (history.length - 1)) * w;
        const y = h - Math.min(1, pt[key] / maxLoss) * (h - 10) - 5;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  };

  let totalHidden = 0;
  let deadHidden = 0;
  let droppedHidden = 0;
  for (const t of telemetry) {
    if (t.name !== "Output") {
      totalHidden += t.size;
      deadHidden += t.deadCount;
      droppedHidden += t.droppedCount;
    }
  }
  const liveHidden = Math.max(0, totalHidden - deadHidden - droppedHidden);

  const gradStatus = {
    healthy: {
      label: "Healthy",
      color: "text-[#73C991]",
      icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    vanishing: {
      label: "Vanishing",
      color: "text-[#F0C674]",
      icon: <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    exploding: {
      label: "Exploding",
      color: "text-[#E06C75]",
      icon: <Flame className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    zero: {
      label: "Zero / Trapped",
      color: "text-[#E06C75]",
      icon: <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  }[metrics.gradHealth];

  const maxGradBar = Math.max(0.05, ...telemetry.map((t) => t.meanAbsGrad));

  return (
    <div className="space-y-4 p-4">
      {/* Loss Curve */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--text-primary)]">
            Loss History
          </span>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-[#58C4DD]">
              <span className="h-[2px] w-2.5 bg-[#58C4DD]" aria-hidden="true" />
              Train
            </span>
            <span className="flex items-center gap-1 text-[#F0C674]">
              <span className="h-[2px] w-2.5 border-t border-dashed border-[#F0C674]" aria-hidden="true" />
              Val
            </span>
          </div>
        </div>

        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            role="img"
            aria-label={`Training loss ${metrics.trainLoss.toFixed(3)}, validation loss ${metrics.valLoss.toFixed(3)}`}
            className="h-[78px] w-full overflow-visible"
          >
            <line
              x1="0"
              y1={h / 2}
              x2={w}
              y2={h / 2}
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="3 3"
            />
            {history.length >= 2 ? (
              <>
                <polyline
                  fill="none"
                  stroke="#58C4DD"
                  strokeWidth="1.8"
                  points={toPoints("trainLoss")}
                />
                <polyline
                  fill="none"
                  stroke="#F0C674"
                  strokeWidth="1.8"
                  strokeDasharray="4 2.5"
                  points={toPoints("valLoss")}
                />
              </>
            ) : (
              <text
                x={w / 2}
                y={h / 2 + 4}
                textAnchor="middle"
                fill="#82828C"
                fontSize="11"
              >
                Press Train or Step to plot loss
              </text>
            )}
          </svg>
        </div>
      </div>

      {/* Layer Gradient Flow */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--text-primary)]">
            Gradient Flow |∂L/∂z|
          </span>
          <span className={`flex items-center gap-1 font-medium ${gradStatus.color}`}>
            {gradStatus.icon}
            {gradStatus.label}
          </span>
        </div>
        <div className="space-y-1.5">
          {telemetry.map((t) => {
            const pct = Math.min(100, (t.meanAbsGrad / maxGradBar) * 100);
            const isTiny = t.meanAbsGrad < 0.0012;
            return (
              <div key={t.layerIdx} className="flex items-center gap-2 text-xs">
                <span className="w-16 truncate text-[var(--text-secondary)]">
                  {t.name}
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-inset)]">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      isTiny ? "bg-[#F0C674]" : "bg-[#E06C75]"
                    }`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
                <span className="w-14 text-right font-mono text-[var(--text-secondary)] tabular-nums">
                  {t.meanAbsGrad.toFixed(4)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Neuron & Weight Status Row */}
      <div className="grid grid-cols-4 divide-x divide-[var(--border-subtle)] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] py-2 text-center">
        <div>
          <div className="font-mono text-sm font-semibold text-[#F0C674] tabular-nums">
            {liveHidden}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">Live</div>
        </div>
        <div>
          <div className="font-mono text-sm font-semibold text-[var(--text-secondary)] tabular-nums">
            {deadHidden}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">Dead 0</div>
        </div>
        <div>
          <div className="font-mono text-sm font-semibold text-[#E06C75] tabular-nums">
            {droppedHidden}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">Drop</div>
        </div>
        <div>
          <div className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
            {(metrics.sparsity * 100).toFixed(0)}%
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">Pruned</div>
        </div>
      </div>
    </div>
  );
};

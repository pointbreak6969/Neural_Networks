"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import {
  DatasetId,
  PreprocessConfig,
  PreprocessedDataset,
} from "@/lib/nn/types";

type CanvasTool = "inspect" | "add1" | "add0" | "remove";

interface DataBoundaryCanvasProps {
  dataset: PreprocessedDataset;
  datasetId: DatasetId;
  preprocessConfig: PreprocessConfig;
  grid: { values: number[]; resolution: number };
  inspectedIndex: number;
  onSelectSample: (idx: number) => void;
  onAddPoint: (rawX1: number, rawX2: number, label: 0 | 1) => void;
  onRemovePoint: (id: string) => void;
  onInjectOutlier: () => void;
  onResetData: () => void;
}

export const DataBoundaryCanvas: React.FC<DataBoundaryCanvasProps> = ({
  dataset,
  datasetId,
  preprocessConfig,
  grid,
  inspectedIndex,
  onSelectSample,
  onAddPoint,
  onRemovePoint,
  onInjectOutlier,
  onResetData,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<CanvasTool>("inspect");

  const getPlotBounds = () => {
    const nonOut1 = dataset.samples
      .filter((s) => !s.isOutlier)
      .map((s) => s.rawX1);
    const nonOut2 = dataset.samples
      .filter((s) => !s.isOutlier)
      .map((s) => s.imputedX2);
    const min1 = Math.min(...nonOut1);
    const max1 = Math.max(...nonOut1);
    const min2 = Math.min(...nonOut2);
    const max2 = Math.max(...nonOut2);
    return {
      mid1: (min1 + max1) * 0.5,
      span1: Math.max(1e-5, (max1 - min1) * 0.55),
      mid2: (min2 + max2) * 0.5,
      span2: Math.max(1e-5, (max2 - min2) * 0.55),
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Paint refined 3Blue1Brown probability field (Coral <-> Matte Charcoal <-> Sage/Cerulean)
    const res = grid.resolution;
    const cellW = w / res;
    const cellH = h / res;

    for (let r = 0; r < res; r++) {
      for (let c = 0; c < res; c++) {
        const p = grid.values[r * res + c] ?? 0.5;
        let red: number;
        let green: number;
        let blue: number;
        if (p >= 0.5) {
          const t = (p - 0.5) * 2;
          red = Math.round(20 * (1 - t) + 38 * t);
          green = Math.round(20 * (1 - t) + 124 * t);
          blue = Math.round(24 * (1 - t) + 98 * t);
        } else {
          const t = (0.5 - p) * 2;
          red = Math.round(20 * (1 - t) + 158 * t);
          green = Math.round(20 * (1 - t) + 56 * t);
          blue = Math.round(24 * (1 - t) + 66 * t);
        }
        ctx.fillStyle = `rgb(${red},${green},${blue})`;
        ctx.fillRect(
          Math.floor(c * cellW),
          Math.floor(r * cellH),
          Math.ceil(cellW) + 1,
          Math.ceil(cellH) + 1
        );

        // Crisp alabaster 0.5 decision contour
        if (c < res - 1 && r < res - 1) {
          const pRight = grid.values[r * res + (c + 1)] ?? 0.5;
          const pDown = grid.values[(r + 1) * res + c] ?? 0.5;
          if ((p - 0.5) * (pRight - 0.5) < 0 || (p - 0.5) * (pDown - 0.5) < 0) {
            ctx.fillStyle = "rgba(244, 244, 245, 0.78)";
            ctx.fillRect(
              c * cellW,
              r * cellH,
              Math.max(2, cellW * 0.42),
              Math.max(2, cellH * 0.42)
            );
          }
        }
      }
    }

    // Subtle hairline axes
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    // Draw points (Train = filled, Val = hollow ring, Active = Warm Gold halo, Outlier = diamond)
    dataset.samples.forEach((s, idx) => {
      const px = ((s.plotX + 1.2) / 2.4) * w;
      const py = ((1.2 - s.plotY) / 2.4) * h;

      if (idx === inspectedIndex) {
        ctx.beginPath();
        ctx.arc(px, py, 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = "#F0C674";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (s.isOutlier) {
        ctx.save();
        ctx.translate(
          Math.min(w - 10, Math.max(10, px)),
          Math.min(h - 10, Math.max(10, py))
        );
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#F0C674";
        ctx.strokeStyle = "#09090B";
        ctx.lineWidth = 1.6;
        ctx.fillRect(-5, -5, 10, 10);
        ctx.strokeRect(-5, -5, 10, 10);
        ctx.restore();
        return;
      }

      const color = s.label === 1 ? "#73C991" : "#E06C75";
      ctx.beginPath();
      ctx.arc(px, py, s.split === "train" ? 4.2 : 4.6, 0, Math.PI * 2);
      if (s.split === "train") {
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#09090B";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(9, 9, 11, 0.72)";
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      if (s.wasMissingX2) {
        ctx.beginPath();
        ctx.arc(px, py, 6.8, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(88, 196, 221, 0.75)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([2, 2]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  }, [dataset, grid, inspectedIndex]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const nx = (cx / canvas.width) * 2.4 - 1.2;
    const ny = 1.2 - (cy / canvas.height) * 2.4;

    if (tool === "inspect" || tool === "remove") {
      let bestIdx = -1;
      let bestDist = Infinity;
      dataset.samples.forEach((s, idx) => {
        const px = ((s.plotX + 1.2) / 2.4) * canvas.width;
        const py = ((1.2 - s.plotY) / 2.4) * canvas.height;
        const d = Math.hypot(px - cx, py - cy);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0 && bestDist < 22) {
        if (tool === "inspect") {
          onSelectSample(bestIdx);
        } else if (dataset.samples.length > 8) {
          onRemovePoint(dataset.samples[bestIdx].id);
        }
      }
    } else {
      const { mid1, span1, mid2, span2 } = getPlotBounds();
      onAddPoint(mid1 + nx * span1, mid2 + ny * span2, tool === "add1" ? 1 : 0);
    }
  };

  const inspected = dataset.samples[inspectedIndex] ?? dataset.samples[0];
  const hasOutlier = dataset.samples.some((s) => s.isOutlier);

  return (
    <section className="border-b border-[var(--border-subtle)] p-4">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-xs font-semibold text-[var(--text-primary)]">
          Decision Boundary
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onInjectOutlier}
            aria-pressed={hasOutlier}
            className={`flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium transition ${
              hasOutlier
                ? "border-[#F0C674]/60 bg-[#F0C674]/12 text-[#F0C674]"
                : "border-[var(--border-default)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            {hasOutlier ? "Remove Outlier" : "+Outlier"}
          </button>
          <button
            type="button"
            onClick={onResetData}
            aria-label="Reset dataset points"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Compact Segmented Canvas Mode Bar */}
      <div className="mb-2.5 grid grid-cols-4 gap-1 rounded-md bg-[var(--bg-inset)] p-1">
        {(
          [
            ["inspect", "Inspect"],
            ["add1", "+Class 1"],
            ["add0", "+Class 0"],
            ["remove", "Erase"],
          ] as [CanvasTool, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tool === id}
            onClick={() => setTool(id)}
            className={`h-7 rounded-[4px] text-xs font-medium transition ${
              tool === id
                ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-white/15"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 2D Decision Field */}
      <div className="relative overflow-hidden rounded-md border border-[var(--border-default)]">
        <canvas
          ref={canvasRef}
          width={288}
          height={196}
          onClick={handleClick}
          role="img"
          aria-label="Interactive 2D decision boundary and training dataset plot. Click to inspect, add, or erase data points."
          className="block h-[184px] w-full cursor-crosshair"
        />
        <span className="pointer-events-none absolute bottom-1.5 right-2 rounded bg-[#09090B]/80 px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
          {dataset.stats[0].name}
        </span>
        <span className="pointer-events-none absolute left-2 top-1.5 rounded bg-[#09090B]/80 px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
          {dataset.stats[1].name}
        </span>
      </div>

      {/* Active Sample Raw vs Scaled Strip */}
      {inspected && (
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0 truncate font-mono text-[var(--text-secondary)] tabular-nums">
            <span className="text-[#F0C674]">#{inspectedIndex + 1}</span>{" "}
            {datasetId === "loan"
              ? `$${Math.round(inspected.rawX1).toLocaleString()}, ${
                  inspected.wasMissingX2
                    ? "NaN→" + inspected.imputedX2.toFixed(1)
                    : inspected.rawX2.toFixed(1)
                }y`
              : `(${inspected.rawX1.toFixed(2)}, ${inspected.rawX2.toFixed(2)})`}
            <span className="mx-1 text-[var(--text-muted)]">→</span>
            <span className="text-[#58C4DD]">
              [{inspected.features.slice(0, 2).map((v) => v.toFixed(2)).join(", ")}
              {inspected.features.length > 2 ? ", …" : ""}]
            </span>
          </div>
          <span
            title={`Feature scale condition ratio (${preprocessConfig.scaling})`}
            className={`shrink-0 font-mono text-xs tabular-nums ${
              dataset.conditionNumberApprox > 50
                ? "text-[#E06C75]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            κ {dataset.conditionNumberApprox > 999 ? ">1k" : dataset.conditionNumberApprox.toFixed(1)}×
          </span>
        </div>
      )}
    </section>
  );
};

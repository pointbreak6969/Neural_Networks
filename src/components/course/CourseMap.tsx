"use client";

import React, { useEffect, useMemo, useRef } from "react";
import type { PreprocessedDataset } from "@/lib/nn/types";

const SIZE = 560;

interface CourseMapProps {
  dataset: PreprocessedDataset;
  /** The network's answer for every spot. Leave out to show only the dots. */
  grid?: { values: number[]; resolution: number };
  /** Paint the result we hope for instead of the network's own answer */
  target?: boolean;
  highlight?: number | null;
  onPick?: (index: number) => void;
  hideHidden?: boolean;
  marker?: { x1: number; x2: number } | null;
  label: string;
  className?: string;
}

/** Every example as a dot. Filled = training, hollow = hidden test. */
export const CourseMap: React.FC<CourseMapProps> = ({
  dataset,
  grid,
  target,
  highlight,
  onPick,
  hideHidden,
  marker,
  label,
  className = "",
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const isExam = dataset.stats[0].name.startsWith("Study");
  const isLoan = dataset.stats[0].name.startsWith("Income");

  // Same window the engine paints: middle of the data, 1.2 half-spans each way
  const view = useMemo(() => {
    const span = (v: number[]) => {
      const lo = Math.min(...v);
      const hi = Math.max(...v);
      return { mid: (lo + hi) / 2, half: Math.max(1e-5, (hi - lo) * 0.55) * 1.2 };
    };
    return {
      a: span(dataset.samples.filter((s) => !s.isOutlier).map((s) => s.rawX1)),
      b: span(dataset.samples.filter((s) => !s.isOutlier).map((s) => s.imputedX2)),
    };
  }, [dataset]);
  const toX = (v: number) => ((v - view.a.mid) / view.a.half / 2 + 0.5) * SIZE;
  const toY = (v: number) => (0.5 - (v - view.b.mid) / view.b.half / 2) * SIZE;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.height = SIZE * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = "#1a1e27";
    ctx.fillRect(0, 0, SIZE, SIZE);

    const paint = (p: number) => {
      const t = Math.abs(p - 0.5) * 2;
      const end = p >= 0.5 ? [38, 104, 68] : [104, 47, 55];
      const mix = [34, 39, 50].map((v, i) => Math.round(v + (end[i] - v) * t));
      return `rgb(${mix.join(",")})`;
    };
    const n = grid?.resolution ?? 80;
    const cell = SIZE / n;
    if (grid || target) {
      const at = (r: number, c: number) => {
        if (grid) return grid.values[r * n + c];
        const x1 = view.a.mid + ((c + 0.5) / n - 0.5) * 2 * view.a.half;
        const x2 = view.b.mid - ((r + 0.5) / n - 0.5) * 2 * view.b.half;
        return x1 > 4 && x2 > 5 ? 0.95 : 0.05;
      };
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++) {
          ctx.fillStyle = paint(at(r, c));
          ctx.fillRect(Math.floor(c * cell), Math.floor(r * cell), Math.ceil(cell) + 1, Math.ceil(cell) + 1);
        }
      // the border, where the answer flips from fail to pass
      ctx.strokeStyle = "#f4f4f5";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let r = 0; r < n - 1; r++)
        for (let c = 0; c < n - 1; c++) {
          const v = [at(r, c), at(r, c + 1), at(r + 1, c + 1), at(r + 1, c)];
          const p: [number, number][] = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]];
          const cut: [number, number][] = [];
          for (let k = 0; k < 4; k++) {
            const q = (k + 1) % 4;
            if (v[k] >= 0.5 !== v[q] >= 0.5) {
              const t = (0.5 - v[k]) / (v[q] - v[k]);
              cut.push([
                (p[k][0] + (p[q][0] - p[k][0]) * t + 0.5) * cell,
                (p[k][1] + (p[q][1] - p[k][1]) * t + 0.5) * cell,
              ]);
            }
          }
          if (cut.length >= 2) {
            ctx.moveTo(...cut[0]);
            ctx.lineTo(...cut[1]);
          }
        }
      ctx.stroke();
    }

    dataset.samples.forEach((s, i) => {
      const hidden = s.split === "val";
      if (hidden && hideHidden) return;
      // An extreme value is far outside the map: it waits at the edge, marked with an arrow
      const x = Math.min(SIZE - 22, toX(s.rawX1));
      const y = toY(s.imputedX2);
      const color = s.label === 1 ? "#7fd19b" : "#ee7d86";
      ctx.beginPath();
      ctx.arc(x, y, hidden ? 6 : 6.5, 0, Math.PI * 2);
      ctx.fillStyle = hidden ? "#15181f" : color;
      ctx.fill();
      ctx.lineWidth = hidden ? 3 : 1.5;
      ctx.strokeStyle = hidden ? color : "#15181f";
      ctx.stroke();
      if (s.isOutlier) {
        ctx.beginPath();
        ctx.moveTo(x + 11, y - 7);
        ctx.lineTo(x + 18, y);
        ctx.lineTo(x + 11, y + 7);
        ctx.strokeStyle = "#f0c674";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (i === highlight) {
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#f0c674";
        ctx.stroke();
      }
    });

    if (marker) {
      const x = toX(marker.x1);
      const y = toY(marker.x2);
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fillStyle = "#f0c674";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#15181f";
      ctx.stroke();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, grid, target, highlight, hideHidden, marker, view]);

  const pick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onPick) return;
    const b = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * SIZE;
    const y = ((e.clientY - b.top) / b.height) * SIZE;
    let best = -1;
    let bestD = 24;
    dataset.samples.forEach((s, i) => {
      if (hideHidden && s.split === "val") return;
      const d = Math.hypot(toX(s.rawX1) - x, toY(s.imputedX2) - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0) onPick(best);
  };

  const axis = isExam
    ? ["hours studied", "hours slept"]
    : isLoan
      ? ["income", "years of credit"]
      : ["further right", "higher up"];
  const ticksX = isExam ? [0, 2, 4, 6, 8, 10] : isLoan ? [40000, 80000, 120000] : [];
  const ticksY = isExam ? [4, 6, 8, 10] : isLoan ? [2, 6, 10] : [];

  return (
    <div className={`grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-[13px] text-[#a3abb9] ${className}`}>
      <div className="relative w-12">
        {ticksY.map((v) => (
          <span
            key={v}
            className="absolute right-0 -translate-y-1/2 tabular-nums"
            style={{ top: `${(toY(v) / SIZE) * 100}%` }}
          >
            {v}
          </span>
        ))}
        <span className="absolute left-0 top-1/2 origin-center -translate-x-[42%] -translate-y-1/2 -rotate-90 whitespace-nowrap">
          {axis[1]} →
        </span>
      </div>
      <canvas
        ref={ref}
        onClick={pick}
        role="img"
        aria-label={label}
        className={`aspect-square w-full rounded-xl ${onPick ? "cursor-pointer" : ""}`}
      />
      <span />
      <div className="relative h-10">
        {ticksX.map((v) => (
          <span
            key={v}
            className="absolute -translate-x-1/2 tabular-nums"
            style={{ left: `${(toX(v) / SIZE) * 100}%` }}
          >
            {isLoan ? `${v / 1000}k` : v}
          </span>
        ))}
        <span className="absolute inset-x-0 bottom-0 text-center">{axis[0]} →</span>
      </div>
    </div>
  );
};

export const MapKey: React.FC<{ hidden?: boolean; yes?: string; no?: string }> = ({
  hidden = true,
  yes = "passed",
  no = "failed",
}) => (
  <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#c9ced8]">
    <li className="flex items-center gap-2">
      <span className="h-3 w-3 rounded-full bg-[#7fd19b]" /> {yes}
    </li>
    <li className="flex items-center gap-2">
      <span className="h-3 w-3 rounded-full bg-[#ee7d86]" /> {no}
    </li>
    {hidden && (
      <li className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-full border-[3px] border-[#c9ced8]" /> hidden from the network
      </li>
    )}
  </ul>
);

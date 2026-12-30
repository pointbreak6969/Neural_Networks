"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Download,
  Maximize2,
  PlayCircle,
  Plus,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import {
  CityCategory,
  DatasetId,
  PreprocessConfig,
  PreprocessedDataset,
  SamplePrediction,
} from "@/lib/nn/types";
import { VIDEOS } from "@/lib/course/lessons";

interface CompactDatasetListProps {
  dataset: PreprocessedDataset;
  datasetId: DatasetId;
  predictions: SamplePrediction[];
  inspectedIndex: number;
  onSelectSample: (idx: number) => void;
  onOpenFullExplorer: () => void;
}

export const CompactDatasetList: React.FC<CompactDatasetListProps> = ({
  dataset,
  datasetId,
  predictions,
  inspectedIndex,
  onSelectSample,
  onOpenFullExplorer,
}) => {
  const [onlyWrong, setOnlyWrong] = useState(false);

  const wrongCount = useMemo(
    () => predictions.filter((p) => !p.correct).length,
    [predictions]
  );

  const rows = useMemo(() => {
    const all = dataset.samples.map((s, idx) => ({
      sample: s,
      pred: predictions[idx],
      idx,
    }));
    return onlyWrong ? all.filter((r) => r.pred && !r.pred.correct) : all;
  }, [dataset.samples, predictions, onlyWrong]);

  return (
    <div className="flex h-full flex-col">
      {/* Compact Sub-header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={!onlyWrong}
            onClick={() => setOnlyWrong(false)}
            className={`rounded px-2 py-0.5 text-xs font-medium transition ${
              !onlyWrong
                ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-white/15"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            All ({dataset.samples.length})
          </button>
          <button
            type="button"
            aria-pressed={onlyWrong}
            onClick={() => setOnlyWrong(true)}
            className={`rounded px-2 py-0.5 text-xs font-medium transition ${
              onlyWrong
                ? "bg-[#E06C75]/15 text-[#E06C75] ring-1 ring-[#E06C75]/40"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Errors ({wrongCount})
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenFullExplorer}
          className="flex h-6 items-center gap-1 rounded border border-[var(--border-default)] bg-[var(--bg-inset)] px-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
        >
          <Maximize2 className="h-3 w-3 text-[#58C4DD]" aria-hidden="true" />
          Full Table
        </button>
      </div>

      {/* Scrollable Compact Input -> Output Rows */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {rows.length === 0 ? (
          <div className="p-4 text-center text-xs text-[#73C991]">
            0 misclassified samples — 100% accuracy!
          </div>
        ) : (
          <table className="w-full border-collapse text-left font-mono text-xs tabular-nums">
            <thead className="sticky top-0 z-10 bg-[var(--bg-panel)] text-[11px] text-[var(--text-secondary)]">
              <tr className="border-b border-[var(--border-subtle)]">
                <th className="px-2.5 py-1.5 font-medium">#</th>
                <th className="px-2 py-1.5 font-medium">Input (x₁, x₂)</th>
                <th className="px-2 py-1.5 text-right font-medium">y</th>
                <th className="px-2 py-1.5 text-right font-medium">ŷ</th>
                <th className="px-2 py-1.5 text-center font-medium">OK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map(({ sample, pred, idx }) => {
                const isSelected = idx === inspectedIndex;
                return (
                  <tr
                    key={sample.id}
                    onClick={() => onSelectSample(idx)}
                    className={`cursor-pointer transition ${
                      isSelected
                        ? "bg-[#F0C674]/12 text-[var(--text-primary)]"
                        : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <td className="px-2.5 py-1.5 text-[var(--text-secondary)]">
                      <span className={isSelected ? "font-semibold text-[#F0C674]" : ""}>
                        {idx + 1}
                      </span>
                      <span className="ml-1 text-[10px] text-[var(--text-muted)]">
                        {sample.split === "train" ? "T" : "V"}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-[var(--text-primary)]">
                      {datasetId === "loan"
                        ? `$${Math.round(sample.rawX1 / 1000)}k, ${
                            sample.wasMissingX2
                              ? "NaN"
                              : sample.rawX2.toFixed(1)
                          }y`
                        : `${sample.rawX1.toFixed(2)}, ${sample.rawX2.toFixed(2)}`}
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <span
                        className={
                          sample.label === 1 ? "text-[#73C991]" : "text-[#E06C75]"
                        }
                      >
                        {sample.label}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right text-[#58C4DD]">
                      {pred ? pred.pred.toFixed(2) : "—"}
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      {pred?.correct ? (
                        <span className="text-[#73C991]" aria-label="Correct">
                          ✓
                        </span>
                      ) : (
                        <span className="text-[#E06C75]" aria-label="Incorrect">
                          ✗
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

// =============================================================================
// FULL INPUT -> PREPROCESSED -> OUTPUT DATASET EXPLORER MODAL
// =============================================================================

type TableViewMode = "pipeline" | "input" | "output";
type SplitFilter = "all" | "train" | "val" | "wrong" | "special";

interface DatasetExplorerModalProps {
  open: boolean;
  onClose: () => void;
  dataset: PreprocessedDataset;
  datasetId: DatasetId;
  preprocessConfig: PreprocessConfig;
  predictions: SamplePrediction[];
  inspectedIndex: number;
  onInspectRow: (idx: number) => void;
  onUpdateRowValue: (
    id: string,
    patch: { rawX1?: number; rawX2?: number; label?: 0 | 1; category?: CityCategory }
  ) => void;
  onAddRow: (
    rawX1: number,
    rawX2: number,
    label: 0 | 1,
    split: "train" | "val",
    category?: CityCategory
  ) => void;
  onDeleteRow: (id: string) => void;
}

export const DatasetExplorerModal: React.FC<DatasetExplorerModalProps> = ({
  open,
  onClose,
  dataset,
  datasetId,
  preprocessConfig,
  predictions,
  inspectedIndex,
  onInspectRow,
  onUpdateRowValue,
  onAddRow,
  onDeleteRow,
}) => {
  const [viewMode, setViewMode] = useState<TableViewMode>("pipeline");
  const [filter, setFilter] = useState<SplitFilter>("all");
  const [showAddRow, setShowAddRow] = useState(false);
  const [showVideoGuide, setShowVideoGuide] = useState(false);

  // Add-row quick form state
  const [newX1, setNewX1] = useState(datasetId === "loan" ? "75000" : "0.50");
  const [newX2, setNewX2] = useState(datasetId === "loan" ? "6.0" : "0.50");
  const [newLabel, setNewLabel] = useState<0 | 1>(1);
  const [newSplit, setNewSplit] = useState<"train" | "val">("train");
  const [newCity, setNewCity] = useState<CityCategory>("NYC");

  useEffect(() => {
    setNewX1(datasetId === "loan" ? "75000" : "0.50");
    setNewX2(datasetId === "loan" ? "6.0" : "0.50");
  }, [datasetId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const counts = useMemo(() => {
    const train = dataset.samples.filter((s) => s.split === "train").length;
    const val = dataset.samples.length - train;
    const wrong = predictions.filter((p) => !p.correct).length;
    const special = dataset.samples.filter(
      (s) => s.isOutlier || s.wasMissingX2
    ).length;
    return { total: dataset.samples.length, train, val, wrong, special };
  }, [dataset.samples, predictions]);

  const filteredRows = useMemo(() => {
    return dataset.samples
      .map((sample, idx) => ({ sample, pred: predictions[idx], idx }))
      .filter(({ sample, pred }) => {
        if (filter === "train") return sample.split === "train";
        if (filter === "val") return sample.split === "val";
        if (filter === "wrong") return pred && !pred.correct;
        if (filter === "special") return Boolean(sample.isOutlier || sample.wasMissingX2);
        return true;
      });
  }, [dataset.samples, predictions, filter]);

  if (!open) return null;

  const showRaw = viewMode === "pipeline" || viewMode === "input";
  const showScaled = viewMode === "pipeline" || viewMode === "input";
  const showOutput = viewMode === "pipeline" || viewMode === "output";

  const handleExportCsv = () => {
    const headers = [
      "row",
      "split",
      `raw_${dataset.stats[0].name}`,
      `raw_${dataset.stats[1].name}`,
      ...(dataset.hasCategories ? ["raw_city"] : []),
      ...dataset.featureNames.map((n) => `input_${n}`),
      "true_y",
      "pred_prob_y_hat",
      "pred_class",
      "error_yhat_minus_y",
      "sample_loss",
      "correct",
    ];
    const lines = [headers.join(",")];
    dataset.samples.forEach((s, idx) => {
      const p = predictions[idx];
      lines.push(
        [
          idx + 1,
          s.split,
          s.rawX1.toFixed(4),
          s.wasMissingX2 ? "NaN" : s.rawX2.toFixed(4),
          ...(dataset.hasCategories ? [s.category ?? ""] : []),
          ...s.features.map((v) => v.toFixed(4)),
          s.label,
          p ? p.pred.toFixed(5) : "",
          p ? p.predClass : "",
          p ? p.error.toFixed(5) : "",
          p ? p.loss.toFixed(5) : "",
          p ? (p.correct ? "true" : "false") : "",
        ].join(",")
      );
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `neural-lab-${datasetId}-dataset.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const v1 = parseFloat(newX1);
    const v2 = parseFloat(newX2);
    if (!Number.isFinite(v1) || !Number.isFinite(v2)) return;
    onAddRow(
      v1,
      v2,
      newLabel,
      newSplit,
      dataset.hasCategories ? newCity : undefined
    );
    setShowAddRow(false);
  };

  const s0 = dataset.stats[0];
  const s1 = dataset.stats[1];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dataset-explorer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex h-[88vh] w-full max-w-[1320px] flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-panel)] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Table2 className="h-5 w-5 text-[#58C4DD]" aria-hidden="true" />
            <div>
              <h2
                id="dataset-explorer-title"
                className="text-sm font-semibold text-[var(--text-primary)]"
              >
                Input &amp; Output Dataset Explorer — {datasetId.toUpperCase()}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Inspect raw inputs, exact scaled/encoded Layer 0 tensors, and live model predictions (ŷ, residual error, sample loss). Click any row to send it through the 3D network.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowVideoGuide((v) => !v)}
              aria-pressed={showVideoGuide}
              className={`flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition ${
                showVideoGuide
                  ? "border-[#F0C674]/60 bg-[#F0C674]/15 text-[#F0C674]"
                  : "border-[var(--border-default)] bg-[var(--bg-inset)] text-[var(--text-primary)] hover:border-[#F0C674]/50 hover:text-[#F0C674]"
              }`}
            >
              <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {showVideoGuide ? "Hide Video Guide" : "Watch Dataset Guide"}
            </button>
            <button
              type="button"
              onClick={() => setShowAddRow((v) => !v)}
              className="flex h-8 items-center gap-1.5 rounded-md border border-[#58C4DD]/45 bg-[#58C4DD]/12 px-3 text-xs font-medium text-[#58C4DD] transition hover:bg-[#58C4DD]/20"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Row
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dataset explorer"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-default)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Inline Narrated Dataset Explainer Video Drawer */}
        {showVideoGuide && (
          <div className="grid gap-4 border-b border-[#F0C674]/35 bg-[#0c0c10] px-5 py-3.5 md:grid-cols-[400px_1fr]">
            <div className="space-y-2">
              <div className="overflow-hidden rounded-lg border border-[var(--border-default)] bg-black">
                <video
                  src="/course/the-data.mp4"
                  poster="/course/the-data.jpg"
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video w-full bg-[#09090B]"
                >
                  Your browser does not support embedded video playback.
                </video>
              </div>
              <details className="text-xs text-[var(--text-secondary)]">
                <summary className="cursor-pointer">Read it instead</summary>
                <p className="mt-1 leading-relaxed">{VIDEOS["the-data"].transcript.join(" ")}</p>
              </details>
            </div>
            <div className="flex flex-col justify-center gap-2 text-xs">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F0C674]">
                What Data Are You Working On?
              </div>
              <p className="leading-relaxed text-[var(--text-primary)]">
                Every row below is one example from <strong className="text-[#73C991]">{datasetId.toUpperCase()}</strong> ({counts.train} training rows + {counts.val} held-out validation rows).
              </p>
              <ul className="space-y-1 text-[var(--text-secondary)]">
                <li>
                  <strong className="text-[#F0C674]">1. Raw Input Dataset:</strong> Real-world values (including missing <code className="text-[#58C4DD]">NaN</code> values and extreme outliers).
                </li>
                <li>
                  <strong className="text-[#58C4DD]">2. Preprocessed Input (Layer 0):</strong> The exact scaled &amp; encoded numbers fed into Layer 0 of the 3D network.
                </li>
                <li>
                  <strong className="text-[#73C991]">3. Live Output Dataset:</strong> Ground truth <code className="text-[#73C991]">y</code> side-by-side with live predicted probability <code className="text-[#58C4DD]">ŷ</code>, residual error, and per-sample loss.
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* Controls Strip: View Mode + Filters + Train-Fit Preprocessing Stats */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-5 py-2.5">
          {/* Pipeline View Mode */}
          <div
            role="tablist"
            aria-label="Dataset table columns"
            className="flex items-center gap-1 rounded-md bg-[#18181d] p-0.5"
          >
            {(
              [
                ["pipeline", "Input → Scaled → Output"],
                ["input", "Input Dataset Only"],
                ["output", "Output Predictions Only"],
              ] as [TableViewMode, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={viewMode === id}
                onClick={() => setViewMode(id)}
                className={`h-7 rounded px-2.5 text-xs font-medium transition ${
                  viewMode === id
                    ? "bg-[#F4F4F5] text-[#09090B]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Row Filters */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                ["all", `All (${counts.total})`],
                ["train", `Train (${counts.train})`],
                ["val", `Val (${counts.val})`],
                ["wrong", `Errors (${counts.wrong})`],
                ...(counts.special > 0
                  ? ([["special", `Outlier/NaN (${counts.special})`]] as [
                      SplitFilter,
                      string,
                    ][])
                  : []),
              ] as [SplitFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`h-7 rounded-md border px-2.5 font-medium transition ${
                  filter === id
                    ? id === "wrong"
                      ? "border-[#E06C75]/50 bg-[#E06C75]/15 text-[#E06C75]"
                      : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Train-Fit Scaler Stats Strip */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-[var(--border-subtle)] bg-[#0c0c10] px-5 py-2 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
          <span>
            Scaling:{" "}
            <strong className="text-[#58C4DD]">
              {preprocessConfig.scaling.toUpperCase()}
            </strong>{" "}
            (fit on {counts.train} train rows only)
          </span>
          <span>
            {s0.name}: μ={s0.mean.toFixed(datasetId === "loan" ? 0 : 2)} σ=
            {s0.std.toFixed(datasetId === "loan" ? 0 : 2)} Med=
            {s0.median.toFixed(datasetId === "loan" ? 0 : 2)} IQR=
            {s0.iqr.toFixed(datasetId === "loan" ? 0 : 2)}
          </span>
          <span>
            {s1.name}: μ={s1.mean.toFixed(2)} σ={s1.std.toFixed(2)} Med=
            {s1.median.toFixed(2)} IQR={s1.iqr.toFixed(2)}
          </span>
          <span
            className={
              dataset.conditionNumberApprox > 50
                ? "font-semibold text-[#E06C75]"
                : "text-[#73C991]"
            }
          >
            κ ≈{" "}
            {dataset.conditionNumberApprox > 999
              ? ">1,000×"
              : `${dataset.conditionNumberApprox.toFixed(1)}×`}
          </span>
        </div>

        {/* Inline Add Custom Sample Form */}
        {showAddRow && (
          <form
            onSubmit={handleAddSubmit}
            className="flex flex-wrap items-end gap-3 border-b border-[#58C4DD]/30 bg-[#58C4DD]/[0.06] px-5 py-3 text-xs"
          >
            <div>
              <label htmlFor="add-x1" className="mb-1 block text-[var(--text-secondary)]">
                Raw {s0.name}
              </label>
              <input
                id="add-x1"
                type="number"
                step="any"
                value={newX1}
                onChange={(e) => setNewX1(e.target.value)}
                className="h-8 w-28 rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] px-2.5 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="add-x2" className="mb-1 block text-[var(--text-secondary)]">
                Raw {s1.name}
              </label>
              <input
                id="add-x2"
                type="number"
                step="any"
                value={newX2}
                onChange={(e) => setNewX2(e.target.value)}
                className="h-8 w-24 rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] px-2.5 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>
            {dataset.hasCategories && (
              <div>
                <label htmlFor="add-city" className="mb-1 block text-[var(--text-secondary)]">
                  City
                </label>
                <select
                  id="add-city"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value as CityCategory)}
                  className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] px-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="NYC">NYC</option>
                  <option value="LA">LA</option>
                  <option value="Chicago">Chicago</option>
                </select>
              </div>
            )}
            <div>
              <label htmlFor="add-label" className="mb-1 block text-[var(--text-secondary)]">
                True Label (y)
              </label>
              <select
                id="add-label"
                value={newLabel}
                onChange={(e) => setNewLabel(Number(e.target.value) as 0 | 1)}
                className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] px-2 font-mono text-xs text-[var(--text-primary)]"
              >
                <option value={1}>1 (Class 1)</option>
                <option value={0}>0 (Class 0)</option>
              </select>
            </div>
            <div>
              <label htmlFor="add-split" className="mb-1 block text-[var(--text-secondary)]">
                Split
              </label>
              <select
                id="add-split"
                value={newSplit}
                onChange={(e) => setNewSplit(e.target.value as "train" | "val")}
                className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] px-2 text-xs text-[var(--text-primary)]"
              >
                <option value="train">Train</option>
                <option value="val">Validation</option>
              </select>
            </div>
            <button
              type="submit"
              className="flex h-8 items-center gap-1 rounded-md bg-[#F4F4F5] px-3.5 text-xs font-semibold text-[#09090B] hover:bg-white"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Insert Sample
            </button>
            <button
              type="button"
              onClick={() => setShowAddRow(false)}
              className="h-8 rounded-md px-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
          </form>
        )}

        {/* Main Scrollable Data Table */}
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full border-collapse text-left font-mono text-xs tabular-nums">
            <thead className="sticky top-0 z-20 bg-[#141419]">
              {/* Super-Header Grouping Input vs Preprocessed vs Output */}
              <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider">
                <th
                  colSpan={2}
                  className="border-r border-[var(--border-subtle)] px-3 py-1.5 font-semibold text-[var(--text-secondary)]"
                >
                  Sample
                </th>
                {showRaw && (
                  <th
                    colSpan={dataset.hasCategories ? 3 : 2}
                    className="border-r border-[var(--border-subtle)] px-3 py-1.5 font-semibold text-[#F0C674]"
                  >
                    1. Raw Input Dataset
                  </th>
                )}
                {showScaled && (
                  <th
                    colSpan={dataset.featureNames.length}
                    className="border-r border-[var(--border-subtle)] px-3 py-1.5 font-semibold text-[#58C4DD]"
                  >
                    2. Preprocessed Input (Layer 0)
                  </th>
                )}
                {showOutput && (
                  <th
                    colSpan={6}
                    className="px-3 py-1.5 font-semibold text-[#73C991]"
                  >
                    3. Live Output Dataset (Predictions &amp; Errors)
                  </th>
                )}
                <th className="px-2 py-1.5 text-right font-semibold text-[var(--text-secondary)]">
                  Actions
                </th>
              </tr>

              {/* Column Names */}
              <tr className="border-b border-[var(--border-default)] text-[11px] text-[var(--text-secondary)]">
                <th className="px-3 py-2 font-medium">#</th>
                <th className="border-r border-[var(--border-subtle)] px-2.5 py-2 font-medium">
                  Split
                </th>
                {showRaw && (
                  <>
                    <th className="px-3 py-2 font-medium">{s0.name}</th>
                    <th
                      className={`px-3 py-2 font-medium ${
                        !dataset.hasCategories
                          ? "border-r border-[var(--border-subtle)]"
                          : ""
                      }`}
                    >
                      {s1.name}
                    </th>
                    {dataset.hasCategories && (
                      <th className="border-r border-[var(--border-subtle)] px-3 py-2 font-medium">
                        City
                      </th>
                    )}
                  </>
                )}
                {showScaled &&
                  dataset.featureNames.map((fname, fIdx) => (
                    <th
                      key={fname}
                      className={`px-2.5 py-2 text-right font-medium text-[#58C4DD] ${
                        fIdx === dataset.featureNames.length - 1
                          ? "border-r border-[var(--border-subtle)]"
                          : ""
                      }`}
                    >
                      {fname}
                    </th>
                  ))}
                {showOutput && (
                  <>
                    <th className="px-2.5 py-2 text-center font-medium" title="Click label in any row to flip 0 ↔ 1">
                      True y
                    </th>
                    <th className="px-3 py-2 font-medium">Pred ŷ (Prob)</th>
                    <th className="px-2 py-2 text-center font-medium">Class</th>
                    <th className="px-2.5 py-2 text-right font-medium">ŷ − y</th>
                    <th className="px-2.5 py-2 text-right font-medium">Loss ℓᵢ</th>
                    <th className="px-2.5 py-2 text-center font-medium">Status</th>
                  </>
                )}
                <th className="px-3 py-2 text-right font-medium">3D / Del</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredRows.map(({ sample, pred, idx }) => {
                const isSelected = idx === inspectedIndex;
                return (
                  <tr
                    key={sample.id}
                    className={`transition ${
                      isSelected
                        ? "bg-[#F0C674]/10"
                        : "hover:bg-white/[0.025]"
                    }`}
                  >
                    {/* Row Index & Badges */}
                    <td className="px-3 py-2 text-[var(--text-secondary)]">
                      <span
                        className={
                          isSelected ? "font-bold text-[#F0C674]" : ""
                        }
                      >
                        {idx + 1}
                      </span>
                      {sample.isOutlier && (
                        <span className="ml-1.5 rounded bg-[#F0C674]/20 px-1 py-0.5 text-[10px] font-semibold text-[#F0C674]">
                          OUTLIER
                        </span>
                      )}
                      {sample.wasMissingX2 && (
                        <span className="ml-1.5 rounded bg-[#58C4DD]/20 px-1 py-0.5 text-[10px] font-semibold text-[#58C4DD]">
                          NaN
                        </span>
                      )}
                    </td>

                    {/* Train/Val Split Badge */}
                    <td className="border-r border-[var(--border-subtle)] px-2.5 py-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                          sample.split === "train"
                            ? "bg-white/[0.07] text-[var(--text-primary)]"
                            : "border border-white/15 text-[var(--text-secondary)]"
                        }`}
                      >
                        {sample.split}
                      </span>
                    </td>

                    {/* 1. RAW INPUT */}
                    {showRaw && (
                      <>
                        <td className="px-3 py-2 text-[var(--text-primary)]">
                          {datasetId === "loan"
                            ? `$${Math.round(sample.rawX1).toLocaleString()}`
                            : sample.rawX1.toFixed(3)}
                        </td>
                        <td
                          className={`px-3 py-2 ${
                            !dataset.hasCategories
                              ? "border-r border-[var(--border-subtle)]"
                              : ""
                          }`}
                        >
                          {sample.wasMissingX2 ? (
                            <span className="text-[#F0C674]">
                              NaN → {sample.imputedX2.toFixed(1)}
                            </span>
                          ) : datasetId === "loan" ? (
                            `${sample.rawX2.toFixed(1)}y`
                          ) : (
                            sample.rawX2.toFixed(3)
                          )}
                        </td>
                        {dataset.hasCategories && (
                          <td className="border-r border-[var(--border-subtle)] px-3 py-2 text-[var(--text-secondary)]">
                            {sample.category ?? "—"}
                          </td>
                        )}
                      </>
                    )}

                    {/* 2. PREPROCESSED LAYER 0 INPUT */}
                    {showScaled &&
                      sample.features.map((val, fIdx) => (
                        <td
                          key={fIdx}
                          className={`px-2.5 py-2 text-right text-[#58C4DD] ${
                            fIdx === sample.features.length - 1
                              ? "border-r border-[var(--border-subtle)]"
                              : ""
                          }`}
                        >
                          {Math.abs(val) > 999
                            ? val.toFixed(0)
                            : val.toFixed(2)}
                        </td>
                      ))}

                    {/* 3. LIVE OUTPUT DATASET */}
                    {showOutput && pred && (
                      <>
                        <td className="px-2.5 py-2 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateRowValue(sample.id, {
                                label: sample.label === 1 ? 0 : 1,
                              })
                            }
                            title="Click to flip ground-truth label 0 ↔ 1"
                            className={`inline-flex h-6 w-7 items-center justify-center rounded font-semibold transition ${
                              sample.label === 1
                                ? "bg-[#73C991]/18 text-[#73C991] hover:bg-[#73C991]/30"
                                : "bg-[#E06C75]/18 text-[#E06C75] hover:bg-[#E06C75]/30"
                            }`}
                          >
                            {sample.label}
                          </button>
                        </td>

                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                              <div
                                className={`h-full rounded-full ${
                                  pred.pred >= 0.5
                                    ? "bg-[#73C991]"
                                    : "bg-[#E06C75]"
                                }`}
                                style={{
                                  width: `${Math.round(pred.pred * 100)}%`,
                                }}
                              />
                            </div>
                            <span className="w-12 text-right text-[var(--text-primary)]">
                              {pred.pred.toFixed(3)}
                            </span>
                          </div>
                        </td>

                        <td className="px-2 py-2 text-center">
                          <span
                            className={
                              pred.predClass === 1
                                ? "text-[#73C991]"
                                : "text-[#E06C75]"
                            }
                          >
                            {pred.predClass}
                          </span>
                        </td>

                        <td
                          className={`px-2.5 py-2 text-right ${
                            Math.abs(pred.error) > 0.5
                              ? "text-[#E06C75]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {pred.error >= 0 ? "+" : ""}
                          {pred.error.toFixed(3)}
                        </td>

                        <td className="px-2.5 py-2 text-right text-[var(--text-secondary)]">
                          {pred.loss.toFixed(3)}
                        </td>

                        <td className="px-2.5 py-2 text-center">
                          {pred.correct ? (
                            <span className="rounded bg-[#73C991]/15 px-1.5 py-0.5 text-[11px] font-medium text-[#73C991]">
                              ✓ OK
                            </span>
                          ) : (
                            <span className="rounded bg-[#E06C75]/18 px-1.5 py-0.5 text-[11px] font-medium text-[#E06C75]">
                              ✗ Miss
                            </span>
                          )}
                        </td>
                      </>
                    )}

                    {/* Row Actions */}
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onInspectRow(idx);
                            onClose();
                          }}
                          className="rounded border border-[var(--border-default)] bg-[var(--bg-inset)] px-2 py-0.5 text-[11px] text-[var(--text-primary)] transition hover:border-[#F0C674] hover:text-[#F0C674]"
                        >
                          3D →
                        </button>
                        <button
                          type="button"
                          disabled={dataset.samples.length <= 8}
                          onClick={() => onDeleteRow(sample.id)}
                          aria-label={`Delete sample row ${idx + 1}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] transition hover:bg-[#E06C75]/15 hover:text-[#E06C75] disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Tip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] px-5 py-2.5 text-xs text-[var(--text-secondary)]">
          <span>
            Showing <strong className="text-[var(--text-primary)]">{filteredRows.length}</strong> of{" "}
            {counts.total} samples · Click any <strong className="text-[var(--text-primary)]">True y</strong> cell to flip its label, or click <strong className="text-[#F0C674]">3D →</strong> to trace that row through the network.
          </span>
          <span className="font-mono text-[var(--text-primary)] tabular-nums">
            Accuracy: {(((counts.total - counts.wrong) / Math.max(1, counts.total)) * 100).toFixed(1)}% ({counts.total - counts.wrong}/{counts.total})
          </span>
        </div>
      </div>
    </div>
  );
};

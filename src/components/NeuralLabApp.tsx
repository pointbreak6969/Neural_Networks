"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  StepForward,
  Table2,
} from "lucide-react";
import { NeuralNetworkEngine } from "@/lib/nn/engine";
import { generateDataset, preprocessDataset } from "@/lib/nn/preprocessing";
import {
  explainActivation,
  explainDropout,
  explainEncoding,
  explainImputation,
  explainInit,
  explainLoss,
  explainNormalization,
  explainOptimizer,
  explainScaling,
  explainStepPhase,
} from "@/lib/nn/explainers";
import {
  CityCategory,
  ConceptEvent,
  DatasetId,
  NetworkConfig,
  PreprocessConfig,
  RawDataPoint,
  SelectedElement,
  StepPhase,
} from "@/lib/nn/types";
import { NeuralNetwork3D } from "./NeuralNetwork3D";
import { DataBoundaryCanvas } from "./DataBoundaryCanvas";
import { LiveMathInspector } from "./LiveMathInspector";
import { HistoryPoint, TelemetryPanel } from "./TelemetryPanel";
import { ControlDock, DockTab } from "./ControlDock";
import { ConceptExplainerBar } from "./ConceptExplainerBar";
import Link from "next/link";
import { CompactDatasetList, DatasetExplorerModal } from "./DatasetViewer";

const DEFAULT_PREPROCESS: PreprocessConfig = {
  scaling: "zscore",
  encoding: "onehot",
  imputation: "median",
};

const DEFAULT_NETWORK: NetworkConfig = {
  hiddenLayers: [4, 4],
  activation: "relu",
  normalization: "batchnorm",
  init: "he",
  optimizer: "adam",
  loss: "bce",
  learningRate: 0.04,
  dropoutRate: 0.0,
  l1Lambda: 0.0,
  l2Lambda: 0.001,
  evalMode: false,
  batchSize: 16,
};

const STEP_ORDER: StepPhase[] = [
  "forward",
  "normalize",
  "loss",
  "backward",
  "update",
];

type RightTab = "inspector" | "metrics" | "dataset";

export const NeuralLabApp: React.FC = () => {
  const [datasetId, setDatasetId] = useState<DatasetId>("xor");
  const [noise, setNoise] = useState<number>(0.1);
  const [rawPoints, setRawPoints] = useState<RawDataPoint[]>(() =>
    generateDataset("xor", 0.1, 42, false)
  );
  const [preprocessConfig, setPreprocessConfig] =
    useState<PreprocessConfig>(DEFAULT_PREPROCESS);
  const [networkConfig, setNetworkConfig] =
    useState<NetworkConfig>(DEFAULT_NETWORK);

  const [inspectedIdx, setInspectedIdx] = useState<number>(0);
  const [selected, setSelected] = useState<SelectedElement | null>(null);
  const [leftTab, setLeftTab] = useState<DockTab>("brain");
  const [rightTab, setRightTab] = useState<RightTab>("inspector");
  const [datasetModalOpen, setDatasetModalOpen] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [stepPhase, setStepPhase] = useState<StepPhase>("idle");
  const [pulseTrigger, setPulseTrigger] = useState<{
    id: number;
    direction: "forward" | "backward" | "both";
  }>({ id: 0, direction: "forward" });
  const [cameraPreset, setCameraPreset] = useState<{
    id: number;
    view: "overview" | "side" | "front" | "top";
  }>({ id: 0, view: "overview" });
  const [showLabels, setShowLabels] = useState<boolean>(true);

  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [conceptEvent, setConceptEvent] = useState<ConceptEvent>(() =>
    explainStepPhase("idle")
  );

  const [renderTick, setRenderTick] = useState<number>(0);

  const dataset = useMemo(
    () => preprocessDataset(rawPoints, preprocessConfig, datasetId),
    [rawPoints, preprocessConfig, datasetId]
  );

  const engineRef = useRef<NeuralNetworkEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new NeuralNetworkEngine(
      dataset.featureNames.length,
      DEFAULT_NETWORK,
      1337
    );
    engineRef.current.evaluateAndCache(dataset, 0);
  }

  // Loan Data has more inputs than the other datasets. Resize the network before
  // anything below reads it: an effect would run one render too late and crash.
  const inputCount = dataset.featureNames.length;
  if (engineRef.current.inputSize !== inputCount) {
    engineRef.current.setInputSize(inputCount, false);
    engineRef.current.evaluateAndCache(
      dataset,
      Math.min(inspectedIdx, dataset.samples.length - 1)
    );
  }
  useEffect(() => {
    // The network was rebuilt, so the old selection and history no longer apply
    setSelected(null);
    setHistory([]);
  }, [inputCount]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.evaluateAndCache(
      dataset,
      Math.min(inspectedIdx, dataset.samples.length - 1)
    );
    setRenderTick((t) => t + 1);
  }, [dataset, inspectedIdx]);

  const { snapshot, grid, predictions } = useMemo(() => {
    void renderTick;
    const eng = engineRef.current!;
    return {
      snapshot: eng.getSnapshot(dataset),
      grid: eng.predictGrid(dataset, 26),
      predictions: eng.evaluateAllSamples(dataset),
    };
  }, [dataset, renderTick]);

  // Automatically reveal the Equation Inspector tab when user selects a 3D neuron or synapse
  const handleSelect3D = useCallback((el: SelectedElement | null) => {
    setSelected(el);
    if (el) setRightTab("inspector");
  }, []);

  // Real-time training loop
  useEffect(() => {
    if (!isPlaying) return;
    let tickCount = 0;
    const timer = window.setInterval(() => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.trainEpoch(dataset, inspectedIdx);
      const snap = eng.getSnapshot(dataset);

      setHistory((prev) => {
        const next = [
          ...prev,
          {
            epoch: snap.metrics.epoch,
            trainLoss: snap.metrics.trainLoss,
            valLoss: snap.metrics.valLoss,
            trainAcc: snap.metrics.trainAcc,
            valAcc: snap.metrics.valAcc,
          },
        ];
        return next.length > 140 ? next.slice(next.length - 140) : next;
      });

      setStepPhase(tickCount % 2 === 0 ? "forward" : "backward");
      if (tickCount % 3 === 0) {
        setPulseTrigger((p) => ({
          id: p.id + 1,
          direction: tickCount % 6 === 0 ? "forward" : "backward",
        }));
      }
      tickCount++;
      setRenderTick((t) => t + 1);
    }, 240);

    return () => window.clearInterval(timer);
  }, [isPlaying, dataset, inspectedIdx]);

  const handleStepPhase = useCallback(() => {
    setIsPlaying(false);
    const eng = engineRef.current;
    if (!eng) return;

    const currIdx = STEP_ORDER.indexOf(stepPhase);
    const nextPhase = STEP_ORDER[(currIdx + 1) % STEP_ORDER.length];
    setStepPhase(nextPhase);
    setConceptEvent(explainStepPhase(nextPhase));

    if (nextPhase === "forward") {
      eng.evaluateAndCache(dataset, inspectedIdx);
      setPulseTrigger((p) => ({ id: p.id + 1, direction: "forward" }));
    } else if (nextPhase === "normalize") {
      eng.evaluateAndCache(dataset, inspectedIdx);
    } else if (nextPhase === "backward") {
      setPulseTrigger((p) => ({ id: p.id + 1, direction: "backward" }));
    } else if (nextPhase === "update") {
      eng.trainEpoch(dataset, inspectedIdx);
      const snap = eng.getSnapshot(dataset);
      setHistory((prev) => [
        ...prev,
        {
          epoch: snap.metrics.epoch,
          trainLoss: snap.metrics.trainLoss,
          valLoss: snap.metrics.valLoss,
          trainAcc: snap.metrics.trainAcc,
          valAcc: snap.metrics.valAcc,
        },
      ]);
      setPulseTrigger((p) => ({ id: p.id + 1, direction: "both" }));
    }
    setRenderTick((t) => t + 1);
  }, [stepPhase, dataset, inspectedIdx]);

  const handleSingleEpoch = useCallback(() => {
    setIsPlaying(false);
    const eng = engineRef.current;
    if (!eng) return;
    eng.trainEpoch(dataset, inspectedIdx);
    const snap = eng.getSnapshot(dataset);
    setHistory((prev) => [
      ...prev,
      {
        epoch: snap.metrics.epoch,
        trainLoss: snap.metrics.trainLoss,
        valLoss: snap.metrics.valLoss,
        trainAcc: snap.metrics.trainAcc,
        valAcc: snap.metrics.valAcc,
      },
    ]);
    setStepPhase("update");
    setPulseTrigger((p) => ({ id: p.id + 1, direction: "both" }));
    setRenderTick((t) => t + 1);
  }, [dataset, inspectedIdx]);

  const handleResetWeights = useCallback(() => {
    setIsPlaying(false);
    const eng = engineRef.current;
    if (!eng) return;
    eng.rebuild(true, Math.floor(Math.random() * 100000));
    eng.evaluateAndCache(dataset, inspectedIdx);
    setHistory([]);
    setStepPhase("idle");
    setConceptEvent(explainInit(networkConfig.init));
    setRenderTick((t) => t + 1);
  }, [dataset, inspectedIdx, networkConfig.init]);

  const handleChangeNetwork = useCallback(
    (patch: Partial<NetworkConfig>, resetWeights = false) => {
      const eng = engineRef.current;
      if (!eng) return;
      const merged: NetworkConfig = {
        ...networkConfig,
        ...patch,
        hiddenLayers: patch.hiddenLayers
          ? [...patch.hiddenLayers]
          : [...networkConfig.hiddenLayers],
      };
      setNetworkConfig(merged);
      eng.updateConfig(patch, !resetWeights);
      if (resetWeights) {
        eng.rebuild(true);
        setHistory([]);
      }
      eng.evaluateAndCache(dataset, inspectedIdx);
      setRenderTick((t) => t + 1);

      if (patch.activation !== undefined) {
        setConceptEvent(explainActivation(patch.activation));
      } else if (patch.normalization !== undefined) {
        setConceptEvent(explainNormalization(patch.normalization));
      } else if (patch.init !== undefined) {
        setConceptEvent(explainInit(patch.init));
      } else if (patch.optimizer !== undefined) {
        setConceptEvent(explainOptimizer(patch.optimizer));
      } else if (patch.loss !== undefined) {
        setConceptEvent(explainLoss(patch.loss));
      } else if (patch.dropoutRate !== undefined) {
        setConceptEvent(explainDropout(patch.dropoutRate, merged.evalMode));
      } else if (patch.evalMode !== undefined) {
        setConceptEvent(
          patch.evalMode
            ? {
                id: `eval-${Date.now()}`,
                title: "Inference (Eval) Mode Active",
                badge: "Deterministic",
                tone: "emerald",
                summary:
                  "All dropped neurons are restored and BatchNorm switched to frozen Running Mean & Variance.",
                formula:
                  "\\tilde{z}_{\\text{test}} = \\gamma\\frac{z - \\mu_{\\text{run}}}{\\sqrt{\\sigma_{\\text{run}}^2 + \\epsilon}} + \\beta",
                detail:
                  "Single-sample inference is now 100% deterministic and independent of batch composition.",
              }
            : {
                id: `train-${Date.now()}`,
                title: "Training Mode Active",
                badge: "Mini-Batch",
                tone: "cyan",
                summary:
                  "BatchNorm uses live mini-batch statistics and Inverted Dropout is re-enabled.",
                formula:
                  "\\mu_B = \\frac{1}{m}\\sum z_i, \\quad a_{\\text{drop}} = \\frac{r \\odot a}{1-p}",
                detail:
                  "Press Train (Space) or Step (S) to run forward and backward passes.",
              }
        );
      } else if (patch.l1Lambda !== undefined && patch.l1Lambda > 0) {
        setConceptEvent({
          id: `l1-${Date.now()}`,
          title: `L1 Sparsity Penalty (λ₁ = ${patch.l1Lambda.toFixed(3)})`,
          badge: "Lasso Pruning",
          tone: "violet",
          summary:
            "Constant shrinkage λ₁·sign(w) drives weak weights to exact zero and prunes them from 3D.",
          formula:
            "w \\leftarrow w - \\eta\\left(\\frac{\\partial L}{\\partial w} + \\lambda_1\\,\\text{sign}(w)\\right)",
          detail:
            "Switch to the Metrics tab to watch weight Sparsity % climb as synapses fade out.",
        });
      } else if (patch.l2Lambda !== undefined && patch.l2Lambda > 0) {
        setConceptEvent({
          id: `l2-${Date.now()}`,
          title: `L2 Weight Decay (λ₂ = ${patch.l2Lambda.toFixed(3)})`,
          badge: "Regularization",
          tone: "cyan",
          summary:
            "Shrinks large weights proportionally each step to keep the decision boundary smooth.",
          formula:
            "w \\leftarrow (1 - \\eta\\lambda_2)w - \\eta\\frac{\\partial L}{\\partial w}",
          detail:
            "Watch Train Loss and Val Loss stay closer together on noisy datasets.",
        });
      }
    },
    [networkConfig, dataset, inspectedIdx]
  );

  // Studio keyboard shortcuts (Space = Train/Pause, S = Step, E = Eval, R = Reset, D = Dataset, Esc = Clear selection)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (datasetModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        handleStepPhase();
      } else if (e.key === "e" || e.key === "E") {
        e.preventDefault();
        handleChangeNetwork({ evalMode: !networkConfig.evalMode });
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        handleResetWeights();
      } else if (e.key === "d" || e.key === "D") {
        e.preventDefault();
        setDatasetModalOpen((o) => !o);
      } else if (e.key === "Escape") {
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    datasetModalOpen,
    handleStepPhase,
    handleChangeNetwork,
    handleResetWeights,
    networkConfig.evalMode,
  ]);

  const handleAddLayer = useCallback(() => {
    if (networkConfig.hiddenLayers.length >= 4) return;
    const nextLayers = [...networkConfig.hiddenLayers, 4];
    setSelected(null);
    handleChangeNetwork({ hiddenLayers: nextLayers }, false);
    setConceptEvent({
      id: `add-layer-${Date.now()}`,
      title: `Added Hidden Layer ${nextLayers.length} (4 units)`,
      badge: `Depth ${nextLayers.length}`,
      tone: "emerald",
      summary:
        "Another non-linear transformation layer allows deeper hierarchical folding of input space.",
      formula: "f(x) = f_L\\circ \\dots \\circ f_2 \\circ f_1(x)",
      detail:
        "Pair deeper topologies with ReLU and BatchNorm so gradients remain healthy in early layers.",
    });
  }, [networkConfig.hiddenLayers, handleChangeNetwork]);

  const handleRemoveLayer = useCallback(() => {
    if (networkConfig.hiddenLayers.length === 0) return;
    const nextLayers = networkConfig.hiddenLayers.slice(0, -1);
    setSelected(null);
    handleChangeNetwork({ hiddenLayers: nextLayers }, false);
    setConceptEvent({
      id: `rem-layer-${Date.now()}`,
      title:
        nextLayers.length === 0
          ? "0 Hidden Layers — Linear Classifier"
          : `Removed Hidden Layer (Depth ${nextLayers.length})`,
      badge: nextLayers.length === 0 ? "Linear Only" : "Shallower",
      tone: nextLayers.length === 0 ? "rose" : "amber",
      summary:
        nextLayers.length === 0
          ? "Without hidden layers, the model reduces to logistic regression and can only draw one straight line."
          : "Reduced network depth — lower capacity and faster convergence on simple tasks.",
      formula:
        nextLayers.length === 0
          ? "\\hat{y} = \\sigma(w^\\top x + b)"
          : `\\text{Layers} = [${nextLayers.join(", ")}]`,
      detail: "Observe how the 3D graph and 2D decision boundary immediately simplify.",
    });
  }, [networkConfig.hiddenLayers, handleChangeNetwork]);

  const handleChangeLayerSize = useCallback(
    (hiddenIdx: number, delta: number) => {
      const nextLayers = [...networkConfig.hiddenLayers];
      const target = Math.max(1, Math.min(8, nextLayers[hiddenIdx] + delta));
      if (target === nextLayers[hiddenIdx]) return;
      nextLayers[hiddenIdx] = target;
      setSelected(null);
      handleChangeNetwork({ hiddenLayers: nextLayers }, false);
      setConceptEvent({
        id: `resize-layer-${Date.now()}`,
        title: `Hidden Layer ${hiddenIdx + 1} → ${target} Neurons`,
        badge: "Width Edit",
        tone: delta > 0 ? "cyan" : "amber",
        summary:
          delta > 0
            ? "Added a neuron to widen this layer's representation while preserving existing weights."
            : "Removed a neuron to narrow this layer's bottleneck while keeping surviving weights.",
        formula: `W^{(${hiddenIdx + 1})} \\in \\mathbb{R}^{n_{\\text{in}} \\times ${target}}`,
        detail: "Each neuron defines a hyperplane that ReLU/Tanh bends to sculpt the decision boundary.",
      });
    },
    [networkConfig.hiddenLayers, handleChangeNetwork]
  );

  const handleChangePreprocess = useCallback(
    (patch: Partial<PreprocessConfig>) => {
      const next = { ...preprocessConfig, ...patch };
      setPreprocessConfig(next);
      const preview = preprocessDataset(rawPoints, next, datasetId);
      if (patch.scaling !== undefined) {
        setConceptEvent(explainScaling(patch.scaling, preview.conditionNumberApprox));
      } else if (patch.encoding !== undefined) {
        setConceptEvent(explainEncoding(patch.encoding));
      } else if (patch.imputation !== undefined) {
        setConceptEvent(explainImputation(patch.imputation));
      }
    },
    [preprocessConfig, rawPoints, datasetId]
  );

  const handleChangeDataset = useCallback(
    (id: DatasetId) => {
      setIsPlaying(false);
      setDatasetId(id);
      const pts = generateDataset(id, noise, 42, false);
      setRawPoints(pts);
      setInspectedIdx(0);
      setHistory([]);
      setSelected(null);
      engineRef.current?.rebuild(true);
      setConceptEvent({
        id: `ds-${id}-${Date.now()}`,
        title: `Dataset → ${id.toUpperCase()}`,
        badge: id === "loan" ? "Mixed Tabular" : "2D Geometry",
        tone: id === "loan" ? "amber" : "cyan",
        summary:
          id === "loan"
            ? "Mixed tabular features: raw Income ($25k–$125k), missing Credit Years, and City categories."
            : `Loaded ${id.toUpperCase()}. Click points on the Decision Boundary to inspect, add, or erase samples.`,
        formula:
          id === "loan"
            ? "x = [\\text{Scale}(\\text{Inc}),\\; \\text{Impute}(\\text{Yr}),\\; \\text{Encode}(\\text{City})]"
            : "X \\in \\mathbb{R}^{N \\times 2}, \\quad y \\in \\{0, 1\\}",
        detail:
          id === "loan"
            ? "Experiment with Scaling, Encoding (One-Hot vs Ordinal vs Target), and Imputation in the Data tab."
            : "Press Train (Space) or Step (S) to watch the network fold the boundary.",
      });
    },
    [noise]
  );

  const handleChangeNoise = useCallback(
    (val: number) => {
      setNoise(val);
      const hasOut = rawPoints.some((p) => p.isOutlier);
      setRawPoints(generateDataset(datasetId, val, 42, hasOut));
    },
    [datasetId, rawPoints]
  );

  const handleAddPoint = useCallback(
    (rawX1: number, rawX2: number, label: 0 | 1) => {
      const newPt: RawDataPoint = {
        id: `custom-${Date.now()}`,
        rawX1,
        rawX2,
        category: datasetId === "loan" ? "LA" : undefined,
        label,
        split: "train",
      };
      setRawPoints((prev) => [...prev, newPt]);
      setConceptEvent({
        id: `add-pt-${Date.now()}`,
        title: `Added Class ${label} Training Sample`,
        badge: "Live Edit",
        tone: label === 1 ? "emerald" : "rose",
        summary: "Scaler statistics automatically refit on the updated training split.",
        formula: `(x_1, x_2) = (${rawX1.toFixed(1)},\\; ${rawX2.toFixed(1)}), \\quad y = ${label}`,
        detail: "Train a few epochs to watch the boundary adapt around the new sample.",
      });
    },
    [datasetId]
  );

  const handleRemovePoint = useCallback((id: string) => {
    setRawPoints((prev) => prev.filter((p) => p.id !== id));
    setInspectedIdx(0);
  }, []);

  const handleAddTableRow = useCallback(
    (
      rawX1: number,
      rawX2: number,
      label: 0 | 1,
      split: "train" | "val",
      category?: CityCategory
    ) => {
      const newPt: RawDataPoint = {
        id: `table-${Date.now()}`,
        rawX1,
        rawX2,
        category,
        label,
        split,
      };
      setRawPoints((prev) => [...prev, newPt]);
      setConceptEvent({
        id: `add-row-${Date.now()}`,
        title: `Inserted ${split === "train" ? "Training" : "Validation"} Row (y = ${label})`,
        badge: "Dataset Table",
        tone: label === 1 ? "emerald" : "rose",
        summary:
          split === "train"
            ? "New training row added — scalers & encoders refitted automatically!"
            : "New held-out validation row added — evaluated live without leaking into training stats!",
        formula: `(x_1, x_2) = (${rawX1.toFixed(2)},\\; ${rawX2.toFixed(2)}), \\quad y = ${label}`,
        detail: "See its live predicted probability ŷ update in the Output Dataset columns.",
      });
    },
    []
  );

  const handleUpdateRowValue = useCallback(
    (
      id: string,
      patch: { rawX1?: number; rawX2?: number; label?: 0 | 1; category?: CityCategory }
    ) => {
      setRawPoints((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
      );
    },
    []
  );

  const handleInjectOutlier = useCallback(() => {
    const alreadyHas = rawPoints.some((p) => p.isOutlier);
    if (alreadyHas) {
      setRawPoints((prev) => prev.filter((p) => !p.isOutlier));
      setConceptEvent({
        id: `rem-out-${Date.now()}`,
        title: "Outlier Removed",
        badge: "Normalized Range",
        tone: "emerald",
        summary: "Training distribution bounds returned to normal range.",
        formula: "x_{\\max} \\leftarrow \\text{normal range}",
        detail: "Notice how condition ratio κ immediately settles.",
      });
      return;
    }

    const outlier: RawDataPoint =
      datasetId === "loan"
        ? {
            id: "pt-outlier-billionaire",
            rawX1: 500000,
            rawX2: 2.0,
            category: "NYC",
            label: 1,
            split: "train",
            isOutlier: true,
          }
        : datasetId === "exam"
        ? {
            id: "pt-outlier-typo",
            rawX1: 60,
            rawX2: 7,
            label: 1,
            split: "train",
            isOutlier: true,
          }
        : {
            id: "pt-outlier-extreme",
            rawX1: 8.5,
            rawX2: -7.5,
            label: 1,
            split: "train",
            isOutlier: true,
          };

    setRawPoints((prev) => [...prev, outlier]);
    setConceptEvent({
      id: `add-out-${Date.now()}`,
      title:
        datasetId === "loan"
          ? "Injected $500,000 Outlier"
          : datasetId === "exam"
          ? "Injected a Typo: 60 Hours of Study"
          : "Injected Extreme Outlier (8.5, −7.5)",
      badge: "Scaling Stress Test",
      tone: "amber",
      summary:
        "Compare Min-Max vs Z-Score vs Robust (Median/IQR) Scaling in the Data tab.",
      formula: "x'_{\\text{robust}} = \\frac{x - \\text{Median}}{Q_3 - Q_1}",
      detail:
        "Min-Max squashes normal points near 0 while Robust Scaling keeps normal features undisturbed.",
    });
  }, [rawPoints, datasetId]);

  const handleResetData = useCallback(() => {
    setRawPoints(generateDataset(datasetId, noise, 42, false));
    setInspectedIdx(0);
  }, [datasetId, noise]);

  const handleEditWeight = useCallback(
    (lIdx: number, fromIdx: number, toIdx: number, val: number) => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.setWeight(lIdx, fromIdx, toIdx, val);
      eng.evaluateAndCache(dataset, inspectedIdx);
      setRenderTick((t) => t + 1);
    },
    [dataset, inspectedIdx]
  );

  const handleEditBias = useCallback(
    (lIdx: number, nIdx: number, val: number) => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.setBias(lIdx, nIdx, val);
      eng.evaluateAndCache(dataset, inspectedIdx);
      setRenderTick((t) => t + 1);
    },
    [dataset, inspectedIdx]
  );

  const handleEditGamma = useCallback(
    (lIdx: number, nIdx: number, val: number) => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.setGamma(lIdx, nIdx, val);
      eng.evaluateAndCache(dataset, inspectedIdx);
      setRenderTick((t) => t + 1);
    },
    [dataset, inspectedIdx]
  );

  const handleEditBeta = useCallback(
    (lIdx: number, nIdx: number, val: number) => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.setBeta(lIdx, nIdx, val);
      eng.evaluateAndCache(dataset, inspectedIdx);
      setRenderTick((t) => t + 1);
    },
    [dataset, inspectedIdx]
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:h-dvh lg:overflow-hidden">
      {/* ARCHITECTURAL TOP STUDIO BAR */}
      <header className="z-30 flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 py-2 sm:px-4 lg:h-12 lg:flex-nowrap lg:py-0">
        {/* Left: Minimal Geometric Emblem + Wordmark + Live KPI Telemetry */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <line x1="4" y1="6" x2="10" y2="10" stroke="#58C4DD" strokeWidth="1.4" />
              <line x1="4" y1="14" x2="10" y2="10" stroke="#E06C75" strokeWidth="1.4" />
              <line x1="10" y1="10" x2="16" y2="10" stroke="#F0C674" strokeWidth="1.4" />
              <circle cx="4" cy="6" r="2.2" fill="#58C4DD" />
              <circle cx="4" cy="14" r="2.2" fill="#E06C75" />
              <circle cx="10" cy="10" r="2.6" fill="#F0C674" />
              <circle cx="16" cy="10" r="2.2" fill="#73C991" />
            </svg>
            <h1 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Neural Lab{" "}
              <span className="font-mono text-xs font-normal text-[var(--text-secondary)]">
                3D
              </span>
            </h1>
          </div>
          <Link
            href="/"
            className="whitespace-nowrap rounded-md border border-[var(--border-default)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)]"
          >
            Back to course
          </Link>

          <div
            aria-label="Live training metrics"
            className="hidden items-center gap-3 border-l border-[var(--border-subtle)] pl-4 font-mono text-xs tabular-nums xl:flex"
          >
            <span className="text-[var(--text-secondary)]">
              Epoch{" "}
              <strong className="font-semibold text-[var(--text-primary)]">
                {snapshot.metrics.epoch}
              </strong>
            </span>
            <span className="text-[var(--text-secondary)]">
              Loss{" "}
              <strong className="font-semibold text-[#58C4DD]">
                {snapshot.metrics.trainLoss.toFixed(3)}
              </strong>
              <span className="mx-0.5 text-[var(--text-muted)]">/</span>
              <strong className="font-semibold text-[#F0C674]">
                {snapshot.metrics.valLoss.toFixed(3)}
              </strong>
            </span>
            <span className="text-[var(--text-secondary)]">
              Val Acc{" "}
              <strong className="font-semibold text-[#73C991]">
                {(snapshot.metrics.valAcc * 100).toFixed(0)}%
              </strong>
            </span>
          </div>
        </div>

        {/* Center: Single Primary CTA + Precision Segmented Transport */}
        <div
          className="flex items-center gap-2 rounded-lg p-0.5"
        >
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? "Pause training (Space)" : "Start training (Space)"}
            className={`flex h-8 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition ${
              isPlaying
                ? "bg-[#F0C674] text-[#09090B] hover:brightness-105"
                : "bg-[#F4F4F5] text-[#09090B] hover:bg-white"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Train
              </>
            )}
          </button>

          <div className="flex items-center divide-x divide-[var(--border-subtle)] overflow-hidden rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)]">
            <button
              type="button"
              onClick={handleStepPhase}
              title="Step through Forward → Normalize → Loss → Backprop → Update (Shortcut: S)"
              className="flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)]"
            >
              <StepForward className="h-3.5 w-3.5 text-[#58C4DD]" aria-hidden="true" />
              <span>Step</span>
              <span className="hidden rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] uppercase text-[var(--text-secondary)] sm:inline">
                {stepPhase}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSingleEpoch}
              title="Run one full training epoch"
              className="flex h-8 items-center gap-1 px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">+1 Epoch</span>
            </button>

            <button
              type="button"
              onClick={handleResetWeights}
              aria-label="Reset weights (Shortcut: R)"
              title="Re-initialize weights (Shortcut: R)"
              className="flex h-8 items-center gap-1 px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Right: Dataset */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDatasetModalOpen(true)}
            aria-pressed={datasetModalOpen}
            title="Inspect full Input & Output Dataset tables (Shortcut: D)"
            className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
          >
            <Table2 className="h-3.5 w-3.5 text-[#73C991]" aria-hidden="true" />
            <span>Dataset</span>
          </button>
        </div>
      </header>

      {/* MAIN FULL-VIEWPORT 3-PANE INSTRUMENT WORKBENCH */}
      <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[268px_minmax(0,1fr)_324px]">
        {/* LEFT RAIL: Flat Hairline Controls */}
        <aside
          className="min-h-0 border-b border-[var(--border-subtle)] lg:border-b-0 lg:border-r"
        >
          <ControlDock
            activeTab={leftTab}
            onTabChange={setLeftTab}
            datasetId={datasetId}
            noise={noise}
            preprocessConfig={preprocessConfig}
            networkConfig={networkConfig}
            hasCategories={dataset.hasCategories}
            hasMissing={dataset.hasMissing}
            onChangeDataset={handleChangeDataset}
            onChangeNoise={handleChangeNoise}
            onChangePreprocess={handleChangePreprocess}
            onChangeNetwork={handleChangeNetwork}
            onAddLayer={handleAddLayer}
            onRemoveLayer={handleRemoveLayer}
            onChangeLayerSize={handleChangeLayerSize}
          />
        </aside>

        {/* CENTER HERO STAGE: Full-Bleed 3D Neural Network + Floating 3B1B Subtitle */}
        <section
          className="relative min-h-[520px] min-w-0 lg:min-h-0"
        >
          <NeuralNetwork3D
            snapshot={snapshot}
            config={networkConfig}
            selected={selected}
            onSelect={handleSelect3D}
            stepPhase={stepPhase}
            pulseTrigger={pulseTrigger}
            cameraPreset={cameraPreset}
            onCycleCamera={() =>
              setCameraPreset((c) => {
                const views: Array<"overview" | "side" | "front" | "top"> = [
                  "overview",
                  "side",
                  "front",
                  "top",
                ];
                const next = views[(views.indexOf(c.view) + 1) % views.length];
                return { id: c.id + 1, view: next };
              })
            }
            showLabels={showLabels}
            onToggleLabels={() => setShowLabels((s) => !s)}
            onToggleEvalMode={() =>
              handleChangeNetwork({ evalMode: !networkConfig.evalMode })
            }
          >
            <ConceptExplainerBar event={conceptEvent} />
          </NeuralNetwork3D>
        </section>

        {/* RIGHT WORKBENCH: Decision Boundary + Clean Tabbed Inspector / Metrics */}
        <aside className="flex min-h-0 flex-col border-t border-[var(--border-subtle)] bg-[var(--bg-panel)] lg:border-l lg:border-t-0">
          <div>
            <DataBoundaryCanvas
              dataset={dataset}
              datasetId={datasetId}
              preprocessConfig={preprocessConfig}
              grid={grid}
              inspectedIndex={Math.min(inspectedIdx, dataset.samples.length - 1)}
              onSelectSample={(idx) => {
                setInspectedIdx(idx);
                setPulseTrigger((p) => ({ id: p.id + 1, direction: "forward" }));
              }}
              onAddPoint={handleAddPoint}
              onRemovePoint={handleRemovePoint}
              onInjectOutlier={handleInjectOutlier}
              onResetData={handleResetData}
            />
          </div>

          {/* Lower Workbench Tabs (Inspector | Metrics | Live Dataset Table) */}
          <div
            role="tablist"
            aria-label="Inspection views"
            className="grid grid-cols-3 border-b border-[var(--border-subtle)] px-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "inspector"}
              onClick={() => setRightTab("inspector")}
              className={`relative flex h-9 items-center justify-center gap-1 text-xs font-semibold transition ${
                rightTab === "inspector"
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Math
              {selected && (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#F0C674]"
                />
              )}
              {rightTab === "inspector" && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1.5 bottom-0 h-[2px] bg-[#F0C674]"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "metrics"}
              onClick={() => setRightTab("metrics")}
              className={`relative flex h-9 items-center justify-center gap-1 text-xs font-semibold transition ${
                rightTab === "metrics"
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Gradients
              {snapshot.metrics.gradHealth !== "healthy" && (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#E06C75]"
                />
              )}
              {rightTab === "metrics" && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1.5 bottom-0 h-[2px] bg-[#F0C674]"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "dataset"}
              onClick={() => setRightTab("dataset")}
              className={`relative flex h-9 items-center justify-center gap-1 text-xs font-semibold transition ${
                rightTab === "dataset"
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Data Table
              {rightTab === "dataset" && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1.5 bottom-0 h-[2px] bg-[#F0C674]"
                />
              )}
            </button>
          </div>

          <div
            className="min-h-0 flex-1 overflow-y-auto"
          >
            {rightTab === "inspector" ? (
              <LiveMathInspector
                snapshot={snapshot}
                config={networkConfig}
                selected={selected}
                onClearSelection={() => setSelected(null)}
                onEditWeight={handleEditWeight}
                onEditBias={handleEditBias}
                onEditGamma={handleEditGamma}
                onEditBeta={handleEditBeta}
              />
            ) : rightTab === "metrics" ? (
              <TelemetryPanel snapshot={snapshot} history={history} />
            ) : (
              <CompactDatasetList
                dataset={dataset}
                datasetId={datasetId}
                predictions={predictions}
                inspectedIndex={Math.min(inspectedIdx, dataset.samples.length - 1)}
                onSelectSample={(idx) => {
                  setInspectedIdx(idx);
                  setPulseTrigger((p) => ({ id: p.id + 1, direction: "forward" }));
                }}
                onOpenFullExplorer={() => setDatasetModalOpen(true)}
              />
            )}
          </div>
        </aside>
      </main>

      <DatasetExplorerModal
        open={datasetModalOpen}
        onClose={() => setDatasetModalOpen(false)}
        dataset={dataset}
        datasetId={datasetId}
        preprocessConfig={preprocessConfig}
        predictions={predictions}
        inspectedIndex={Math.min(inspectedIdx, dataset.samples.length - 1)}
        onInspectRow={(idx) => {
          setInspectedIdx(idx);
          setRightTab("inspector");
          setPulseTrigger((p) => ({ id: p.id + 1, direction: "forward" }));
        }}
        onUpdateRowValue={handleUpdateRowValue}
        onAddRow={handleAddTableRow}
        onDeleteRow={handleRemovePoint}
      />
    </div>
  );
};

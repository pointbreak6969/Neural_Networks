"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { NeuralNetworkEngine } from "@/lib/nn/engine";
import { generateDataset, preprocessDataset } from "@/lib/nn/preprocessing";
import type {
  DatasetId,
  NetworkConfig,
  PreprocessConfig,
  PreprocessedDataset,
} from "@/lib/nn/types";

export const PRACTICE_NETWORK: NetworkConfig = {
  hiddenLayers: [3],
  activation: "sigmoid",
  normalization: "none",
  init: "xavier",
  optimizer: "adam",
  loss: "bce",
  learningRate: 0.1,
  dropoutRate: 0,
  l1Lambda: 0,
  l2Lambda: 0,
  evalMode: false,
  // Bigger than the class, so one round is exactly one weight update
  batchSize: 128,
};
const PRACTICE_SEED = 7;
const GRID = 44;

export interface LossPoint {
  round: number;
  train: number;
  hidden: number;
  /** Share of training examples answered correctly */
  right: number;
}

export interface Lab {
  dataset: PreprocessedDataset;
  engine: NeuralNetworkEngine;
  history: LossPoint[];
}

export function createLab(
  datasetId: DatasetId,
  noise: number,
  network: Partial<NetworkConfig>,
  preprocess: Partial<PreprocessConfig>,
  seed: number,
  outlier = false
): Lab {
  const dataset = preprocessDataset(
    generateDataset(datasetId, noise, 42, outlier),
    { scaling: "zscore", encoding: "onehot", imputation: "median", ...preprocess },
    datasetId
  );
  const engine = new NeuralNetworkEngine(
    dataset.featureNames.length,
    { ...PRACTICE_NETWORK, ...network },
    seed
  );
  engine.evaluateAndCache(dataset, 0);
  const m = engine.getSnapshot(dataset).metrics;
  return { dataset, engine, history: [{ round: 0, train: m.trainLoss, hidden: m.valLoss, right: m.trainAcc }] };
}

export function trainLab(lab: Lab, rounds: number) {
  for (let i = 0; i < rounds; i++) {
    lab.engine.trainEpoch(lab.dataset, 0);
    const m = lab.engine.getSnapshot(lab.dataset).metrics;
    lab.history = [...lab.history, { round: m.epoch, train: m.trainLoss, hidden: m.valLoss, right: m.trainAcc }];
  }
}

export const labGrid = (lab: Lab) => lab.engine.predictGrid(lab.dataset, GRID);

/** The student network that lives through lessons 5 to 8. Row 0 is Maya. */
export function usePractice() {
  const ref = useRef<Lab | null>(null);
  if (!ref.current) ref.current = createLab("exam", 0.1, {}, {}, PRACTICE_SEED);
  const [tick, setTick] = useState(0);

  const train = useCallback((rounds: number) => {
    trainLab(ref.current!, rounds);
    setTick((t) => t + 1);
  }, []);

  const reset = useCallback(() => {
    ref.current = createLab("exam", 0.1, {}, {}, PRACTICE_SEED);
    setTick((t) => t + 1);
  }, []);

  const predict = useCallback((study: number, sleep: number) => {
    const lab = ref.current!;
    return lab.engine.forwardBatch([lab.dataset.transformPoint(study, sleep)], false, false)[0];
  }, []);

  return useMemo(() => {
    void tick;
    const lab = ref.current!;
    const predictions = lab.engine.evaluateAllSamples(lab.dataset);
    const hidden = lab.dataset.valIndices.map((i) => predictions[i]);
    return {
      dataset: lab.dataset,
      snapshot: lab.engine.getSnapshot(lab.dataset),
      grid: labGrid(lab),
      history: lab.history,
      round: lab.engine.epoch,
      hiddenTotal: hidden.length,
      hiddenRight: hidden.filter((p) => p.correct).length,
      train,
      reset,
      predict,
    };
  }, [tick, train, reset, predict]);
}

export type Practice = ReturnType<typeof usePractice>;

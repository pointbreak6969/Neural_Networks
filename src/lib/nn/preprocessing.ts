import {
  CityCategory,
  DatasetId,
  FeatureStats,
  PreprocessConfig,
  PreprocessedDataset,
  ProcessedSample,
  RawDataPoint,
} from "./types";

// Deterministic mulberry32 PRNG so datasets and missions are reproducible
export function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

export function generateDataset(
  datasetId: DatasetId,
  noise = 0.12,
  seed = 42,
  includeOutlier = false
): RawDataPoint[] {
  const rng = createRng(seed);
  const points: RawDataPoint[] = [];
  const total = datasetId === "loan" ? 96 : 120;

  for (let i = 0; i < total; i++) {
    // Ring, spiral and clusters alternate class by index, so they are held out in
    // pairs: a plain i % 4 would put a single class in the validation set.
    // The exam set keeps row 0 (Maya, the worked example of the course) in training.
    const alternates =
      datasetId === "circle" || datasetId === "spiral" || datasetId === "clusters";
    const heldOut = alternates
      ? Math.floor(i / 2) % 4 === 0
      : i % 4 === (datasetId === "exam" ? 3 : 0);
    const split: "train" | "val" = heldOut ? "val" : "train";
    let rawX1 = 0;
    let rawX2 = 0;
    let label: 0 | 1 = 0;
    let category: CityCategory | undefined;
    let missingX2 = false;

    if (datasetId === "exam") {
      // Made-up class: x1 = hours studied, x2 = hours slept. Passing needs both.
      rawX1 = i === 0 ? 6 : Math.round(rng() * 100) / 10;
      rawX2 = i === 0 ? 7 : Math.round((3 + rng() * 7) * 10) / 10;
      const score =
        Math.min((rawX1 - 4) / 2, (rawX2 - 5) / 1.5) + gaussian(rng) * noise;
      label = i === 0 || score > 0 ? 1 : 0;
    } else if (datasetId === "xor") {
      const qx = rng() < 0.5 ? -1 : 1;
      const qy = rng() < 0.5 ? -1 : 1;
      rawX1 = qx * (0.35 + rng() * 0.55) + gaussian(rng) * noise * 0.6;
      rawX2 = qy * (0.35 + rng() * 0.55) + gaussian(rng) * noise * 0.6;
      label = qx * qy > 0 ? 1 : 0;
    } else if (datasetId === "circle") {
      const isInner = i % 2 === 0;
      const r = isInner
        ? rng() * 0.45 + Math.abs(gaussian(rng)) * noise * 0.3
        : 0.68 + rng() * 0.32 + gaussian(rng) * noise * 0.35;
      const angle = rng() * Math.PI * 2;
      rawX1 = r * Math.cos(angle);
      rawX2 = r * Math.sin(angle);
      label = isInner ? 1 : 0;
    } else if (datasetId === "spiral") {
      const arm = i % 2;
      const idx = Math.floor(i / 2);
      const t = (idx / (total / 2)) * 1.0;
      const r = 0.14 + t * 0.85;
      const theta = t * 2.55 * Math.PI + (arm === 1 ? Math.PI : 0);
      rawX1 = r * Math.cos(theta) + gaussian(rng) * noise * 0.35;
      rawX2 = r * Math.sin(theta) + gaussian(rng) * noise * 0.35;
      label = arm as 0 | 1;
    } else if (datasetId === "clusters") {
      const c = i % 2;
      const cx = c === 1 ? 0.45 : -0.45;
      const cy = c === 1 ? 0.38 : -0.38;
      rawX1 = cx + gaussian(rng) * (0.28 + noise * 0.9);
      rawX2 = cy + gaussian(rng) * (0.28 + noise * 0.9);
      label = c as 0 | 1;
      // Add label flip noise when noise is high (great for overfitting mission!)
      if (noise > 0.25 && rng() < 0.12) {
        label = label === 1 ? 0 : 1;
      }
    } else if (datasetId === "loan") {
      // Realistic mixed-scale tabular data!
      // rawX1 = Income ($25,000 - $125,000), rawX2 = Credit History Years (1 - 12)
      const cities: CityCategory[] = ["NYC", "LA", "Chicago"];
      category = cities[i % 3];
      rawX1 = 25000 + rng() * 95000;
      rawX2 = 1 + rng() * 11;
      // ~12% missing credit years (slightly higher risk when missing!)
      missingX2 = rng() < 0.12;
      const cityBoost = category === "NYC" ? 0.35 : category === "LA" ? 0.0 : -0.35;
      const score =
        ((rawX1 - 68000) / 25000) * 1.15 +
        ((rawX2 - 5.8) / 3.2) * 1.05 +
        cityBoost -
        (missingX2 ? 0.6 : 0) +
        gaussian(rng) * noise * 1.8;
      label = score > 0 ? 1 : 0;
    }

    points.push({
      id: `pt-${i}`,
      rawX1,
      rawX2,
      category,
      missingX2,
      label,
      split,
    });
  }

  if (includeOutlier) {
    if (datasetId === "loan") {
      points.push({
        id: "pt-outlier-billionaire",
        rawX1: 500000,
        rawX2: 2.0,
        category: "NYC",
        missingX2: false,
        label: 1,
        split: "train",
        isOutlier: true,
      });
    } else {
      points.push({
        id: "pt-outlier-extreme",
        rawX1: 8.5,
        rawX2: -7.5,
        label: 1,
        split: "train",
        isOutlier: true,
      });
    }
  }

  return points;
}

function computeStats(values: number[], name: string): FeatureStats {
  const n = Math.max(1, values.length);
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((s, v) => s + v, 0) / n;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  const std = Math.sqrt(variance) || 1e-6;
  const min = sorted[0] ?? 0;
  const max = sorted[sorted.length - 1] ?? 1;
  const percentile = (p: number) => {
    const idx = p * (sorted.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo] ?? 0;
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  };
  const q1 = percentile(0.25);
  const median = percentile(0.5);
  const q3 = percentile(0.75);
  const iqr = q3 - q1 || 1e-6;
  return { name, mean, std, min, max, median, q1, q3, iqr };
}

function scaleValue(val: number, stats: FeatureStats, scaling: PreprocessConfig["scaling"]): number {
  if (scaling === "none") return val;
  if (scaling === "zscore") return (val - stats.mean) / (stats.std > 1e-8 ? stats.std : 1);
  if (scaling === "minmax") {
    const range = stats.max - stats.min;
    return range > 1e-8 ? (val - stats.min) / range : 0.5;
  }
  // robust
  return (val - stats.median) / (stats.iqr > 1e-8 ? stats.iqr : 1);
}

/**
 * Strictly fits imputation, target encoding, and scaling statistics ONLY on
 * split === "train" samples, then transforms both train and val sets.
 * Zero data leakage!
 */
export function preprocessDataset(
  rawPoints: RawDataPoint[],
  config: PreprocessConfig,
  datasetId: DatasetId
): PreprocessedDataset {
  const trainPoints = rawPoints.filter((p) => p.split === "train");
  const safeTrain = trainPoints.length > 0 ? trainPoints : rawPoints;

  const hasCategories = rawPoints.some((p) => p.category !== undefined);
  const hasMissing = rawPoints.some((p) => p.missingX2);

  // 1. Fit imputation stats on non-missing training X2
  const observedTrainX2 = safeTrain
    .filter((p) => !p.missingX2)
    .map((p) => p.rawX2);
  const missingTrainCount = safeTrain.filter((p) => p.missingX2).length;
  const obsStatsX2 = computeStats(
    observedTrainX2.length > 0 ? observedTrainX2 : [0],
    "obsX2"
  );
  const imputeFillValue =
    config.imputation === "median"
      ? obsStatsX2.median
      : config.imputation === "mean_flag"
      ? obsStatsX2.mean
      : 0;

  // 2. Fit scaling statistics ONLY on training samples (after imputation)
  const trainX1 = safeTrain.map((p) => p.rawX1);
  const trainX2Imputed = safeTrain.map((p) =>
    p.missingX2 ? imputeFillValue : p.rawX2
  );

  const x1Name =
    datasetId === "loan" ? "Income ($)" : datasetId === "exam" ? "Study (h)" : "x₁";
  const x2Name =
    datasetId === "loan" ? "Credit Yrs" : datasetId === "exam" ? "Sleep (h)" : "x₂";

  const statsX1 = computeStats(trainX1, x1Name);
  const statsX2 = computeStats(trainX2Imputed, x2Name);

  // 3. Fit smoothed target encoding ONLY on training samples
  const globalTargetMean =
    safeTrain.reduce((s, p) => s + p.label, 0) / Math.max(1, safeTrain.length);
  const smoothK = 8;
  const cities: CityCategory[] = ["NYC", "LA", "Chicago"];
  const targetMap: Record<CityCategory, number> = {
    NYC: globalTargetMean,
    LA: globalTargetMean,
    Chicago: globalTargetMean,
  };
  if (hasCategories) {
    for (const c of cities) {
      const subset = safeTrain.filter((p) => p.category === c);
      const nc = subset.length;
      const meanC =
        nc > 0 ? subset.reduce((s, p) => s + p.label, 0) / nc : globalTargetMean;
      targetMap[c] = (nc * meanC + smoothK * globalTargetMean) / (nc + smoothK);
    }
  }

  // Feature names based on active encoding + imputation flags
  const featureNames: string[] = [x1Name, x2Name];
  if (hasMissing && config.imputation === "mean_flag") {
    featureNames.push("Missing?");
  }
  if (hasCategories) {
    if (config.encoding === "onehot") {
      featureNames.push("NYC", "LA", "CHI");
    } else if (config.encoding === "ordinal") {
      featureNames.push("City (Ord)");
    } else {
      featureNames.push("City (TE)");
    }
  }

  const transformPoint = (
    rawX1: number,
    rawX2: number,
    category?: CityCategory,
    missingX2?: boolean
  ): number[] => {
    const impX2 = missingX2 ? imputeFillValue : rawX2;
    const sx1 = scaleValue(rawX1, statsX1, config.scaling);
    const sx2 = scaleValue(impX2, statsX2, config.scaling);
    const feats = [sx1, sx2];
    if (hasMissing && config.imputation === "mean_flag") {
      feats.push(missingX2 ? 1 : 0);
    }
    if (hasCategories) {
      const cat = category ?? "NYC";
      if (config.encoding === "onehot") {
        feats.push(cat === "NYC" ? 1 : 0, cat === "LA" ? 1 : 0, cat === "Chicago" ? 1 : 0);
      } else if (config.encoding === "ordinal") {
        feats.push(cat === "NYC" ? 0 : cat === "LA" ? 1 : 2);
      } else {
        // Center target encoding roughly around 0 for smooth neural inputs
        feats.push((targetMap[cat] - 0.5) * 2);
      }
    }
    return feats;
  };

  // Compute plot coordinates normalized cleanly for 2D canvas display
  // Use robust/IQR-clipped display range when extreme outlier exists so points stay legible
  const nonOutlierX1 = rawPoints.filter((p) => !p.isOutlier).map((p) => p.rawX1);
  const nonOutlierX2 = rawPoints.filter((p) => !p.isOutlier).map((p) => p.rawX2);
  const plotStats1 = computeStats(nonOutlierX1.length ? nonOutlierX1 : trainX1, "p1");
  const plotStats2 = computeStats(nonOutlierX2.length ? nonOutlierX2 : trainX2Imputed, "p2");

  const trainIndices: number[] = [];
  const valIndices: number[] = [];

  const samples: ProcessedSample[] = rawPoints.map((p, idx) => {
    const impX2 = p.missingX2 ? imputeFillValue : p.rawX2;
    const features = transformPoint(p.rawX1, p.rawX2, p.category, p.missingX2);
    if (p.split === "train") trainIndices.push(idx);
    else valIndices.push(idx);

    const span1 = Math.max(1e-5, (plotStats1.max - plotStats1.min) * 0.55);
    const mid1 = (plotStats1.max + plotStats1.min) * 0.5;
    const span2 = Math.max(1e-5, (plotStats2.max - plotStats2.min) * 0.55);
    const mid2 = (plotStats2.max + plotStats2.min) * 0.5;

    return {
      id: p.id,
      rawX1: p.rawX1,
      rawX2: p.rawX2,
      imputedX2: impX2,
      wasMissingX2: Boolean(p.missingX2),
      category: p.category,
      features,
      plotX: Math.max(-1.25, Math.min(1.25, (p.rawX1 - mid1) / span1)),
      plotY: Math.max(-1.25, Math.min(1.25, (impX2 - mid2) / span2)),
      label: p.label,
      split: p.split,
      isOutlier: p.isOutlier,
    };
  });

  // Approximate feature scale condition ratio (after scaling) to visually demonstrate why scaling matters!
  const scaledTrain0 = trainIndices.map((i) => samples[i].features[0]);
  const scaledTrain1 = trainIndices.map((i) => samples[i].features[1]);
  const postS0 = computeStats(scaledTrain0, "s0").std;
  const postS1 = computeStats(scaledTrain1, "s1").std;
  const hi = Math.max(postS0, postS1, 1e-6);
  const lo = Math.max(Math.min(postS0, postS1), 1e-6);
  const conditionNumberApprox = Math.min(99999, (hi / lo) ** 2);

  return {
    samples,
    trainIndices,
    valIndices,
    featureNames,
    stats: [statsX1, statsX2],
    targetMap,
    missingTrainCount,
    conditionNumberApprox,
    hasCategories,
    hasMissing,
    transformPoint,
  };
}

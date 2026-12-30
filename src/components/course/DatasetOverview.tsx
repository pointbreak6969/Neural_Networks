"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { DatasetId, PreprocessedDataset } from "@/lib/nn/types";
import { DATASETS, DATASET_ORDER, DatasetInfo } from "@/lib/course/datasets";
import { createLab, labGrid, trainLab } from "@/lib/course/usePractice";
import { CourseMap, MapKey } from "./CourseMap";
import { Note, Secondary, percent } from "./ui";

const ROWS = 5;
const cells = (info: DatasetInfo, s: PreprocessedDataset["samples"][number]) =>
  info.id === "loan"
    ? [
        `$${Math.round(s.rawX1).toLocaleString("en-US")}`,
        s.wasMissingX2 ? "missing" : `${s.rawX2.toFixed(1)} years`,
        s.category ?? "",
      ]
    : info.id === "exam"
      ? [`${s.rawX1.toFixed(1)} h`, `${s.rawX2.toFixed(1)} h`]
      : [s.rawX1.toFixed(2).replace("-", "−"), s.rawX2.toFixed(2).replace("-", "−")];

/** Goes in, comes out, how many, and what is difficult: always in this order. */
const Facts: React.FC<{ info: DatasetInfo; dataset: PreprocessedDataset; outlier?: boolean }> = ({ info, dataset, outlier }) => {
  const facts: [string, string, React.ReactNode][] = [
    ["Goes in", "text-[#58c4dd]", info.goesIn],
    ["Comes out", "text-[#7fd19b]", info.comesOut],
    [
      "How many",
      "text-[#f4f4f5]",
      `${dataset.samples.length} examples${outlier ? ", with the extra one" : ""}. The network learns from ${dataset.trainIndices.length} of them. The other ${dataset.valIndices.length} stay hidden for the test.`,
    ],
    ["What is hard", "text-[#f0c674]", info.challenge],
  ];
  return (
    <dl className="space-y-3 text-[17px] leading-relaxed">
      {facts.map(([k, tone, v]) => (
        <div key={k} className="grid gap-x-4 sm:grid-cols-[8rem_1fr]">
          <dt className={`font-semibold ${tone}`}>{k}</dt>
          <dd className="text-[#c9ced8]">{v}</dd>
        </div>
      ))}
    </dl>
  );
};

const Examples: React.FC<{
  info: DatasetInfo;
  dataset: PreprocessedDataset;
  picked: number | null;
  onPick: (i: number) => void;
}> = ({ info, dataset, picked, onPick }) => {
  const rows = useMemo(() => {
    const n = dataset.samples.length;
    const first = Array.from({ length: ROWS }, (_, i) => i);
    // the row tapped on the map joins the list, and so does the extreme one
    const extra = [picked, dataset.samples[n - 1].isOutlier ? n - 1 : null].filter(
      (v): v is number => v !== null && !first.includes(v)
    );
    return [...first, ...new Set(extra)];
  }, [dataset, picked]);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[15px] tabular-nums sm:text-base">
        <thead className="text-sm">
          <tr>
            {info.columns.map((c, i) => (
              <th
                key={c}
                className={`whitespace-nowrap px-1.5 py-2 sm:px-3 font-medium ${
                  i === info.columns.length - 1 ? "text-[#7fd19b]" : "text-[#58c4dd]"
                }`}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((i) => {
            const s = dataset.samples[i];
            return (
              <tr
                key={i}
                onClick={() => onPick(i)}
                className={`cursor-pointer border-t border-[#2a303c] ${picked === i ? "bg-[#4a4128]" : "hover:bg-[#1f242e]"}`}
              >
                {cells(info, s).map((v, k) => (
                  <td key={k} className="whitespace-nowrap px-1.5 py-2.5 sm:px-3">
                    {k === 0 ? (
                      <button type="button" aria-pressed={picked === i}>
                        {v}
                      </button>
                    ) : (
                      v
                    )}
                  </td>
                ))}
                <td className={`px-1.5 py-2.5 font-semibold sm:px-3 ${s.label ? "text-[#7fd19b]" : "text-[#ee7d86]"}`}>
                  {s.label ? info.yes : info.no}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

/** The page before a video: what data are we about to use, and why this one? */
export const DatasetOverview: React.FC<{ id: DatasetId; why: string; outlier?: boolean; onDone: () => void }> = ({
  id,
  why,
  outlier,
  onDone,
}) => {
  const info = DATASETS[id];
  const dataset = useMemo(() => createLab(id, info.noise, {}, {}, 7, outlier).dataset, [id, info.noise, outlier]);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => onDone(), [onDone]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
      <div className="space-y-6">
        <p className="max-w-[62ch] text-lg text-[#c9ced8]">{info.story}</p>
        <Facts info={info} dataset={dataset} outlier={outlier} />
        <Note tone="before" title="Why we use it here">
          {why}
        </Note>
        <section>
          <h2 className="mb-1 text-xl font-semibold">A few rows</h2>
          <p className="mb-2 text-[#a3abb9]">Tap a row, or a dot on the map, to see that they are the same thing.</p>
          <Examples info={info} dataset={dataset} picked={picked} onPick={setPicked} />
        </section>
      </div>
      <div className="space-y-3">
        <CourseMap
          dataset={dataset}
          highlight={picked}
          onPick={setPicked}
          label={`${info.name}: every example as a dot`}
        />
        <MapKey yes={info.yes} no={info.no} />
      </div>
    </div>
  );
};

/** Six datasets, one question each: is a single straight line enough? */
export const DatasetTour: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [id, setId] = useState<DatasetId>("exam");
  const [answers, setAnswers] = useState<Partial<Record<DatasetId, boolean>>>({});
  const [picked, setPicked] = useState<number | null>(null);
  const info = DATASETS[id];
  const lab = useMemo(() => {
    const l = createLab(id, info.noise, { hiddenLayers: [], learningRate: 0.05, batchSize: 32 }, {}, 7);
    trainLab(l, 150);
    const m = l.engine.getSnapshot(l.dataset).metrics;
    return { dataset: l.dataset, grid: labGrid(l), right: m.valAcc };
  }, [id, info.noise]);
  const answer = answers[id];
  const answered = answer !== undefined;
  const left = DATASET_ORDER.filter((d) => answers[d] === undefined);
  const next = left.find((d) => DATASET_ORDER.indexOf(d) > DATASET_ORDER.indexOf(id)) ?? left[0];

  const open = (d: DatasetId) => {
    setId(d);
    setPicked(null);
  };
  const say = (v: boolean) => {
    setAnswers((a) => ({ ...a, [id]: v }));
    if (left.length === 1) onDone();
  };

  return (
    <div className="space-y-7">
      <div role="tablist" aria-label="Datasets" className="flex flex-wrap gap-2">
        {DATASET_ORDER.map((d) => (
          <button
            key={d}
            role="tab"
            type="button"
            aria-selected={d === id}
            onClick={() => open(d)}
            className={`min-h-11 rounded-xl px-4 text-base transition ${
              d === id ? "bg-[#f4f4f5] font-semibold text-[#15181f]" : "bg-[#1f242e] hover:bg-[#2a303c]"
            }`}
          >
            {DATASETS[d].name}
            {answers[d] !== undefined && <span className={d === id ? "text-[#1f6b41]" : "text-[#7fd19b]"}> ✓</span>}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <div className="space-y-6">
          <p className="max-w-[62ch] text-lg text-[#c9ced8]">{info.story}</p>
          <Facts info={info} dataset={lab.dataset} />
          {!answered ? (
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">Is one straight line enough to split the colours well?</h2>
              <div className="flex flex-wrap gap-3">
                <Secondary onClick={() => say(true)}>Yes, a line will do</Secondary>
                <Secondary onClick={() => say(false)}>No, it needs more</Secondary>
              </div>
            </section>
          ) : (
            <div className="space-y-4">
              <Note tone="after" title={answer === info.line.works ? "You were right" : "Not this time"}>
                {info.line.works ? "A line is enough here." : "A line is not enough here."} The best line we could train got{" "}
                {percent(lab.right)} of the hidden dots right. {info.line.why}
              </Note>
              {next && next !== id && <Secondary onClick={() => open(next)}>Next dataset: {DATASETS[next].name}</Secondary>}
            </div>
          )}
          <section>
            <h2 className="mb-1 text-xl font-semibold">A few rows</h2>
            <Examples info={info} dataset={lab.dataset} picked={picked} onPick={setPicked} />
          </section>
        </div>
        <div className="space-y-3">
          <CourseMap
            dataset={lab.dataset}
            grid={answered ? lab.grid : undefined}
            highlight={picked}
            onPick={setPicked}
            label={`${info.name}: every example as a dot${answered ? ", split by one straight line" : ""}`}
          />
          <MapKey yes={info.yes} no={info.no} />
          {id === "loan" && answered && (
            <p className="text-[15px] text-[#a3abb9]">The colours show the answers for people from LA.</p>
          )}
        </div>
      </div>
    </div>
  );
};

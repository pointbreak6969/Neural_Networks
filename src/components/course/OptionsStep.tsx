"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { Comparison } from "@/lib/course/lessons";
import { DATASETS } from "@/lib/course/datasets";
import { createLab, Lab, labGrid, trainLab } from "@/lib/course/usePractice";
import { CourseMap, MapKey } from "./CourseMap";
import { LossChart } from "./LossChart";
import { CurveView, LayersView, ReceivesView, WeightsView } from "./OptionViews";
import { Note, Primary, percent } from "./ui";

const TICK = 60;

/** Three or more options for one setting. Try each, and collect the results next to each other. */
export const OptionsStep: React.FC<{ comparison: Comparison; onDone: () => void }> = ({ comparison: c, onDone }) => {
  const labs = useRef<{ lab: Lab; start: number[] }[] | null>(null);
  if (!labs.current)
    labs.current = c.trials.map((t) => {
      const lab = createLab(c.datasetId, c.noise, t.network, t.preprocess ?? {}, c.seed, c.outlier);
      return { lab, start: lab.engine.layers[0].W.flat().slice(0, 12) };
    });
  const [, redraw] = useState(0);
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(false);

  const info = DATASETS[c.datasetId];
  const trial = c.trials[at];
  const { lab, start } = labs.current[at];
  const isDone = (i: number) => labs.current![i].lab.engine.epoch >= c.rounds;
  const finished = isDone(at);
  const allDone = c.trials.every((_, i) => isDone(i));
  const next = c.trials.findIndex((_, i) => !isDone(i));
  const step = Math.max(1, Math.round(c.rounds / 60));

  useEffect(() => {
    if (!running) return;
    const current = labs.current![at].lab;
    const id = window.setInterval(() => {
      trainLab(current, Math.min(step, c.rounds - current.engine.epoch));
      if (current.engine.epoch >= c.rounds) {
        setRunning(false);
        if (labs.current!.every((l) => l.lab.engine.epoch >= c.rounds)) onDone();
      }
      redraw((v) => v + 1);
    }, TICK);
    return () => window.clearInterval(id);
  }, [running, at, step, c.rounds, onDone]);

  const result = (l: Lab) => {
    const m = l.engine.getSnapshot(l.dataset).metrics;
    if (c.measure === "loss") return m.valLoss.toFixed(2);
    if (c.measure === "accuracy") return percent(m.valAcc);
    const k = l.history.findIndex((h) => h.right >= 0.95);
    return k < 0 ? "never" : `round ${k}`;
  };
  const measureName =
    c.measure === "speed"
      ? "First round with 95% of the training dots right"
      : c.measure === "accuracy"
        ? `Hidden ${c.datasetId === "loan" ? "applicants" : "dots"} right`
        : "Loss on hidden dots";
  const max = Math.max(1, ...labs.current.flatMap((l) => l.lab.history.map((h) => Math.max(h.train, h.hidden))));
  const m = lab.engine.getSnapshot(lab.dataset).metrics;

  return (
    <div className="space-y-7">
      <p className="max-w-[80ch] text-lg text-[#c9ced8]">{c.same}</p>
      {allDone && c.verdict && (
        <Note tone="after" title="What you can take from this">
          <span className="text-base">{c.verdict}</span>
        </Note>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <div>
          <p className="mb-2 text-[15px] text-[#a3abb9]">{measureName}</p>
          <ul className="divide-y divide-[#2a303c] border-y border-[#2a303c]">
            {c.trials.map((t, i) => (
              <li key={t.label}>
                <button
                  type="button"
                  aria-pressed={i === at}
                  disabled={running}
                  onClick={() => setAt(i)}
                  className={`flex min-h-14 w-full items-center justify-between gap-3 px-3 text-left transition disabled:cursor-not-allowed ${
                    i === at ? "bg-[#4a4128] font-semibold" : "hover:bg-[#1f242e]"
                  }`}
                >
                  <span>{t.label}</span>
                  <span className={`shrink-0 tabular-nums ${isDone(i) ? "font-semibold text-[#f4f4f5]" : "text-[15px] font-normal text-[#a3abb9]"}`}>
                    {isDone(i) ? result(labs.current![i].lab) : i === at && running ? "training" : "not trained"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <section aria-label={trial.label} className="space-y-5">
          <div>
            <h2 className="text-2xl font-semibold">{trial.label}</h2>
            {trial.about && <p className="mt-1 max-w-[68ch] text-lg text-[#c9ced8]">{trial.about}</p>}
          </div>
          {finished ? (
            <Note tone="after" title="What happened">{trial.explain}</Note>
          ) : (
            <Note tone="before" title="What to expect">{trial.expect}</Note>
          )}
          {!finished ? (
            <Primary disabled={running} onClick={() => setRunning(true)}>
              <Play className="h-5 w-5" aria-hidden="true" />
              {running ? `Round ${lab.engine.epoch} of ${c.rounds}` : `Train ${c.rounds} rounds`}
            </Primary>
          ) : (
            next >= 0 && <Primary onClick={() => setAt(next)}>Now try: {c.trials[next].label}</Primary>
          )}
          <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-2">
            <div className="space-y-3">
              <CourseMap
                dataset={lab.dataset}
                grid={lab.engine.epoch > 0 ? labGrid(lab) : undefined}
                label={`${trial.label}: the network's answers after ${lab.engine.epoch} rounds`}
              />
              <MapKey yes={info.yes} no={info.no} />
            </div>
            <div className="space-y-6">
              {c.show === "curve" && trial.network.activation && <CurveView type={trial.network.activation} />}
              {c.show === "layers" && <LayersView lab={lab} />}
              {c.show === "weights" && <WeightsView weights={start} />}
              {lab.engine.epoch > 0 && (
                <>
                  <LossChart history={lab.history} rounds={c.rounds} max={max} />
                  <p className="tabular-nums">
                    Hidden {c.datasetId === "loan" ? "applicants" : "dots"} right:{" "}
                    <strong className="text-xl font-semibold">{percent(m.valAcc)}</strong>
                  </p>
                </>
              )}
            </div>
          </div>
          {c.show === "receives" && <ReceivesView lab={lab} />}
        </section>
      </div>
    </div>
  );
};

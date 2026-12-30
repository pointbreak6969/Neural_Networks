"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { Comparison } from "@/lib/course/lessons";
import { DATASETS } from "@/lib/course/datasets";
import { createLab, Lab, labGrid, trainLab } from "@/lib/course/usePractice";
import { CourseMap, MapKey } from "./CourseMap";
import { LossChart } from "./LossChart";
import { Note, Primary, percent } from "./ui";

/** Two trainings side by side where exactly one thing differs. */
export const CompareStep: React.FC<{ comparison: Comparison; onDone: () => void }> = ({
  comparison: c,
  onDone,
}) => {
  const labs = useRef<Lab[] | null>(null);
  if (!labs.current)
    labs.current = c.trials.map((t) => createLab(c.datasetId, c.noise, t.network, t.preprocess ?? {}, c.seed, c.outlier));
  const [, redraw] = useState(0);
  const [running, setRunning] = useState<number | null>(null);
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (running === null) return;
    const lab = labs.current![running];
    const id = window.setInterval(() => {
      trainLab(lab, Math.min(2, c.rounds - lab.engine.epoch));
      if (lab.engine.epoch >= c.rounds) {
        setRunning(null);
        setDone(running + 1);
        if (running === 1) onDone();
      }
      redraw((v) => v + 1);
    }, 90);
    return () => window.clearInterval(id);
  }, [running, c.rounds, onDone]);

  const info = DATASETS[c.datasetId];
  const max = Math.max(1, ...labs.current.flatMap((l) => l.history.map((h) => Math.max(h.train, h.hidden))));

  return (
    <div className="space-y-6">
      <p className="max-w-[80ch] text-lg text-[#c9ced8]">{c.same}</p>
      <MapKey yes={info.yes} no={info.no} />
      <div className="grid gap-8 md:grid-cols-2">
        {c.trials.map((t, i) => {
          const lab = labs.current![i];
          const m = lab.engine.getSnapshot(lab.dataset).metrics;
          const locked = i > done;
          const finished = done > i;
          return (
            <section key={t.label} aria-label={t.label} className={`space-y-4 transition-opacity ${locked ? "opacity-40" : ""}`}>
              <h3 className="text-xl font-semibold">{t.label}</h3>
              {finished ? (
                <Note tone="after" title="What happened">{t.explain}</Note>
              ) : (
                <Note tone="before" title="What to expect">{t.expect}</Note>
              )}
              {!finished && (
                <Primary disabled={locked || running !== null} onClick={() => setRunning(i)}>
                  <Play className="h-5 w-5" aria-hidden="true" />
                  {running === i ? `Round ${lab.engine.epoch} of ${c.rounds}` : `Train ${c.rounds} rounds`}
                </Primary>
              )}
              <div className="max-w-[420px]">
                <CourseMap
                  dataset={lab.dataset}
                  grid={lab.engine.epoch > 0 ? labGrid(lab) : undefined}
                  label={`${t.label}: the network's answers after ${lab.engine.epoch} rounds`}
                />
              </div>
              {lab.engine.epoch > 0 && (
                <>
                  <p className="text-lg tabular-nums">
                    {c.measure === "accuracy" ? (
                      <>Hidden dots right: <strong className="text-2xl font-semibold">{percent(m.valAcc)}</strong></>
                    ) : (
                      <>Loss on hidden dots: <strong className="text-2xl font-semibold">{m.valLoss.toFixed(2)}</strong></>
                    )}
                  </p>
                  <LossChart history={lab.history} rounds={c.rounds} max={max} />
                </>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};

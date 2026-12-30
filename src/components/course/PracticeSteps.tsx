"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Pause, Play, RotateCcw } from "lucide-react";
import type { Practice } from "@/lib/course/usePractice";
import { PRACTICE_NETWORK } from "@/lib/course/usePractice";
import { CourseMap, MapKey } from "./CourseMap";
import { LossChart } from "./LossChart";
import { NetworkDiagram, Stage } from "./NetworkDiagram";
import { Note, Panel, Primary, Secondary, percent } from "./ui";

const Network3D = dynamic(
  () => import("../NeuralNetwork3D").then((m) => m.NeuralNetwork3D),
  { ssr: false, loading: () => <p className="p-6 text-[#a3abb9]">Loading the 3D view</p> }
);

interface StepProps {
  practice: Practice;
  onDone: () => void;
}
const ROUNDS = 200;
const NAMES = ["Maya", "Noah", "Aisha", "Leo", "Priya", "Tom", "Sofia", "Omar"];

/* ---------------------------------------------------------------- lesson 5 */

export const DataStep: React.FC<StepProps> = ({ practice, onDone }) => {
  const { dataset } = practice;
  const [picked, setPicked] = useState(0);
  const [part, setPart] = useState<0 | 1 | 2>(0);
  const s = dataset.samples[picked];
  const name = NAMES[picked] ?? `Student ${picked + 1}`;
  const tabs = ["What goes in", "What stays hidden", "What we expect"];
  const go = (i: 0 | 1 | 2) => {
    setPart(i);
    if (i === 2) onDone();
  };
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
      <div className="space-y-5">
        <div role="tablist" aria-label="About the data" className="flex flex-wrap gap-2">
          {tabs.map((t, i) => (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={part === i}
              onClick={() => go(i as 0 | 1 | 2)}
              className={`min-h-11 rounded-xl px-4 text-base transition ${
                part === i ? "bg-[#f4f4f5] font-semibold text-[#15181f]" : "bg-[#1f242e] hover:bg-[#2a303c]"
              }`}
            >
              {i + 1}. {t}
            </button>
          ))}
        </div>

        {part === 0 && (
          <>
            <p className="text-lg text-[#c9ced8]">
              Two numbers go in: hours studied and hours slept. Tap a row to find that student on the map.
            </p>
            <table className="w-full text-left text-base tabular-nums">
              <thead className="text-sm">
                <tr>
                  <th className="px-3 py-2 font-medium text-[#a3abb9]">Student</th>
                  <th className="px-3 py-2 font-medium text-[#58c4dd]">Studied (in)</th>
                  <th className="px-3 py-2 font-medium text-[#58c4dd]">Slept (in)</th>
                  <th className="px-3 py-2 font-medium text-[#7fd19b]">Result (answer)</th>
                </tr>
              </thead>
              <tbody>
                {NAMES.map((n, i) => {
                  const q = dataset.samples[i];
                  return (
                    <tr
                      key={n}
                      onClick={() => setPicked(i)}
                      className={`cursor-pointer border-t border-[#2a303c] ${
                        picked === i ? "bg-[#4a4128]" : "hover:bg-[#1f242e]"
                      }`}
                    >
                      <td className="px-3 py-2.5">
                        <button type="button" aria-pressed={picked === i} className="font-medium">
                          {n}
                        </button>
                      </td>
                      <td className="px-3 py-2.5">{q.rawX1.toFixed(1)} h</td>
                      <td className="px-3 py-2.5">{q.rawX2.toFixed(1)} h</td>
                      <td className={`px-3 py-2.5 font-semibold ${q.label ? "text-[#7fd19b]" : "text-[#ee7d86]"}`}>
                        {q.label ? "passed" : "failed"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="text-[#a3abb9]">8 of {dataset.samples.length} students. All of them are made up.</p>
          </>
        )}
        {part === 1 && (
          <div className="space-y-4 text-lg text-[#c9ced8]">
            <p>
              The network learns from {dataset.trainIndices.length} students, the filled dots. The other{" "}
              {dataset.valIndices.length}, the hollow dots, are kept away from it.
            </p>
            <p>
              After training we ask about those {dataset.valIndices.length}. If it gets them right too, it learned the
              pattern instead of memorising the answers.
            </p>
          </div>
        )}
        {part === 2 && (
          <div className="space-y-4 text-lg text-[#c9ced8]">
            <p>
              For any student, one number should come out: the chance of passing. Above 50% counts as a pass.
            </p>
            <p>
              If we ask about every spot on the map and colour the answers, we hope to see this picture: green where
              students pass, red where they fail. Nobody will tell the network where the border is.
            </p>
            <Note tone="before" title="The network you will train">
              2 inputs (studied, slept), 3 hidden neurons, 1 output (chance of passing). It is the same one you saw in the videos.
            </Note>
          </div>
        )}
        {part < 2 && (
          <Primary onClick={() => go((part + 1) as 1 | 2)}>Next: {tabs[part + 1].toLowerCase()}</Primary>
        )}
      </div>
      <div className="space-y-3">
        <CourseMap
          dataset={dataset}
          target={part === 2}
          highlight={part === 0 ? picked : null}
          onPick={part === 0 ? setPicked : undefined}
          hideHidden={false}
          label="Map of all students: hours studied to the right, hours slept upwards"
        />
        <MapKey />
        {part === 0 && (
          <p className="text-base" role="status">
            <strong className="font-semibold text-[#f0c674]">{name}</strong> studied {s.rawX1.toFixed(1)} h, slept{" "}
            {s.rawX2.toFixed(1)} h and {s.label ? "passed" : "failed"}.
          </p>
        )}
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- lesson 6 */

const LINE_KEY =
  "Blue lines have positive weights, red lines negative ones. Thicker means stronger. Inside the network the hours are first shifted so that an average student sits at 0. That makes learning easier.";

const BUTTONS: { stage: Stage; name: string; before: string; maths: string }[] = [
  {
    stage: "guess",
    name: "Make a guess",
    before:
      "Maya's two numbers will travel left to right. Each neuron multiplies, adds and squeezes, and one percentage comes out. The weights are random, so expect a poor guess.",
    maths: "Each neuron: squeeze(input 1 × weight 1 + input 2 × weight 2 + bias)",
  },
  {
    stage: "measure",
    name: "Measure the mistake",
    before:
      "We will compare the guess with what really happened. Maya passed, so a perfect guess is 100%. The loss is one number for how wrong the guess was. Zero would be perfect.",
    maths: "Loss = −ln(chance given to the true result)",
  },
  {
    stage: "blame",
    name: "Trace the blame",
    before:
      "The mistake will travel backwards, right to left. Thicker red lines carry more of the blame. The guess will not change yet.",
    maths: "For each weight: how much would the loss change if this weight moved a little? That number is its gradient.",
  },
  {
    stage: "adjust",
    name: "Adjust the weights",
    before:
      "Every weight will take one small step that makes the loss smaller. Watch the numbers on the lines change, then look at the new guess.",
    maths: "New weight = old weight − a small step in the direction of its gradient (here the Adam method sizes the step)",
  },
];

export const ByHandStep: React.FC<StepProps> = ({ practice, onDone }) => {
  const [done, setDone] = useState(0); // buttons pressed in this round, 0 to 4
  const [playId, setPlayId] = useState(0);
  const [rounds, setRounds] = useState<{ guess: number; loss: number }[]>([]);
  const [view3d, setView3d] = useState(false);
  const { snapshot } = practice;
  const before = useRef({ guess: snapshot.samplePred, loss: snapshot.sampleLoss });

  // This lesson always starts from the untrained network
  const resetRef = useRef(practice.reset);
  useEffect(() => resetRef.current(), []);

  const press = (i: number) => {
    if (i !== done) return;
    if (i === 0) before.current = { guess: snapshot.samplePred, loss: snapshot.sampleLoss };
    if (i === 3) {
      practice.train(1);
      setRounds((r) => [...r, before.current]);
      onDone();
    }
    setDone(i + 1);
    setPlayId((p) => p + 1);
  };
  const again = () => {
    setDone(0);
    setPlayId((p) => p + 1);
  };

  const stage: Stage = done === 0 ? "idle" : BUTTONS[done - 1].stage;
  const old = before.current;
  const after = [
    `The network says ${percent(old.guess)}. ${old.guess < 0.5 ? "It thinks Maya will fail, and that is wrong." : "Now it leans towards a pass, which is right."}`,
    `The loss is ${old.loss.toFixed(2)}. The network does this for all ${practice.dataset.trainIndices.length} training students at once. We show you Maya's part.`,
    "Every weight now knows which way to move, and by how much. The guess is still the same.",
    `The guess for Maya went from ${percent(old.guess)} to ${percent(snapshot.samplePred)}, and the loss from ${old.loss.toFixed(2)} to ${snapshot.sampleLoss.toFixed(2)}. A small step, in the right direction.`,
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      {/* On a phone the network stays in view while the buttons are pressed */}
      <div className="max-lg:sticky max-lg:top-16 max-lg:z-10 max-lg:-mx-5 max-lg:bg-[#15181f] max-lg:px-5 max-lg:pb-2">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-lg font-medium">Round {rounds.length + (done === 4 ? 0 : 1)}</p>
          <button
            type="button"
            aria-pressed={view3d}
            onClick={() => setView3d((v) => !v)}
            className="min-h-11 rounded-lg px-3 text-[15px] text-[#58c4dd] hover:bg-[#1f242e]"
          >
            {view3d ? "Back to the simple view" : "See it in 3D"}
          </button>
        </div>
        {view3d ? (
          <div className="h-[290px] overflow-hidden rounded-2xl lg:h-[480px]">
            <Network3D
              plain
              snapshot={snapshot}
              config={PRACTICE_NETWORK}
              selected={null}
              onSelect={() => {}}
              stepPhase={stage === "guess" ? "forward" : stage === "blame" ? "backward" : "idle"}
              pulseTrigger={{ id: playId, direction: stage === "blame" ? "backward" : "forward" }}
              cameraPreset={{ id: 0, view: "overview" }}
              onCycleCamera={() => {}}
              showLabels={done > 0}
              onToggleLabels={() => {}}
              onToggleEvalMode={() => {}}
            />
          </div>
        ) : (
          <NetworkDiagram
            snapshot={snapshot}
            stage={stage}
            playId={playId}
            guess={done === 0 ? null : done === 4 ? snapshot.samplePred : old.guess}
            loss={done < 2 ? null : done === 4 ? snapshot.sampleLoss : old.loss}
          />
        )}
        <p className="mt-3 max-w-[65ch] text-[15px] text-[#a3abb9] max-lg:hidden">{LINE_KEY}</p>
      </div>

      <div className="space-y-3">
        {BUTTONS.map((b, i) => {
          const active = i === done;
          const past = i < done;
          return (
            <div key={b.name} className={`rounded-2xl p-3 ${active ? "bg-[#1f242e]" : ""}`}>
              <button
                type="button"
                onClick={() => press(i)}
                disabled={!active}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-base font-semibold transition ${
                  active
                    ? "bg-[#f0c674] text-[#15181f] hover:bg-[#f7d797] active:translate-y-px"
                    : past
                      ? "bg-[#1f242e] text-[#f4f4f5]"
                      : "bg-[#1a1e27] text-[#a3abb9]"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ${
                    active ? "bg-[#15181f] text-[#f0c674]" : past ? "bg-[#7fd19b] text-[#15181f]" : "bg-[#2a303c]"
                  }`}
                >
                  {past ? <Check className="h-4 w-4" aria-label="done" /> : i + 1}
                </span>
                {b.name}
              </button>
              {active && (
                <div className="mt-3 space-y-2">
                  <Note tone="before" title="What will happen">{b.before}</Note>
                  <details className="px-1 text-[15px] text-[#c9ced8]">
                    <summary className="cursor-pointer py-1 text-[#a3abb9] hover:text-[#f4f4f5]">Show the maths</summary>
                    {b.maths}
                  </details>
                </div>
              )}
              {i === done - 1 && (
                <div className="mt-3">
                  <Note tone="after" title="What just happened">{after[i]}</Note>
                </div>
              )}
            </div>
          );
        })}
        {done === 4 && (
          <div className="space-y-3 pt-1">
            {rounds.length > 1 && (
              <p className="text-[15px] text-[#c9ced8] tabular-nums">
                Maya so far: {[...rounds.map((r) => percent(r.guess)), percent(snapshot.samplePred)].join(" → ")}
              </p>
            )}
            <Secondary onClick={again} className="w-full">
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Do another round
            </Secondary>
          </div>
        )}
        <p className="pt-2 text-[15px] text-[#a3abb9] lg:hidden">{LINE_KEY}</p>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- lesson 7 */

export const TrainStep: React.FC<StepProps> = ({ practice, onDone }) => {
  const [running, setRunning] = useState(false);
  const { round, train, hiddenRight, hiddenTotal, history, dataset, grid } = practice;
  const finished = round >= ROUNDS;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => train(Math.min(2, ROUNDS - round)), 110);
    return () => window.clearInterval(id);
  }, [running, train, round]);
  useEffect(() => {
    if (finished) {
      setRunning(false);
      onDone();
    }
  }, [finished, onDone]);

  const story =
    round < 12
      ? "The weights are still close to random, so the map is a blur."
      : round < 50
        ? "A border is appearing. It is still almost a straight line, so some corners are wrong."
        : round < 110
          ? "The border starts to bend. The hidden neurons are taking on different jobs."
          : "The border is settling into a corner: enough study and enough sleep.";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,500px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <CourseMap
          dataset={dataset}
          grid={grid}
          label={`The network's answer for every spot after ${round} rounds`}
        />
        <MapKey />
      </div>
      <div className="space-y-5">
        {!finished && round < 12 && !running ? (
          <Note tone="before" title="What to expect">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>The button repeats your four steps, {ROUNDS} times.</li>
              <li>The map should turn green at the top right, and red everywhere else.</li>
              <li>The loss should fall quickly at first, then more slowly.</li>
              <li>The network never sees the hollow dots. They show whether it really learned.</li>
            </ul>
          </Note>
        ) : finished ? (
          <Note tone="after" title="It worked">
            The network gets {hiddenRight} of {hiddenTotal} hidden students right. It never saw them, so it found the
            pattern itself: you need enough study and enough sleep.
          </Note>
        ) : (
          <Note tone="before" title={running ? "What is happening" : "Paused"}>{story}</Note>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {!finished && (
            <Primary onClick={() => setRunning((r) => !r)}>
              {running ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
              {running ? "Pause" : round > 4 ? "Keep training" : "Train"}
            </Primary>
          )}
          <Secondary
            onClick={() => {
              setRunning(false);
              practice.reset();
            }}
            disabled={round === 0}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start over
          </Secondary>
        </div>

        <dl className="grid grid-cols-2 gap-4 tabular-nums">
          <div>
            <dt className="text-[15px] text-[#a3abb9]">Round</dt>
            <dd className="text-3xl font-semibold">
              {Math.min(round, ROUNDS)} <span className="text-lg font-normal text-[#a3abb9]">of {ROUNDS}</span>
            </dd>
          </div>
          <div>
            <dt className="text-[15px] text-[#a3abb9]">Hidden students right</dt>
            <dd className="text-3xl font-semibold">
              {hiddenRight} <span className="text-lg font-normal text-[#a3abb9]">of {hiddenTotal}</span>
            </dd>
          </div>
        </dl>
        <LossChart history={history} rounds={Math.max(ROUNDS, round)} />
        {finished && (
          <div className="grid grid-cols-[180px_1fr] items-center gap-5">
            <CourseMap dataset={dataset} target label="The result we hoped for" />
            <p className="text-[#c9ced8]">
              This is the picture we hoped for in lesson 5. Compare it with your network&apos;s map. The corner is a little
              rounder, because three neurons can only bend so sharply.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- lesson 8 */

const CHALLENGES = [
  { study: 9, sleep: 3.5, who: "Studied 9 hours, slept only 3.5" },
  { study: 1.5, sleep: 9, who: "Studied 1.5 hours, slept 9" },
  { study: 6.5, sleep: 8, who: "Studied 6.5 hours, slept 8" },
];

export const TestStep: React.FC<StepProps> = ({ practice, onDone }) => {
  const [k, setK] = useState(0);
  const [mine, setMine] = useState<boolean | null>(null);
  const [agree, setAgree] = useState(0);
  const [study, setStudy] = useState(5);
  const [sleep, setSleep] = useState(6);
  const free = k >= CHALLENGES.length;
  const x1 = free ? study : CHALLENGES[k].study;
  const x2 = free ? sleep : CHALLENGES[k].sleep;
  const p = practice.predict(x1, x2);
  const marker = React.useMemo(() => ({ x1, x2 }), [x1, x2]);

  if (practice.round < 50) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Note tone="before" title="Your network is not trained yet">
          Testing it now would only show random guesses. Train it first, then come back to this screen.
        </Note>
        <Primary onClick={() => practice.train(ROUNDS - practice.round)}>Train it now</Primary>
      </div>
    );
  }

  const answer = (pass: boolean) => {
    setMine(pass);
    if (pass === p >= 0.5) setAgree((a) => a + 1);
  };
  const next = () => {
    setMine(null);
    setK(k + 1);
    if (k + 1 === CHALLENGES.length) onDone();
  };
  const reveal = free || mine !== null;
  const verdict = (
    <div
      role="status"
      className={`flex items-center justify-between rounded-xl px-5 py-4 transition-colors ${p >= 0.5 ? "bg-[#245c3d]" : "bg-[#5a2a30]"}`}
    >
      <span className="text-lg">The network says {p >= 0.5 ? "pass" : "fail"}</span>
      <span className="text-4xl font-bold tabular-nums">{percent(p)}</span>
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,500px)_minmax(0,1fr)]">
      <CourseMap
        dataset={practice.dataset}
        grid={reveal ? practice.grid : undefined}
        marker={marker}
        label="Your student on the map, in gold"
      />
      <div className="space-y-5">
        {!free ? (
          <>
            <p className="text-[#a3abb9]">New student {k + 1} of {CHALLENGES.length}, the gold dot on the map</p>
            <p className="text-2xl font-semibold">{CHALLENGES[k].who}</p>
            {mine === null ? (
              <>
                <p className="text-lg text-[#c9ced8]">What do you think? Answer before the network does.</p>
                <div className="flex gap-3">
                  <Secondary onClick={() => answer(true)}>Will pass</Secondary>
                  <Secondary onClick={() => answer(false)}>Will fail</Secondary>
                </div>
              </>
            ) : (
              <>
                {verdict}
                <Note tone="after" title={mine === p >= 0.5 ? "You agree with the network" : "You and the network disagree"}>
                  {
                    [
                      "Lots of study could not make up for almost no sleep. In this class, passing needs both.",
                      "Well rested but unprepared. The network learned that sleep alone is not enough either.",
                      "Enough of both, so this student lands well inside the green area.",
                    ][k]
                  }
                </Note>
                <Primary onClick={next}>{k + 1 < CHALLENGES.length ? "Next student" : "Make my own student"}</Primary>
              </>
            )}
          </>
        ) : (
          <>
            <p className="text-lg text-[#c9ced8]">
              You and the network agreed on {agree} of {CHALLENGES.length}. Now make your own student. Move them towards
              the border and watch the percentage slide towards 50%.
            </p>
            {(
              [
                ["Hours studied", study, setStudy, 0, 10],
                ["Hours slept", sleep, setSleep, 3, 10],
              ] as const
            ).map(([label, v, set, lo, hi]) => (
              <div key={label}>
                <label htmlFor={label} className="mb-1 flex justify-between">
                  {label}
                  <strong className="font-semibold tabular-nums text-[#58c4dd]">{v.toFixed(1)} h</strong>
                </label>
                <input
                  id={label}
                  type="range"
                  min={lo}
                  max={hi}
                  step={0.1}
                  value={v}
                  onChange={(e) => set(parseFloat(e.target.value))}
                  className="course-slider"
                />
              </div>
            ))}
            {verdict}
            <Panel className="text-[15px] leading-relaxed text-[#c9ced8]">
              Keep in mind: the network only knows this made-up class. It learned a pattern in the examples it was given.
              It does not understand exams, and it would be wrong anywhere the pattern is different.
            </Panel>
          </>
        )}
      </div>
    </div>
  );
};

"use client";

import React, { useState } from "react";
import { Check, X } from "lucide-react";
import type { Quiz } from "@/lib/course/lessons";
import { Note, Panel, Secondary, percent, signed } from "./ui";

interface DoneProps {
  onDone: () => void;
}

export const QuizCheck: React.FC<DoneProps & { quiz: Quiz }> = ({ quiz, onDone }) => {
  const [picked, setPicked] = useState<number | null>(null);
  const answer = picked === null ? null : quiz.options[picked];
  return (
    <div className="space-y-4">
      <p className="text-xl font-medium">{quiz.question}</p>
      {quiz.options.map((o, i) => {
        const chosen = picked === i;
        return (
          <button
            key={o.text}
            type="button"
            aria-pressed={chosen}
            onClick={() => {
              setPicked(i);
              if (o.correct) onDone();
            }}
            className={`flex w-full items-center justify-between gap-3 rounded-xl border-2 px-5 py-4 text-left text-base transition ${
              chosen
                ? o.correct
                  ? "border-[#7fd19b] bg-[#1b3326]"
                  : "border-[#ee7d86] bg-[#3a2328]"
                : "border-[#3a4150] bg-[#1f242e] hover:border-[#8a93a5]"
            }`}
          >
            {o.text}
            {chosen &&
              (o.correct ? (
                <Check className="h-5 w-5 shrink-0 text-[#7fd19b]" aria-hidden="true" />
              ) : (
                <X className="h-5 w-5 shrink-0 text-[#ee7d86]" aria-hidden="true" />
              ))}
          </button>
        );
      })}
      {answer && (
        <Note tone={answer.correct ? "after" : "before"} title={answer.correct ? "That's right" : "Not quite, try another"}>
          {answer.why}
        </Note>
      )}
    </div>
  );
};

const STEPS = [
  { name: "Guess", why: "numbers travel forward and an answer comes out" },
  { name: "Measure the mistake", why: "compare the answer with the truth: that is the loss" },
  { name: "Trace the blame", why: "go backwards and find each weight's share of the mistake" },
  { name: "Adjust the weights", why: "move every weight one small step" },
];
const SHUFFLED = [2, 0, 3, 1];

export const OrderCheck: React.FC<DoneProps> = ({ onDone }) => {
  const [placed, setPlaced] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const press = (i: number) => {
    if (i === placed) {
      setPlaced(placed + 1);
      setWrong(null);
      if (placed + 1 === STEPS.length) onDone();
    } else {
      setWrong(
        [
          "The network needs to do something before anything can be measured. What comes first?",
          "There is a guess now. How do we know whether it was good?",
          "We know the size of the mistake. Before changing weights, what must we find out?",
          "Every weight knows its share of the blame. What is left to do?",
        ][placed]
      );
    }
  };
  return (
    <div className="space-y-5">
      <p className="text-xl font-medium">Tap the steps in the order the network does them.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {SHUFFLED.map((i) => (
          <button
            key={i}
            type="button"
            disabled={i < placed}
            onClick={() => press(i)}
            className="min-h-14 rounded-xl border-2 border-[#3a4150] bg-[#1f242e] px-5 text-left text-base transition hover:border-[#8a93a5] disabled:border-transparent disabled:opacity-35"
          >
            {STEPS[i].name}
          </button>
        ))}
      </div>
      <ol className="space-y-2">
        {STEPS.map((s, i) => (
          <li key={s.name} className="flex min-h-12 items-center gap-4 rounded-xl bg-[#1a1e27] px-4 py-2">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold ${
                i < placed ? "bg-[#f0c674] text-[#15181f]" : "bg-[#2a303c] text-[#a3abb9]"
              }`}
            >
              {i + 1}
            </span>
            {i < placed && (
              <span>
                <strong className="font-semibold">{s.name}</strong>
                <span className="text-[#c9ced8]">: {s.why}</span>
              </span>
            )}
          </li>
        ))}
      </ol>
      {wrong && <Note tone="before" title="Not yet">{wrong}</Note>}
      {placed === STEPS.length && (
        <Note tone="after" title="That is one round of learning">
          In lesson 6 you will press these same four steps as buttons, on a real network.
        </Note>
      )}
    </div>
  );
};

export const NeuronPlayground: React.FC<DoneProps> = ({ onDone }) => {
  const [study, setStudy] = useState(0.6);
  const [sleep, setSleep] = useState(0.3);
  const [bias, setBias] = useState(-4);
  const [done, setDone] = useState<[boolean, boolean]>([false, false]);
  const total = 6 * study + 7 * sleep + bias;
  const out = 1 / (1 + Math.exp(-total));

  const change = (a: number, b: number, c: number) => {
    setStudy(a);
    setSleep(b);
    setBias(c);
    const o = 1 / (1 + Math.exp(-(6 * a + 7 * b + c)));
    const next: [boolean, boolean] = [done[0] || o < 0.5, done[1] || (done[0] && b > a && o >= 0.5)];
    if (next[0] !== done[0] || next[1] !== done[1]) {
      setDone(next);
      if (next[0] && next[1]) onDone();
    }
  };

  const slider = (
    id: string,
    label: string,
    value: number,
    min: number,
    max: number,
    step: number,
    set: (v: number) => void
  ) => (
    <div>
      <label htmlFor={id} className="mb-1 flex justify-between text-base">
        <span>{label}</span>
        <strong className="font-semibold tabular-nums text-[#58c4dd]">{signed(value, 1)}</strong>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(parseFloat(e.target.value))}
        className="course-slider"
      />
    </div>
  );
  const row = (name: string, sum: string, value: number) => (
    <div className="grid grid-cols-[5rem_1fr_auto] items-baseline gap-3 tabular-nums">
      <span className="text-[#a3abb9]">{name}</span>
      <span className="text-[#c9ced8]">{sum}</span>
      <span className="text-xl font-semibold">{signed(value, 1)}</span>
    </div>
  );
  const task = (i: 0 | 1, text: string) => (
    <li className={`flex items-start gap-3 ${i === 1 && !done[0] ? "opacity-45" : ""}`}>
      <span
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
          done[i] ? "bg-[#7fd19b] text-[#15181f]" : "border-2 border-[#58c4dd]"
        }`}
      >
        {done[i] && <Check className="h-4 w-4" aria-hidden="true" />}
      </span>
      <span>
        {text}
        {done[i] && <span className="sr-only"> (done)</span>}
      </span>
    </li>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <p className="text-lg text-[#c9ced8]">
          This is the neuron from the video. Maya&apos;s hours stay fixed at 6 and 7. You control the weights and the bias.
        </p>
        {slider("w-study", "Weight for study", study, -1, 1, 0.1, (v) => change(v, sleep, bias))}
        {slider("w-sleep", "Weight for sleep", sleep, -1, 1, 0.1, (v) => change(study, v, bias))}
        {slider("w-bias", "Bias", bias, -8, 4, 0.5, (v) => change(study, sleep, v))}
        <div className="rounded-xl bg-[#17313a] p-4">
          <p className="mb-3 font-semibold text-[#58c4dd]">Two things to try</p>
          <ol className="space-y-3">
            {task(0, "Make the neuron say fail: bring its answer below 50%.")}
            {task(1, "Now make sleep matter more than study, and still get a pass.")}
          </ol>
        </div>
      </div>
      <Panel className="space-y-4 self-start">
        <p className="font-semibold">1. Multiply</p>
        {row("study", `6 × ${signed(study, 1)}`, 6 * study)}
        {row("sleep", `7 × ${signed(sleep, 1)}`, 7 * sleep)}
        <p className="pt-2 font-semibold">2. Add, with the bias</p>
        {row("total", `${signed(6 * study, 1)} + ${signed(7 * sleep, 1)} + ${signed(bias, 1)}`, total)}
        <p className="pt-2 font-semibold">3. Squeeze between 0 and 1</p>
        <div
          className={`flex items-center justify-between rounded-xl px-5 py-4 transition-colors ${
            out >= 0.5 ? "bg-[#245c3d]" : "bg-[#5a2a30]"
          }`}
        >
          <span className="text-lg">{out >= 0.5 ? "Maya will pass" : "Maya will fail"}</span>
          <span className="text-4xl font-bold tabular-nums">{percent(out)}</span>
        </div>
        {done[0] && done[1] && (
          <Note tone="after" title="You just did by hand what training does">
            You changed weights until the answer was the one you wanted. A network does the same, for all its weights at once.
          </Note>
        )}
        <Secondary onClick={() => change(0.6, 0.3, -4)} className="w-full">
          Back to the video&apos;s numbers
        </Secondary>
      </Panel>
    </div>
  );
};

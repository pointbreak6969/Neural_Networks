"use client";

import React, { useMemo, useState } from "react";
import { ArrowDown, RotateCcw } from "lucide-react";
import { createLab } from "@/lib/course/usePractice";
import { Note, Primary, Secondary, signed } from "./ui";

const START = -3;
const LOW = -4;
const HIGH = 10;
const STRIDES = [
  { name: "Short", rate: 0.5, note: "Each step will be tiny. Expect to press many times." },
  { name: "Medium", rate: 8, note: "Big steps while it is steep, small steps near the bottom." },
  { name: "Long", rate: 30, note: "Expect to fly over the bottom and land on the other side." },
];

/** The real loss of the practice network for every value of one weight: hidden neuron 1 to the output. */
function useValley() {
  return useMemo(() => {
    const lab = createLab("exam", 0.1, {}, {}, 7);
    const { engine, dataset } = lab;
    const rows = dataset.trainIndices.map((i) => dataset.samples[i]);
    const X = rows.map((r) => r.features);
    const lossAt = (w: number) => {
      engine.layers[1].W[0][0] = w;
      const p = engine.forwardBatch(X, false, false);
      return -p.reduce((s, q, i) => s + Math.log(Math.max(1e-9, rows[i].label ? q : 1 - q)), 0) / p.length;
    };
    const slopeAt = (w: number) => (lossAt(w + 1e-3) - lossAt(w - 1e-3)) / 2e-3;
    const line = Array.from({ length: 141 }, (_, i) => LOW + ((HIGH - LOW) * i) / 140).map((w) => ({ w, loss: lossAt(w) }));
    const bottom = line.reduce((a, b) => (b.loss < a.loss ? b : a));
    return { lossAt, slopeAt, line, bottom };
  }, []);
}

/** How strong the learning signal is in each layer of a deep network, before any training. */
function useFade() {
  return useMemo(
    () =>
      (["sigmoid", "tanh"] as const).map((activation) => {
        const { engine } = createLab("exam", 0.1, { hiddenLayers: [6, 6, 6, 6], activation }, {}, 11);
        const size = engine.layers.map((l) => {
          const g = l.gradW.flat();
          return g.reduce((s, v) => s + Math.abs(v), 0) / g.length;
        });
        return { activation, size };
      }),
    []
  );
}

export const GradientStep: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { lossAt, slopeAt, line, bottom } = useValley();
  const [w, setW] = useState(START);
  const [trail, setTrail] = useState<number[]>([]);
  const [stride, setStride] = useState(1);
  const [arrived, setArrived] = useState(false);
  const [last, setLast] = useState<string | null>(null);

  const slope = slopeAt(w);
  const loss = lossAt(w);
  const W = 760;
  const H = 360;
  const X = (v: number) => ((v - LOW) / (HIGH - LOW)) * W;
  const Y = (v: number) => H - 24 - (v / 2) * (H - 44);
  const flat = Math.abs(slope) < 0.01;

  const step = () => {
    const to = Math.max(LOW, Math.min(HIGH, w - STRIDES[stride].rate * slope));
    const end = Math.abs(slopeAt(to)) < 0.01;
    const crossed = (w - bottom.w) * (to - bottom.w) < 0 && Math.abs(to - bottom.w) > 0.2;
    setTrail((t) => [...t.slice(-11), w]);
    setW(to);
    setLast(
      end
        ? "The slope is almost 0. This is the bottom of the valley, so the steps have shrunk to nearly nothing."
        : crossed
          ? "You jumped over the bottom and landed on the other side, where the slope points the other way."
          : `The slope was ${signed(slope)}, so the weight moved ${to > w ? "up" : "down"} by ${Math.abs(to - w).toFixed(2)}.`
    );
    if (end) {
      setArrived(true);
      onDone();
    }
  };
  const reset = () => {
    setW(START);
    setTrail([]);
    setLast(null);
  };

  return (
    <div className="space-y-14">
      <section className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        <figure>
          <figcaption className="mb-3 max-w-[66ch] text-lg text-[#c9ced8]">
            This is your student network. We change one weight, from the first hidden neuron to the output, and measure the loss
            on the 90 training students each time.
          </figcaption>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl bg-[#1a1e27]" role="img" aria-label={`Loss for each value of the weight. The weight is ${w.toFixed(2)} and the loss is ${loss.toFixed(2)}.`}>
            <text x="14" y="26" fill="#a3abb9" fontSize="15">more loss ↑</text>
            <text x={W - 14} y={H - 10} fill="#a3abb9" fontSize="15" textAnchor="end">bigger weight →</text>
            <polyline points={line.map((p) => `${X(p.w).toFixed(1)},${Y(p.loss).toFixed(1)}`).join(" ")} fill="none" stroke="#58c4dd" strokeWidth="5" strokeLinejoin="round" />
            {trail.map((t, i) => (
              <circle key={i} cx={X(t)} cy={Y(lossAt(t))} r="6" fill="#f0c674" opacity={0.25 + (0.4 * i) / trail.length} />
            ))}
            <line x1={X(w - 1.3)} y1={Y(loss - 1.3 * slope)} x2={X(w + 1.3)} y2={Y(loss + 1.3 * slope)} stroke="#ee7d86" strokeWidth="4" strokeLinecap="round" />
            <circle cx={X(w)} cy={Y(loss)} r="12" fill="#f0c674" stroke="#15181f" strokeWidth="3" />
          </svg>
          <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1 text-lg tabular-nums">
            <div className="flex gap-2"><dt className="text-[#a3abb9]">Weight</dt><dd className="font-semibold text-[#f0c674]">{signed(w)}</dd></div>
            <div className="flex gap-2"><dt className="text-[#a3abb9]">Loss</dt><dd className="font-semibold text-[#58c4dd]">{loss.toFixed(2)}</dd></div>
            <div className="flex gap-2"><dt className="text-[#a3abb9]">Gradient (slope)</dt><dd className="font-semibold text-[#ee7d86]">{signed(slope)}</dd></div>
          </dl>
        </figure>
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 font-semibold">Length of the stride (learning rate)</legend>
            <div className="flex gap-2">
              {STRIDES.map((s, i) => (
                <button
                  key={s.name}
                  type="button"
                  aria-pressed={i === stride}
                  onClick={() => setStride(i)}
                  className={`min-h-11 flex-1 rounded-xl px-3 transition ${
                    i === stride ? "bg-[#f4f4f5] font-semibold text-[#15181f]" : "bg-[#1f242e] hover:bg-[#2a303c]"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </fieldset>
          <Note tone="before" title="What to expect">
            {flat
              ? "The ground is flat here, so another step will hardly move you. Start again and try a different stride."
              : `The red line leans ${slope < 0 ? "down to the right, so the weight will go up" : "up to the right, so the weight will go down"}. ${STRIDES[stride].note}`}
          </Note>
          <div className="flex flex-wrap gap-3">
            <Primary onClick={step}>
              <ArrowDown className="h-5 w-5" aria-hidden="true" /> Take one step
            </Primary>
            <Secondary onClick={reset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start again
            </Secondary>
          </div>
          {last && <Note tone="after" title="What just happened">{last}</Note>}
          {arrived && (
            <p className="text-[#c9ced8]">
              Real training does this for every weight at the same time. Your student network has 13 of them, counting the biases.
            </p>
          )}
        </div>
      </section>
      <Fade />
    </div>
  );
};

const Fade: React.FC = () => {
  const nets = useFade();
  const [shown, setShown] = useState(false);
  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-semibold">How far does the signal travel?</h2>
      <p className="max-w-[72ch] text-lg text-[#c9ced8]">
        Now the same students go into a network with four hidden layers. The gradients are worked out from the output back to the
        first layer. Two copies of the network differ only in their activation.
      </p>
      {!shown ? (
        <>
          <div className="max-w-[72ch]">
            <Note tone="before" title="What to expect">
              Sigmoid&rsquo;s slope is never more than 0.25, and every layer multiplies by it again. Expect its bars to shrink quickly
              towards the first layer. Tanh is steeper, so expect more of its signal to survive.
            </Note>
          </div>
          <Primary onClick={() => setShown(true)}>Measure the gradients</Primary>
        </>
      ) : (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-2">
            {nets.map(({ activation, size }) => {
              const top = Math.max(...size);
              return (
                <figure key={activation}>
                  <figcaption className="mb-3 text-lg font-semibold">{activation === "tanh" ? "Tanh" : "Sigmoid"}</figcaption>
                  <ul className="space-y-2">
                    {size.map((v, i) => (
                      <li key={i} className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-3 text-[15px]">
                        <span>{i === size.length - 1 ? "Output" : `Hidden ${i + 1}`}</span>
                        <span className="h-5 rounded bg-[#1f242e]">
                          <span className="block h-5 min-w-[2px] rounded bg-[#ee7d86]" style={{ width: `${(v / top) * 100}%` }} />
                        </span>
                        <span className="text-right tabular-nums text-[#c9ced8]">{v.toFixed(4)}</span>
                      </li>
                    ))}
                  </ul>
                </figure>
              );
            })}
          </div>
          <div className="max-w-[72ch]">
            <Note tone="after" title="What you see">
              With sigmoid, the first hidden layer gets a signal about {Math.round(nets[0].size[4] / nets[0].size[0])} times weaker than
              the output layer. That is a vanishing gradient. With tanh, every layer still gets a useful signal. The next lessons show three ways to
              protect it: a better activation, better starting weights, and normalisation.
            </Note>
          </div>
        </>
      )}
    </section>
  );
};

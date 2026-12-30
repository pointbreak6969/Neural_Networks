"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, List, X } from "lucide-react";
import { DATASETS } from "@/lib/course/datasets";
import { ALL_LESSONS, DATA_LESSONS, EXTRAS, formatSeconds, Lesson, LESSONS, VIDEOS } from "@/lib/course/lessons";
import { usePractice } from "@/lib/course/usePractice";
import { NeuronPlayground, OrderCheck, QuizCheck } from "./Checks";
import { CompareStep } from "./CompareStep";
import { DatasetOverview, DatasetTour } from "./DatasetOverview";
import { GradientStep } from "./GradientStep";
import { LessonVideo } from "./LessonVideo";
import { OptionsStep } from "./OptionsStep";
import { ByHandStep, DataStep, TestStep, TrainStep } from "./PracticeSteps";
import { Primary, Secondary } from "./ui";

/** A lesson has up to three parts: meet the data, watch the video, do it yourself. */
type Part = "data" | "watch" | "do";
type Place =
  | { kind: "home" }
  | { kind: "finish" } // after lesson 8
  | { kind: "complete" } // after the last lesson
  | { kind: "lesson"; lesson: Lesson; part: Part };
const STORE = "neural-lab-course";

const partsOf = (l: Lesson): Part[] => [...(l.data ? ["data" as const] : []), ...(l.video ? ["watch" as const] : []), "do"];
const hashOf = (p: Place) => (p.kind === "home" ? "" : p.kind === "lesson" ? `${p.lesson.slug}/${p.part}` : p.kind);
const startOf = (lesson: Lesson): Place => ({ kind: "lesson", lesson, part: partsOf(lesson)[0] });
const numberOf = (l: Lesson) => ALL_LESSONS.indexOf(l) + 1;
function readHash(): Place {
  const [slug, part] = window.location.hash.slice(1).split("/");
  if (slug === "finish" || slug === "complete") return { kind: slug };
  const lesson = ALL_LESSONS.find((l) => l.slug === slug);
  if (!lesson) return { kind: "home" };
  const known = partsOf(lesson).find((p) => p === part);
  return known ? { kind: "lesson", lesson, part: known } : startOf(lesson);
}

export const CourseApp: React.FC = () => {
  const [place, setPlace] = useState<Place>({ kind: "home" });
  const [done, setDone] = useState<string[]>([]); // "slug/part"
  const [menu, setMenu] = useState(false);
  const practice = usePractice();
  const heading = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "[]");
      if (Array.isArray(saved)) setDone(saved);
    } catch {
      /* a broken or blocked store just means starting fresh */
    }
    const sync = () => {
      setPlace(readHash());
      setMenu(false);
      window.scrollTo(0, 0);
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    };
    if (window.location.hash) sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const go = (p: Place) => {
    window.location.hash = hashOf(p);
  };
  const key = hashOf(place);
  const mark = useCallback(() => {
    setDone((d) => {
      if (!key || d.includes(key)) return d;
      const next = [...d, key];
      try {
        localStorage.setItem(STORE, JSON.stringify(next));
      } catch {
        /* progress just will not be remembered */
      }
      return next;
    });
  }, [key]);

  const lessonDone = (l: Lesson) => done.includes(`${l.slug}/do`);
  const resume = ALL_LESSONS.find((l) => !lessonDone(l));

  const header = (
    <header className="sticky top-0 z-30 border-b border-[#2a303c] bg-[#15181f]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <a href="#" className="flex items-center gap-2.5 rounded font-semibold">
          <svg width="26" height="26" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 6 L10 10 L4 14 M10 10 H16" stroke="#8a93a5" strokeWidth="1.4" fill="none" />
            <circle cx="4" cy="6" r="2.3" fill="#58C4DD" />
            <circle cx="4" cy="14" r="2.3" fill="#58C4DD" />
            <circle cx="10" cy="10" r="2.7" fill="#F0C674" />
            <circle cx="16" cy="10" r="2.3" fill="#7FD19B" />
          </svg>
          <span className={place.kind === "lesson" ? "max-sm:sr-only" : ""}>Neural Lab</span>
        </a>
        {place.kind === "lesson" && (
          <div className="flex flex-1 items-center justify-center gap-3">
            <span className="text-[15px] text-[#c9ced8]">
              Lesson {numberOf(place.lesson)} of {ALL_LESSONS.length}
            </span>
            <span className="hidden gap-1 sm:flex" aria-hidden="true">
              {(LESSONS.includes(place.lesson) ? LESSONS : EXTRAS).map((l) => (
                <span
                  key={l.slug}
                  className={`h-2 w-5 rounded-full ${
                    l === place.lesson ? "bg-[#f0c674]" : lessonDone(l) ? "bg-[#7fd19b]" : "bg-[#2a303c]"
                  }`}
                />
              ))}
            </span>
          </div>
        )}
        {place.kind !== "home" && (
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-[15px] hover:bg-[#1f242e]"
          >
            {menu ? <X className="h-5 w-5" aria-hidden="true" /> : <List className="h-5 w-5" aria-hidden="true" />}
            All lessons
          </button>
        )}
      </div>
      {menu && (
        <nav aria-label="All lessons" className="absolute inset-x-0 border-b border-[#2a303c] bg-[#1a1e27]">
          <div className="mx-auto max-h-[75vh] max-w-6xl overflow-y-auto px-5 py-5">
            <Path lessonDone={lessonDone} current={place.kind === "lesson" ? place.lesson : undefined} />
          </div>
        </nav>
      )}
    </header>
  );

  let body: React.ReactNode;
  if (place.kind === "home") {
    body = (
      <main className="mx-auto max-w-6xl px-5 pb-24 pt-14">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <h1 className="text-balance text-4xl font-semibold leading-tight sm:text-5xl">
              Understand neural networks by training one yourself
            </h1>
            <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-[#c9ced8]">
              Start from zero. Short videos explain each idea, then you try it. By lesson 8 you will have trained a small
              network to predict which students pass an exam. Then you find out what every setting does.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Primary onClick={() => go(resume ? startOf(resume) : { kind: "complete" })} className="px-8 text-lg">
                {done.length === 0
                  ? "Start lesson 1"
                  : resume
                    ? `Continue with lesson ${numberOf(resume)}`
                    : "See what you learned"}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Primary>
              <span className="text-[#a3abb9]">No coding and no maths needed.</span>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/course/home.jpg"
            alt="Maya's record, 6 hours of study and 7 hours of sleep, goes into a small network, which answers 91%"
            className="w-full rounded-2xl"
          />
        </div>
        <section className="mt-20">
          <h2 className="text-2xl font-semibold">What you will do</h2>
          <div className="mt-6">
            <Path lessonDone={lessonDone} />
          </div>
        </section>
      </main>
    );
  } else if (place.kind === "finish") {
    body = (
      <main className="mx-auto max-w-6xl px-5 pb-24 pt-14">
        <h1 ref={heading} tabIndex={-1} className="max-w-[22ch] text-balance text-4xl font-semibold leading-tight outline-none">
          You trained a neural network, and you know how it works
        </h1>
        <ul className="mt-6 max-w-[62ch] space-y-3 text-lg text-[#c9ced8]">
          <li>A neuron multiplies, adds and squeezes.</li>
          <li>Layers pass answers forward until one number comes out.</li>
          <li>Training repeats four steps: guess, measure, trace the blame, adjust.</li>
          <li>Hidden data tells you whether it learned or only memorised.</li>
        </ul>
        <h2 className="mt-14 text-2xl font-semibold">Part 3: know your choices</h2>
        <p className="mt-2 max-w-[66ch] text-[#c9ced8]">
          So far we made every decision for you: how to prepare the data, how many layers, which activation, how to start. In the
          next {EXTRAS.length} lessons you learn what those choices are. Each lesson first shows you the data it uses, then explains
          the idea, and then lets you try every option.
        </p>
        <Primary onClick={() => go(startOf(EXTRAS.find((l) => !lessonDone(l)) ?? EXTRAS[0]))} className="mt-5">
          {EXTRAS.some(lessonDone) ? "Continue part 3" : `Start lesson ${LESSONS.length + 1}`}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Primary>
        <div className="mt-8">
          <DeeperLists lessonDone={lessonDone} />
        </div>
      </main>
    );
  } else if (place.kind === "complete") {
    body = (
      <main className="mx-auto max-w-6xl px-5 pb-24 pt-14">
        <h1 ref={heading} tabIndex={-1} className="max-w-[24ch] text-balance text-4xl font-semibold leading-tight outline-none">
          You know what the settings of a neural network do
        </h1>
        <dl className="mt-8 grid max-w-4xl gap-x-10 gap-y-4 text-[17px] md:grid-cols-2">
          {[
            ["Scaling", "Start with z-score. Use robust when a few values are extreme."],
            ["Encoding", "One-hot for a few categories, ordinal only for a real order, target for very many."],
            ["Gradients", "The slope tells each weight which way to go. The learning rate sets the stride."],
            ["Activation", "ReLU is a good first choice for hidden layers. Never linear."],
            ["Hidden layers", "Start with one or two. Add more only while the hidden score improves."],
            ["Starting weights", "Small and random. Xavier for sigmoid and tanh, He for ReLU."],
            ["Normalisation", "Batch norm with large groups, layer norm with small ones."],
            ["Overfitting", "Watch the hidden loss. If it climbs, try dropout or a smaller network."],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="font-semibold text-[#f0c674]">{k}</dt>
              <dd className="text-[#c9ced8]">{v}</dd>
            </div>
          ))}
        </dl>
        <h2 className="mt-14 text-2xl font-semibold">Now use all of it in the full lab</h2>
        <p className="mt-2 max-w-[62ch] text-[#c9ced8]">
          The lab is a 3D network with every setting unlocked at once: the same six datasets and all
          the options you tried.
        </p>
        <Link
          href="/lab"
          className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#f0c674] px-6 font-semibold text-[#15181f] hover:bg-[#f7d797]"
        >
          Open the full lab <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
      </main>
    );
  } else {
    const { lesson, part } = place;
    const parts = partsOf(lesson);
    const at = parts.indexOf(part);
    const i = ALL_LESSONS.indexOf(lesson);
    const lastBasic = i === LESSONS.length - 1;
    const next: Place = parts[at + 1]
      ? { kind: "lesson", lesson, part: parts[at + 1] }
      : lastBasic
        ? { kind: "finish" }
        : ALL_LESSONS[i + 1]
          ? startOf(ALL_LESSONS[i + 1])
          : { kind: "complete" };
    const prev: Place = parts[at - 1]
      ? { kind: "lesson", lesson, part: parts[at - 1] }
      : i === 0
        ? { kind: "home" }
        : i === LESSONS.length
          ? { kind: "finish" }
          : { kind: "lesson", lesson: ALL_LESSONS[i - 1], part: "do" };
    const isDone = done.includes(key);
    const nextName =
      parts[at + 1] === "watch"
        ? `the video, ${formatSeconds(VIDEOS[lesson.video!].seconds)}`
        : parts[at + 1] === "do"
          ? lesson.activityTitle
          : next.kind === "lesson"
            ? next.lesson.title
            : "What you learned";
    const title =
      part === "data" ? `First, the data: ${DATASETS[lesson.data!.id].name}` : part === "watch" ? lesson.title : lesson.activityTitle;
    body = (
      <>
        <main className="mx-auto max-w-6xl px-5 pb-36 pt-10">
          <div
            className={
              part === "watch"
                ? "mx-auto max-w-4xl"
                : lesson.activity === "quiz" || lesson.activity === "order"
                  ? "mx-auto max-w-2xl"
                  : ""
            }
          >
            <h1 ref={heading} tabIndex={-1} className="text-balance text-3xl font-semibold outline-none sm:text-4xl">
              {title}
            </h1>
            {parts.length === 3 && (
              <ol className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[15px]" aria-label="Parts of this lesson">
                {parts.map((p, k) => (
                  <li key={p}>
                    <a
                      href={`#${lesson.slug}/${p}`}
                      aria-current={p === part ? "step" : undefined}
                      className={p === part ? "font-semibold text-[#f0c674]" : "text-[#a3abb9] hover:text-[#f4f4f5]"}
                    >
                      {k + 1}. {p === "data" ? "The data" : p === "watch" ? "The idea" : "Try it"}
                    </a>
                  </li>
                ))}
              </ol>
            )}
            {at === 0 && (
              <p className="mt-2 max-w-[80ch] text-pretty text-lg text-[#c9ced8]">
                {part === "data" ? `This lesson is called “${lesson.title}”. After it` : "After this lesson"} you can {lesson.goal}.
              </p>
            )}
            <div className="mt-7" key={key}>
              {part === "data" && lesson.data ? (
                <DatasetOverview {...lesson.data} outlier={lesson.compare?.outlier} onDone={mark} />
              ) : part === "watch" && lesson.video ? (
                <LessonVideo id={lesson.video} onEnded={mark} />
              ) : lesson.activity === "quiz" && lesson.quiz ? (
                <QuizCheck quiz={lesson.quiz} onDone={mark} />
              ) : lesson.activity === "order" ? (
                <OrderCheck onDone={mark} />
              ) : lesson.activity === "neuron" ? (
                <NeuronPlayground onDone={mark} />
              ) : lesson.activity === "data" ? (
                <DataStep practice={practice} onDone={mark} />
              ) : lesson.activity === "by-hand" ? (
                <ByHandStep practice={practice} onDone={mark} />
              ) : lesson.activity === "train" ? (
                <TrainStep practice={practice} onDone={mark} />
              ) : lesson.activity === "test" ? (
                <TestStep practice={practice} onDone={mark} />
              ) : lesson.activity === "datasets" ? (
                <DatasetTour onDone={mark} />
              ) : lesson.activity === "gradient" ? (
                <GradientStep onDone={mark} />
              ) : lesson.compare && lesson.compare.trials.length > 2 ? (
                <OptionsStep comparison={lesson.compare} onDone={mark} />
              ) : lesson.compare ? (
                <CompareStep comparison={lesson.compare} onDone={mark} />
              ) : null}
            </div>
          </div>
        </main>
        <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-[#2a303c] bg-[#15181f]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
            <Secondary onClick={() => go(prev)}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
            </Secondary>
            <div className="flex items-center gap-4">
              <span className="hidden text-right text-[15px] text-[#a3abb9] sm:block">Next: {nextName}</span>
              {isDone ? (
                <Primary onClick={() => go(next)}>
                  Continue <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Primary>
              ) : (
                <Secondary onClick={() => go(next)}>
                  {part === "watch" ? "Skip the video" : "Skip this"}
                </Secondary>
              )}
            </div>
          </div>
        </footer>
      </>
    );
  }

  return (
    <div className="course min-h-dvh bg-[#15181f] text-base text-[#f4f4f5]">
      {header}
      {body}
    </div>
  );
};

const LessonList: React.FC<{
  lessons: Lesson[];
  lessonDone: (l: Lesson) => boolean;
  numbered?: boolean;
  offset?: number;
  current?: Lesson;
}> = ({ lessons, lessonDone, numbered, offset = 0, current }) => (
  <ol className="divide-y divide-[#2a303c] border-y border-[#2a303c]">
    {lessons.map((l, i) => (
      <li key={l.slug}>
        <a
          href={`#${hashOf(startOf(l))}`}
          aria-current={l === current ? "step" : undefined}
          className={`flex items-center gap-4 px-2 py-3.5 transition hover:bg-[#1f242e] ${l === current ? "bg-[#1f242e]" : ""}`}
        >
          {(numbered || lessonDone(l)) && (
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold ${
                lessonDone(l) ? "bg-[#7fd19b] text-[#15181f]" : "bg-[#2a303c]"
              }`}
            >
              {lessonDone(l) ? <Check className="h-4 w-4" aria-label="Done" /> : offset + i + 1}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{l.title}</span>
            <span className="block text-[15px] text-[#a3abb9]">
              {l.data
                ? `${DATASETS[l.data.id].name} data, video ${formatSeconds(VIDEOS[l.video!].seconds)}, then practice`
                : l.video
                  ? `Video ${formatSeconds(VIDEOS[l.video].seconds)}, then ${l.activityTitle.toLowerCase()}`
                  : l.activityTitle}
            </span>
          </span>
        </a>
      </li>
    ))}
  </ol>
);

const DeeperLists: React.FC<{ lessonDone: (l: Lesson) => boolean; current?: Lesson }> = (p) => (
  <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
    <section>
      <h3 className="mb-3 text-lg font-semibold text-[#7fd19b]">The numbers that go in</h3>
      <LessonList lessons={EXTRAS.slice(0, DATA_LESSONS)} numbered offset={LESSONS.length} {...p} />
    </section>
    <section>
      <h3 className="mb-3 text-lg font-semibold text-[#7fd19b]">Inside the network</h3>
      <LessonList lessons={EXTRAS.slice(DATA_LESSONS)} numbered offset={LESSONS.length + DATA_LESSONS} {...p} />
    </section>
  </div>
);

const Path: React.FC<{ lessonDone: (l: Lesson) => boolean; current?: Lesson }> = (p) => (
  <div className="space-y-12">
    <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
      <section>
        <h3 className="mb-3 text-lg font-semibold text-[#58c4dd]">Part 1: understand it</h3>
        <LessonList lessons={LESSONS.slice(0, 4)} numbered {...p} />
      </section>
      <section>
        <h3 className="mb-3 text-lg font-semibold text-[#f0c674]">Part 2: build it</h3>
        <LessonList lessons={LESSONS.slice(4)} numbered offset={4} {...p} />
      </section>
    </div>
    <div>
      <p className="mb-5 text-lg font-semibold">Part 3: know your choices</p>
      <DeeperLists {...p} />
    </div>
  </div>
);

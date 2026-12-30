"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  PlayCircle,
  Sparkles,
  X,
} from "lucide-react";
import { TUTORIAL_STEPS, TutorialStep } from "@/lib/nn/tutorial";
import { MathFormula } from "./MathFormula";
import { formatSeconds, VIDEOS } from "@/lib/course/lessons";

interface TutorialTourProps {
  open: boolean;
  stepIndex: number;
  onStepChange: (index: number) => void;
  onClose: () => void;
  onRunAction: (actionId: TutorialStep["actionId"]) => void;
}

interface ArrowGeom {
  vw: number;
  vh: number;
  pathD: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  targetRect: { x: number; y: number; w: number; h: number };
  pillX: number;
  pillY: number;
}

export const TutorialTour: React.FC<TutorialTourProps> = ({
  open,
  stepIndex,
  onStepChange,
  onClose,
  onRunAction,
}) => {
  const [chosenMode, setMode] = useState<"video" | "read">("video");
  const [actionRan, setActionRan] = useState<boolean>(false);
  const [arrow, setArrow] = useState<ArrowGeom | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const step = TUTORIAL_STEPS[stepIndex] ?? TUTORIAL_STEPS[0];
  const video = step.videoId ? VIDEOS[step.videoId] : null;
  const mode = video ? chosenMode : "read";

  // Dynamically compute exact curved SVG Bezier pointer arrow from Tutorial Card -> Target UI section!
  const computeArrow = useCallback(() => {
    if (!open || !cardRef.current) {
      setArrow(null);
      return;
    }
    const targetEl = document.querySelector<HTMLElement>(
      `[data-tour="${step.target}"]`
    );
    if (!targetEl) {
      setArrow(null);
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const c = cardRef.current.getBoundingClientRect();
    const t = targetEl.getBoundingClientRect();

    let startX = c.left + c.width / 2;
    let startY = c.top;
    let endX = t.left + t.width / 2;
    let endY = t.top + t.height / 2;
    let c1x = startX;
    let c1y = startY - 60;
    let c2x = endX;
    let c2y = endY + 60;
    let pillX = Math.max(16, Math.min(vw - 270, t.left + 12));
    let pillY = Math.max(54, t.top + 10);

    if (
      step.target === "transport" ||
      step.target === "dataset-btn" ||
      step.target === "missions-btn"
    ) {
      // Top studio bar button -> curve gracefully UP from top of Tutorial Card into bottom of button!
      startX =
        step.target === "dataset-btn" || step.target === "missions-btn"
          ? c.right - 64
          : c.left + c.width * 0.45;
      startY = c.top;
      endX = t.left + t.width / 2;
      endY = t.bottom + 8;
      const midY = (startY + endY) * 0.5;
      c1x = startX;
      c1y = midY;
      c2x = endX;
      c2y = midY;
      pillX = Math.max(12, Math.min(vw - 290, endX - 120));
      pillY = t.bottom + 14;
    } else if (step.target === "control-dock") {
      // Left rail -> curve smoothly LEFT from left edge of Tutorial Card into right edge of Left Rail!
      startX = c.left;
      startY = c.top + c.height * 0.36;
      endX = t.right + 6;
      endY = Math.min(t.bottom - 90, Math.max(t.top + 140, c.top + 80));
      const dx = Math.abs(startX - endX) * 0.55;
      c1x = startX - dx;
      c1y = startY;
      c2x = endX + dx;
      c2y = endY;
      pillX = t.left + 12;
      pillY = t.top + 48;
    } else if (step.target === "data-boundary") {
      // Right 2D Decision Boundary -> curve smoothly RIGHT & UP into left edge of Decision Boundary!
      startX = c.right;
      startY = c.top + c.height * 0.28;
      endX = t.left - 8;
      endY = t.top + t.height * 0.45;
      const dx = Math.abs(endX - startX) * 0.52;
      c1x = startX + dx;
      c1y = startY;
      c2x = endX - dx;
      c2y = endY;
      pillX = Math.max(12, Math.min(vw - 250, t.left + 10));
      pillY = t.top + 8;
    } else if (step.target === "stage-3d") {
      // Center 3D Neural Network -> curve gracefully UP & LEFT from top of card into glowing 3D center orbs!
      startX = c.left + c.width * 0.35;
      startY = c.top;
      endX = t.left + t.width * 0.42;
      endY = t.top + t.height * 0.38;
      c1x = startX - 24;
      c1y = endY + 90;
      c2x = endX + 55;
      c2y = endY + 35;
      pillX = t.left + 16;
      pillY = t.top + 42;
    } else if (step.target === "right-inspector") {
      // Right lower inspector -> curve RIGHT from card into left edge of Inspector!
      startX = c.right;
      startY = c.top + c.height * 0.5;
      endX = t.left - 8;
      endY = t.top + t.height * 0.35;
      const dx = Math.abs(endX - startX) * 0.5;
      c1x = startX + dx;
      c1y = startY;
      c2x = endX - dx;
      c2y = endY;
      pillX = Math.max(12, Math.min(vw - 240, t.left + 10));
      pillY = t.top + 8;
    }

    const pathD = `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${c1x.toFixed(
      1
    )} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${endX.toFixed(
      1
    )} ${endY.toFixed(1)}`;

    setArrow({
      vw,
      vh,
      pathD,
      startX,
      startY,
      endX,
      endY,
      targetRect: { x: t.left, y: t.top, w: t.width, h: t.height },
      pillX,
      pillY,
    });
  }, [open, step.target]);

  useEffect(() => {
    setActionRan(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
      videoRef.current.load();
    }
  }, [stepIndex, open]);

  useEffect(() => {
    if (!open) {
      setArrow(null);
      return;
    }
    const raf = requestAnimationFrame(computeArrow);
    const timer = window.setTimeout(computeArrow, 320); // re-sync after slide transition
    window.addEventListener("resize", computeArrow);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", computeArrow);
    };
  }, [open, stepIndex, mode, computeArrow]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight" && stepIndex < TUTORIAL_STEPS.length - 1) {
        onStepChange(stepIndex + 1);
      } else if (e.key === "ArrowLeft" && stepIndex > 0) {
        onStepChange(stepIndex - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, stepIndex, onStepChange, onClose]);

  if (!open) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;

  // Position card gracefully away from the spotlighted target so the curved arrow has clean sightlines!
  const positionClass =
    step.dockSide === "left"
      ? "left-4 bottom-4 lg:left-[284px]"
      : "right-4 bottom-4 lg:right-[340px]";

  return (
    <>
      {/* FULL-VIEWPORT ANIMATED POINTER ARROW & SPOTLIGHT CALLOUT OVERLAY */}
      {arrow && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[38] overflow-hidden"
        >
          <svg
            width={arrow.vw}
            height={arrow.vh}
            viewBox={`0 0 ${arrow.vw} ${arrow.vh}`}
            className="h-full w-full"
          >
            <defs>
              <marker
                id="tour-arrowhead"
                markerWidth="10"
                markerHeight="10"
                refX="8"
                refY="5"
                orient="auto"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#F0C674" />
              </marker>
            </defs>

            {/* Target Spotlight Frame */}
            <rect
              x={arrow.targetRect.x + 1}
              y={arrow.targetRect.y + 1}
              width={Math.max(0, arrow.targetRect.w - 2)}
              height={Math.max(0, arrow.targetRect.h - 2)}
              rx={8}
              fill="rgba(240, 198, 116, 0.04)"
              stroke="#F0C674"
              strokeWidth="2"
              strokeOpacity="0.88"
            />

            {/* Soft Glow Backing Along Curved Pointer Path */}
            <path
              d={arrow.pathD}
              fill="none"
              stroke="#F0C674"
              strokeWidth="7"
              strokeOpacity="0.2"
              strokeLinecap="round"
            />

            {/* Animated Flowing Curved Pointer Arrow (Card -> Target) */}
            <path
              d={arrow.pathD}
              fill="none"
              stroke="#F0C674"
              strokeWidth="2.5"
              strokeDasharray="7 5"
              strokeLinecap="round"
              markerEnd="url(#tour-arrowhead)"
              className="tour-arrow-flow"
            />

            {/* Origin Anchor Dot on Tutorial Card */}
            <circle
              cx={arrow.startX}
              cy={arrow.startY}
              r="5"
              fill="#F0C674"
              stroke="#09090B"
              strokeWidth="2"
            />

            {/* Target Landing Halo Ring */}
            <circle
              cx={arrow.endX}
              cy={arrow.endY}
              r="7"
              fill="none"
              stroke="#F0C674"
              strokeWidth="1.8"
              strokeOpacity="0.65"
            />
          </svg>

          {/* Crisp Target Callout Badge pinned near the pointed element */}
          <div
            style={{
              left: `${arrow.pillX}px`,
              top: `${arrow.pillY}px`,
            }}
            className="fixed flex items-center gap-1.5 rounded-md border border-[#F0C674]/75 bg-[#09090B]/95 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F0C674] shadow-lg"
          >
            <span className="h-2 w-2 rounded-full bg-[#F0C674]" />
            <span>
              LESSON 0{step.id} → {step.targetLabel}
            </span>
          </div>
        </div>
      )}

      {/* FLOATING TEACHER TUTORIAL COACH CARD */}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tutorial-step-title"
        className={`fixed z-40 w-[calc(100vw-2rem)] max-w-[490px] overflow-hidden rounded-xl border border-[#F0C674]/55 bg-[#101013]/96 shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-xl transition-all duration-300 ${positionClass}`}
      >
        {/* Top Progress Bar */}
        <div className="h-[2px] w-full bg-white/10">
          <div
            className="h-full bg-[#F0C674] transition-all duration-300"
            style={{
              width: `${((stepIndex + 1) / TUTORIAL_STEPS.length) * 100}%`,
            }}
          />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#F0C674]">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                GUIDED LESSON 0{step.id} / 0{TUTORIAL_STEPS.length}
              </span>
              {video && (
                <>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--text-secondary)]">
                    {formatSeconds(video.seconds)}
                  </span>
                </>
              )}
            </div>
            <h2
              id="tutorial-step-title"
              className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]"
            >
              {step.title}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {step.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close guided tutorial"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-default)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher: Watch Video vs Read & Math */}
        {video && <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2">
          <div
            role="tablist"
            aria-label="Lesson format"
            className="grid grid-cols-2 gap-1 rounded-md bg-[#18181d] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "video"}
              onClick={() => setMode("video")}
              className={`flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition ${
                mode === "video"
                  ? "bg-[#F4F4F5] text-[#09090B]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Watch Video
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "read"}
              onClick={() => setMode("read")}
              className={`flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition ${
                mode === "read"
                  ? "bg-[#F4F4F5] text-[#09090B]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Read &amp; Math
            </button>
          </div>
        </div>}

        {/* Body */}
        <div className="max-h-[370px] overflow-y-auto p-4">
          {mode === "video" && video ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-lg border border-[var(--border-default)] bg-black">
                <video
                  ref={videoRef}
                  key={step.slug}
                  src={`/course/${step.videoId}.mp4`}
                  poster={`/course/${step.videoId}.jpg`}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video w-full bg-[#09090B]"
                >
                  Your browser does not support embedded video playback.
                </video>
              </div>
              <details className="text-xs text-[var(--text-secondary)]">
                <summary className="cursor-pointer">Read it instead</summary>
                <p className="mt-1 leading-relaxed">{video.transcript.join(" ")}</p>
              </details>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {step.summary}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                {step.summary}
              </p>

              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
                <div className="overflow-x-auto text-center text-sm">
                  <MathFormula latex={step.formula} />
                </div>
                <p className="mt-2 border-t border-[var(--border-subtle)] pt-1.5 text-center text-[11px] text-[var(--text-secondary)]">
                  {step.formulaCaption}
                </p>
              </div>

              <div>
                <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  What Each Control Does
                </div>
                <div className="divide-y divide-[var(--border-subtle)] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
                  {step.buttons.map((b) => (
                    <div
                      key={b.name}
                      className="flex items-start justify-between gap-3 px-3 py-2 text-xs"
                    >
                      <span className="shrink-0 font-mono font-semibold text-[#58C4DD]">
                        {b.name}
                      </span>
                      <span className="text-right text-[var(--text-secondary)]">
                        {b.effect}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onRunAction(step.actionId);
              setActionRan(true);
            }}
            className={`mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-md border text-xs font-semibold transition ${
              actionRan
                ? "border-[#73C991]/50 bg-[#73C991]/12 text-[#73C991]"
                : "border-[#F0C674]/50 bg-[#F0C674]/12 text-[#F0C674] hover:bg-[#F0C674]/20"
            }`}
          >
            {actionRan ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Applied Live — Follow the Gold Arrow!
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Try It Live: {step.actionLabel}
              </>
            )}
          </button>
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => onStepChange(stepIndex - 1)}
            className="flex h-8 items-center gap-1 rounded-md border border-[var(--border-default)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>

          <div
            className="flex items-center gap-1.5"
            role="navigation"
            aria-label="Tutorial steps"
          >
            {TUTORIAL_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onStepChange(idx)}
                aria-label={`Go to lesson ${s.id}: ${s.title}`}
                aria-current={idx === stepIndex ? "step" : undefined}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIndex
                    ? "w-5 bg-[#F0C674]"
                    : idx < stepIndex
                    ? "w-2 bg-[#73C991]"
                    : "w-2 bg-white/20 hover:bg-white/40"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => (isLast ? onClose() : onStepChange(stepIndex + 1))}
            className="flex h-8 items-center gap-1 rounded-md bg-[#F4F4F5] px-3 text-xs font-semibold text-[#09090B] transition hover:bg-white"
          >
            {isLast ? "Start Exploring" : "Next"}
            {!isLast && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </>
  );
};

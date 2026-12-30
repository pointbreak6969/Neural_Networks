"use client";

import React, { useEffect } from "react";
import { CheckCircle2, ChevronRight, Lightbulb, Trophy, X } from "lucide-react";
import { Mission, MISSIONS } from "@/lib/nn/missions";
import { MathFormula } from "./MathFormula";

interface MissionDrawerProps {
  open: boolean;
  onClose: () => void;
  activeMission: Mission | null;
  completedIds: string[];
  onSelectMission: (m: Mission | null) => void;
}

export const MissionDrawer: React.FC<MissionDrawerProps> = ({
  open,
  onClose,
  activeMission,
  completedIds,
  onSelectMission,
}) => {
  // Accessible Escape-to-close handler (WAI-ARIA dialog pattern)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const totalXp = MISSIONS.filter((m) => completedIds.includes(m.id)).reduce(
    (s, m) => s + m.xp,
    0
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="missions-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-panel)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-[#F0C674]" aria-hidden="true" />
            <div>
              <h2
                id="missions-dialog-title"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                Neural Lab Campaign
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                8 hands-on debugging missions — each built around a real deep learning failure mode.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-[#F0C674] tabular-nums">
              {totalXp} XP · {completedIds.length}/{MISSIONS.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close missions modal"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-default)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mission Grid */}
        <div className="grid grid-cols-1 gap-3 overflow-y-auto p-6 md:grid-cols-2">
          {MISSIONS.map((m) => {
            const done = completedIds.includes(m.id);
            const isCurrent = activeMission?.id === m.id;

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelectMission(m);
                  onClose();
                }}
                className={`group flex flex-col gap-2 rounded-lg border p-4 text-left transition ${
                  isCurrent
                    ? "border-[#F0C674]/70 bg-[#F0C674]/[0.06]"
                    : done
                    ? "border-[#73C991]/40 bg-[#73C991]/[0.04] hover:border-[#73C991]/70"
                    : "border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-[var(--text-secondary)]">0{m.number}</span>
                    <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                      {m.difficulty}
                    </span>
                    <span className="text-[#F0C674]">+{m.xp} XP</span>
                  </div>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#73C991]" aria-label="Completed" />
                  ) : (
                    <ChevronRight
                      className="h-4 w-4 text-[var(--text-secondary)] transition group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {m.title}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {m.subtitle}
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {m.briefing}
                </p>

                <div className="mt-auto border-t border-[var(--border-subtle)] pt-2 text-xs font-medium text-[#58C4DD]">
                  Goal: {m.objectiveText}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-3">
          <span className="text-xs text-[var(--text-secondary)]">
            Or experiment freely without mission constraints.
          </span>
          <button
            type="button"
            onClick={() => {
              onSelectMission(null);
              onClose();
            }}
            className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
          >
            Free Sandbox Mode
          </button>
        </div>
      </div>
    </div>
  );
};

interface ActiveMissionBannerProps {
  mission: Mission;
  completed: boolean;
  showHint: boolean;
  onToggleHint: () => void;
  onExitMission: () => void;
  onNextMission: () => void;
}

export const ActiveMissionBanner: React.FC<ActiveMissionBannerProps> = ({
  mission,
  completed,
  showHint,
  onToggleHint,
  onExitMission,
  onNextMission,
}) => {
  return (
    <div
      className={`border-b px-4 py-2.5 ${
        completed
          ? "border-[#73C991]/40 bg-[#73C991]/[0.08]"
          : "border-[var(--border-subtle)] bg-[var(--bg-panel)]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className={`rounded px-2 py-0.5 font-mono font-semibold ${
              completed
                ? "bg-[#73C991] text-[#09090B]"
                : "bg-[#F0C674]/15 text-[#F0C674]"
            }`}
          >
            {completed ? "CLEARED" : `MISSION 0${mission.number}`}
          </span>
          <span className="font-semibold text-[var(--text-primary)]">
            {mission.title}
          </span>
          <span className="text-[var(--text-secondary)]">
            — {mission.objectiveText}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHint}
            aria-expanded={showHint}
            className="flex h-7 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-inset)] px-2.5 text-xs text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[#F0C674]" aria-hidden="true" />
            {showHint ? "Hide Hint" : "Hint"}
          </button>
          {completed && (
            <button
              type="button"
              onClick={onNextMission}
              className="flex h-7 items-center gap-1 rounded-md bg-[#73C991] px-3 text-xs font-semibold text-[#09090B] transition hover:brightness-110"
            >
              Next Mission
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onExitMission}
            className="h-7 rounded-md px-2 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            Exit
          </button>
        </div>
      </div>

      {showHint && (
        <div className="mt-2.5 grid gap-3 border-t border-[var(--border-subtle)] pt-2.5 text-xs md:grid-cols-2">
          <div className="space-y-1 text-[var(--text-secondary)]">
            <p>{mission.briefing}</p>
            <p className="text-[#F0C674]">
              <strong className="font-semibold">Hint:</strong> {mission.hint}
            </p>
          </div>
          <div className="flex items-center justify-center overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2">
            <MathFormula latex={mission.formula} />
          </div>
        </div>
      )}
    </div>
  );
};

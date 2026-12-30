"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ChevronDown, ChevronUp } from "lucide-react";
import { ConceptEvent } from "@/lib/nn/types";
import { MathFormula } from "./MathFormula";

interface ConceptExplainerBarProps {
  event: ConceptEvent;
}

const TONE_DOT: Record<ConceptEvent["tone"], string> = {
  cyan: "bg-[#58C4DD]",
  emerald: "bg-[#73C991]",
  amber: "bg-[#F0C674]",
  rose: "bg-[#E06C75]",
  violet: "bg-[#B497E7]",
};

export const ConceptExplainerBar: React.FC<ConceptExplainerBarProps> = ({
  event,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!cardRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    gsap.fromTo(
      cardRef.current,
      { y: 6, opacity: 0.72 },
      { y: 0, opacity: 1, duration: 0.24, ease: "power2.out" }
    );
  }, [event.id]);

  return (
    <div
      ref={cardRef}
      role="status"
      aria-live="polite"
      className="rounded-lg border border-[var(--border-default)] bg-[#101013]/92 px-4 py-2.5 backdrop-blur-md"
    >
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${TONE_DOT[event.tone]}`}
              aria-hidden="true"
            />
            <span className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
              {event.title}
            </span>
            <span className="shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
              {event.badge}
            </span>
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              aria-label={expanded ? "Hide mathematical explanation detail" : "Show mathematical explanation detail"}
              className="ml-auto flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] md:ml-1"
            >
              {expanded ? (
                <>
                  Less <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  Why? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {event.summary}
          </p>
          {expanded && (
            <p className="mt-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
              {event.detail}
            </p>
          )}
        </div>

        <div className="shrink-0 overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 text-[13px] md:max-w-[44%]">
          <MathFormula latex={event.formula} />
        </div>
      </div>
    </div>
  );
};

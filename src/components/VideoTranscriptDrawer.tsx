"use client";

import React, { useEffect, useState } from "react";
import { Subtitles } from "lucide-react";

export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

function parseTimestamp(ts: string): number {
  const parts = ts.trim().split(":");
  if (parts.length === 3) {
    return (
      parseInt(parts[0], 10) * 3600 +
      parseInt(parts[1], 10) * 60 +
      parseFloat(parts[2])
    );
  }
  if (parts.length === 2) {
    return parseInt(parts[0], 10) * 60 + parseFloat(parts[1]);
  }
  return parseFloat(ts) || 0;
}

function parseVtt(raw: string): SubtitleCue[] {
  const blocks = raw.replace(/\r\n/g, "\n").split(/\n\n+/);
  const cues: SubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const arrowIdx = lines.findIndex((l) => l.includes("-->"));
    if (arrowIdx === -1) continue;
    const [startStr, endStr] = lines[arrowIdx].split("-->");
    const text = lines.slice(arrowIdx + 1).join(" ").trim();
    if (!text || !startStr || !endStr) continue;
    cues.push({
      start: parseTimestamp(startStr.trim()),
      end: parseTimestamp(endStr.trim().split(/\s+/)[0]),
      text,
    });
  }
  return cues;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

interface VideoTranscriptDrawerProps {
  vttSrc: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  compact?: boolean;
}

export const VideoTranscriptDrawer: React.FC<VideoTranscriptDrawerProps> = ({
  vttSrc,
  videoRef,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(vttSrc)
      .then((res) => (res.ok ? res.text() : ""))
      .then((txt) => {
        if (active && txt) setCues(parseVtt(txt));
      })
      .catch(() => {
        if (active) setCues([]);
      });
    return () => {
      active = false;
    };
  }, [vttSrc]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const onTime = () => setCurrentTime(el.currentTime);
    onTime();
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("seeked", onTime);
    el.addEventListener("play", onTime);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("seeked", onTime);
      el.removeEventListener("play", onTime);
    };
  }, [videoRef, vttSrc, open]);

  const activeIdx = cues.findIndex(
    (c) => currentTime >= c.start - 0.05 && currentTime <= c.end + 0.08
  );

  const handleSeek = (startSec: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = startSec;
    setCurrentTime(startSec);
    el.play().catch(() => {});
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
          <span className="rounded border border-[#F0C674]/45 bg-[#F0C674]/12 px-1.5 py-0.5 font-semibold text-[#F0C674]">
            CC
          </span>
          Subtitles embedded in video
        </span>
        {cues.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-default)] bg-[var(--bg-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Subtitles className="h-3 w-3 text-[#58C4DD]" aria-hidden="true" />
            {open ? "Hide Transcript" : "Interactive Transcript"}
          </button>
        )}
      </div>

      {open && cues.length > 0 && (
        <div
          className={`${
            compact ? "max-h-28" : "max-h-36"
          } space-y-1 overflow-y-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2`}
        >
          {cues.map((cue, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={`${cue.start}-${idx}`}
                type="button"
                onClick={() => handleSeek(cue.start)}
                className={`flex w-full items-start gap-2 rounded px-2 py-1 text-left text-xs transition ${
                  isActive
                    ? "bg-[#F0C674]/14 text-[#F4F4F5] ring-1 ring-[#F0C674]/40"
                    : "text-[var(--text-secondary)] hover:bg-white/[0.04] hover:text-[var(--text-primary)]"
                }`}
              >
                <span
                  className={`shrink-0 font-mono text-[10px] tabular-nums ${
                    isActive ? "font-semibold text-[#F0C674]" : "text-[var(--text-muted)]"
                  }`}
                >
                  {formatClock(cue.start)}
                </span>
                <span className="leading-snug">{cue.text}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

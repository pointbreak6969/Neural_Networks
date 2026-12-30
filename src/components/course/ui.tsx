"use client";

import React from "react";

/** Shared pieces of the course. Colours match the videos. */
export const COLOR = {
  bg: "#15181f",
  panel: "#1f242e",
  line: "#3a4150",
  dim: "#a3abb9",
  blue: "#58c4dd",
  gold: "#f0c674",
  coral: "#ee7d86",
  sage: "#7fd19b",
};

export const Primary: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  className = "",
  ...p
}) => (
  <button
    type="button"
    {...p}
    className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#f0c674] px-6 text-base font-semibold text-[#15181f] transition hover:bg-[#f7d797] active:translate-y-px disabled:cursor-not-allowed disabled:bg-[#2a303c] disabled:text-[#a3abb9] ${className}`}
  />
);

export const Secondary: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  className = "",
  ...p
}) => (
  <button
    type="button"
    {...p}
    className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#4a5263] px-5 text-base font-medium text-[#f4f4f5] transition hover:border-[#8a93a5] hover:bg-[#1f242e] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
  />
);

export const Panel: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = "",
  children,
}) => <div className={`rounded-2xl bg-[#1f242e] p-5 ${className}`}>{children}</div>;

/** "What to expect" before an action, "What happened" after it. */
export const Note: React.FC<{
  tone: "before" | "after";
  title: string;
  children: React.ReactNode;
}> = ({ tone, title, children }) => (
  <div
    role={tone === "after" ? "status" : undefined}
    className={`rounded-xl p-4 text-[15px] leading-relaxed ${
      tone === "before" ? "bg-[#17313a]" : "bg-[#1b3326]"
    }`}
  >
    <p className={`mb-1 font-semibold ${tone === "before" ? "text-[#58c4dd]" : "text-[#7fd19b]"}`}>
      {title}
    </p>
    <div className="text-[#e6e8ec]">{children}</div>
  </div>
);

export const percent = (v: number) => `${Math.round(v * 100)}%`;
export const signed = (v: number, digits = 2) =>
  `${v < 0 && Number(v.toFixed(digits)) !== 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`;

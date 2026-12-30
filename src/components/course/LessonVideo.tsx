"use client";

import React, { useRef, useState } from "react";
import { Play } from "lucide-react";
import { formatSeconds, VideoId, VIDEOS } from "@/lib/course/lessons";

export const LessonVideo: React.FC<{ id: VideoId; onEnded?: () => void }> = ({ id, onEnded }) => {
  const video = VIDEOS[id];
  const ref = useRef<HTMLVideoElement | null>(null);
  const [started, setStarted] = useState(false);
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-[#15181f] ring-1 ring-[#3a4150]">
        <video
          ref={ref}
          src={`/course/${id}.mp4`}
          poster={`/course/${id}.jpg`}
          controls={started}
          playsInline
          preload="metadata"
          onPlay={() => setStarted(true)}
          onEnded={onEnded}
          className="aspect-video w-full"
        />
        {!started && (
          <button
            type="button"
            onClick={() => void ref.current?.play()}
            className="absolute inset-0 flex items-center justify-center bg-[#15181f]/45 transition hover:bg-[#15181f]/25"
            aria-label={`Play video: ${video.title}, ${formatSeconds(video.seconds)}`}
          >
            <span className="flex items-center gap-3 rounded-full bg-[#f0c674] py-4 pl-6 pr-7 text-lg font-semibold text-[#15181f]">
              <Play className="h-6 w-6 fill-current" aria-hidden="true" />
              Play, {formatSeconds(video.seconds)}
            </span>
          </button>
        )}
      </div>
      <details className="mt-3 text-[15px] text-[#c9ced8]">
        <summary className="w-fit cursor-pointer rounded py-1 text-[#a3abb9] hover:text-[#f4f4f5]">
          Read it instead
        </summary>
        <div className="mt-2 max-w-[65ch] space-y-3 leading-relaxed">
          {video.transcript.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      </details>
    </div>
  );
};

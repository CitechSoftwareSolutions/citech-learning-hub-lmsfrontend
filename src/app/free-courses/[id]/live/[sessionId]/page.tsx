"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Video } from "lucide-react";
import { FreeCoursesChrome } from "@/components/public/FreeCoursesChrome";
import { LiveRoom } from "@/components/live/LiveRoom";
import { API_ORIGIN } from "@/services/api";

const NAME_KEY = "citech_free_class_name";

/** A free course's live class, open to anyone: enter a name, then join */
export default function FreeCourseLiveClassPage({ params }: { params: Promise<{ id: string; sessionId: string }> }) {
  const { id, sessionId } = use(params);
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<{ roomUrl: string; token: string; title: string } | null>(null);
  const [left, setLeft] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY);
      // Restoring a remembered name from the browser, which is an external system
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setName(saved);
    } catch {
      // Storage may be blocked; the visitor just types their name again
    }
  }, []);

  const join = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (trimmed.length < 2) return setError("Please enter your name.");
    setJoining(true);
    try {
      const res = await fetch(`${API_ORIGIN}/api/public/free-courses/${id}/sessions/${sessionId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.success) throw new Error(body?.message || "Could not open the class.");
      try {
        localStorage.setItem(NAME_KEY, trimmed);
      } catch {
        // Not remembering the name is fine
      }
      setLeft(false);
      setRoom({ roomUrl: body.data.roomUrl, token: body.data.token, title: body.data.title });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the class.");
    } finally {
      setJoining(false);
    }
  };

  return (
    <FreeCoursesChrome>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Link href={`/free-courses/${id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1d4ed8] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to the course
        </Link>
        {room && !left ? (
          <div className="space-y-3">
            <h1 className="text-lg font-bold text-slate-900">{room.title}</h1>
            <LiveRoom roomUrl={room.roomUrl} token={room.token} onLeave={() => setLeft(true)} />
          </div>
        ) : (
          <form onSubmit={join} className="mx-auto mt-6 max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1d4ed8]">
              <Video className="h-5 w-5" />
            </span>
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">{left ? "You left the class" : "Join the live class"}</h1>
            <p className="mt-1 text-sm text-slate-600">
              Enter your name as you want others to see it. You join with your microphone muted and camera off, and can turn
              them on inside the class.
            </p>
            <label className="mt-5 block text-sm font-semibold text-slate-700">
              Your name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                autoComplete="name"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={joining}
              className="mt-5 w-full rounded-lg bg-[#1d4ed8] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1e40af] disabled:opacity-60"
            >
              {joining ? "Opening…" : left ? "Rejoin" : "Join class"}
            </button>
          </form>
        )}
      </main>
    </FreeCoursesChrome>
  );
}

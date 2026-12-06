"use client";

import React from "react";
import Link from "next/link";
import { LiveClassList } from "@/components/live/LiveClassList";

export default function AdminLiveClassroomPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Live Classroom</h1>
        <p className="mt-1 text-sm text-slate-500">
          Every course class is held inside CITECH with camera, microphone, chat and recording. Start classes from
          here. Lecturers are managed under{" "}
          <Link href="/admin/lecturers" className="font-semibold text-brand-600 hover:underline">
            Lecturers
          </Link>
          ; workshops are switched on in each workshop&apos;s settings.
        </p>
      </div>
      <LiveClassList basePath="/admin/live" emptyHint="Scheduled course classes and live-classroom workshops appear here." />
    </div>
  );
}

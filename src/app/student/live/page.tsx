"use client";

import { LiveClassList } from "@/components/live/LiveClassList";

export default function StudentLiveClassesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Live Classes</h1>
        <p className="mt-1 text-sm text-slate-500">
          Join your live classes here. The Join button appears 30 minutes before each class starts. You join with your
          microphone muted and camera off, and can switch them on in the class.
        </p>
      </div>
      <LiveClassList basePath="/student/live" emptyHint="Your course classes and workshops held online will appear here." />
    </div>
  );
}

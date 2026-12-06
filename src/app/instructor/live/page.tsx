"use client";

import { LiveClassList } from "@/components/live/LiveClassList";

export default function InstructorLiveClassesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Live Classes</h1>
        <p className="mt-1 text-sm text-slate-500">
          Start your classes here. You can open the classroom 60 minutes before the start; students can join 30 minutes
          before. As host you can mute or remove participants and record from the class menu.
        </p>
      </div>
      <LiveClassList basePath="/instructor/live" emptyHint="Classes of the batches and workshops you are assigned to appear here." />
    </div>
  );
}

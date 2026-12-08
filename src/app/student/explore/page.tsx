"use client";

import React from "react";
import { ExploreOffers } from "@/components/student/ExploreOffers";

export default function ExplorePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Courses &amp; Workshops</h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Everything CITECH Learning Hub offers right now. Register for a course on our website, or book a workshop seat here.
        </p>
      </div>
      <ExploreOffers />
    </div>
  );
}

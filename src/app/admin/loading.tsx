import React from "react";
import { LearningLoader } from "@/components/common/LearningLoader";

export default function AdminLoading() {
  return (
    <div className="min-h-[70vh] w-full flex items-center justify-center p-6">
      <LearningLoader
        size={64}
        speed={2.2}
        text="Loading Admin Portal..."
      />
    </div>
  );
}

"use client";

import { useParams } from "next/navigation";
import { LiveClassroomPage } from "@/components/live/LiveClassroomPage";

export default function LiveClassPage() {
  const params = useParams<{ kind: string; id: string }>();
  return <LiveClassroomPage kind={params.kind} id={params.id} backHref="/instructor/live" />;
}

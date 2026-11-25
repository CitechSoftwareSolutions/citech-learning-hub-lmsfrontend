"use client";

import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { BookingPass } from "@/types/eventPass.types";
import { formatDateTimeShort } from "@/components/workshops/workshopDisplay";

const STATUS: Record<Exclude<BookingPass["status"], "NONE">, { label: string; variant: "success" | "neutral" | "warning" }> = {
  ACTIVE: { label: "Active", variant: "success" },
  EXPIRED: { label: "Ended", variant: "neutral" },
  DEACTIVATED: { label: "Switched off", variant: "warning" },
};

interface SessionPassCellProps {
  pass: BookingPass;
  busy: boolean;
  onDeactivate: () => void;
  onReactivate: () => void;
}

/**
 * A guest's personal session link in a bookings table: its state and the switch.
 * Only website guests of online sessions have one; for anyone else this is a dash.
 */
export function SessionPassCell({ pass, busy, onDeactivate, onReactivate }: SessionPassCellProps) {
  if (!pass.eligible) return <span className="text-xs text-slate-300 dark:text-slate-600">—</span>;

  if (pass.status === "NONE") {
    return (
      <div className="text-[11px] text-amber-600 dark:text-amber-400 leading-snug">
        Not sent yet
        <span className="block text-slate-400">Use “Send link”</span>
      </div>
    );
  }

  const info = STATUS[pass.status];
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge variant={info.variant} dot>
        {info.label}
      </Badge>
      <span className="text-[11px] text-slate-400 leading-snug">
        {pass.status === "ACTIVE" && `Ends ${formatDateTimeShort(pass.expiresAt)}`}
        {pass.status === "EXPIRED" && `Ended ${formatDateTimeShort(pass.expiresAt)}`}
        {pass.status === "DEACTIVATED" && `Off since ${formatDateTimeShort(pass.revokedAt)}`}
        <span className="block">{pass.lastOpenedAt ? `Opened ${formatDateTimeShort(pass.lastOpenedAt)}` : "Not opened yet"}</span>
      </span>
      {pass.status === "ACTIVE" && (
        <Button size="sm" variant="ghost" onClick={onDeactivate} isLoading={busy} title="Switch this guest's link off now. It is kept and can be switched back on.">
          Deactivate
        </Button>
      )}
      {pass.status === "DEACTIVATED" && (
        <Button size="sm" variant="ghost" onClick={onReactivate} isLoading={busy} title="Switch this guest's link back on">
          Reactivate
        </Button>
      )}
    </div>
  );
}

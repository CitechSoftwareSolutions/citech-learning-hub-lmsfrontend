"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";

export interface GroupLinkSendResult {
  total: number;
  sent: number;
  failed: number;
}

interface WhatsAppGroupPanelProps {
  /** The saved link, or null when the group has none */
  url: string | null;
  /** Who is registered, in words: "the students in this batch", "everyone with a confirmed seat" */
  audience: string;
  onSave: (url: string) => Promise<void>;
  onSend: () => Promise<GroupLinkSendResult>;
  onToast: (type: "success" | "error", message: string, title?: string) => void;
}

const errorText = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");

/** The WhatsApp group link of a batch, workshop or mock exam, with the button that emails it to everyone registered */
export function WhatsAppGroupPanel({ url, audience, onSave, onSend, onToast }: WhatsAppGroupPanelProps) {
  const [draft, setDraft] = useState(url ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const trimmed = draft.trim();
  const changed = trimmed !== (url ?? "");

  async function save() {
    if (trimmed && !/^https:\/\/(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com|wa\.me)\/\S+$/i.test(trimmed)) {
      setError("Enter the invite link, e.g. https://chat.whatsapp.com/…");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave(trimmed);
      onToast("success", trimmed ? "The link is saved and goes out with new registrations." : "The link is removed.", "WhatsApp group");
    } catch (err) {
      onToast("error", errorText(err), "Could not save the link");
    } finally {
      setSaving(false);
    }
  }

  async function send() {
    setConfirmOpen(false);
    setSending(true);
    try {
      const result = await onSend();
      onToast(
        result.failed ? "error" : "success",
        result.failed
          ? `${result.sent} of ${result.total} emails were sent; ${result.failed} could not be delivered.`
          : `The link was emailed to ${result.sent} ${result.sent === 1 ? "person" : "people"}.`,
        "WhatsApp group link"
      );
    } catch (err) {
      onToast("error", errorText(err), "Could not send the link");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
      <h2 className="text-sm font-bold text-slate-900 dark:text-white m-0">WhatsApp group</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4 leading-relaxed">
        The invite link is added to the registration email of everyone who registers from now on. To reach people who
        are already registered, save the link and send it to {audience}.
      </p>
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <div className="flex-1">
          <Input
            placeholder="https://chat.whatsapp.com/…"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            error={error ?? undefined}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button type="button" variant="outline" onClick={save} isLoading={saving} disabled={!changed || saving}>
            Save link
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => setConfirmOpen(true)}
            isLoading={sending}
            disabled={!url || changed || sending}
          >
            Send to registered
          </Button>
        </div>
      </div>

      <ConfirmationModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={send}
        title="Email the WhatsApp link?"
        message={`The invite link will be emailed to ${audience}. People who already received it will get it again.`}
        confirmText="Yes, send"
        variant="primary"
        isLoading={sending}
      />
    </div>
  );
}

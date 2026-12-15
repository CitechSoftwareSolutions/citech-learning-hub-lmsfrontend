"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, FileText, GraduationCap, Presentation, Search, XCircle } from "lucide-react";
import { apiRequest, API_ORIGIN, getAuthToken } from "@/services/api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";

type Status = "PENDING" | "APPROVED" | "REJECTED" | "ALL";

interface RegistrationSlip {
  slipId: number;
  kind: "COURSE_REGISTRATION" | "WORKSHOP_BOOKING";
  status: "PENDING" | "APPROVED" | "REJECTED";
  amount: number;
  currencyCode: string;
  fileName: string;
  mimeType: string;
  note: string | null;
  uploadedAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
  reviewedBy: { fullName: string } | null;
  candidate: { fullName: string | null; email: string | null; phone: string | null };
  item: { type: "Course" | "Bundle" | "Workshop"; title: string; detail: string | null; reference: string; status: string } | null;
}

interface ListResult {
  items: RegistrationSlip[];
  pendingCount: number;
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

interface Envelope<T> {
  success: boolean;
  data: T;
}

const BASE = "/api/admin/registration-slips";
const money = (n: number, c: string) => `${c} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const when = (iso: string) => new Date(iso).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const STATUS_STYLE: Record<RegistrationSlip["status"], string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-900",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900",
};

/**
 * Slips sent with website course registrations and workshop bookings. Approving one enrols the
 * candidate (creating their LMS login) or confirms their workshop seat, and emails them.
 */
export function RegistrationSlipsPanel() {
  const [status, setStatus] = useState<Status>("PENDING");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [approving, setApproving] = useState<RegistrationSlip | null>(null);
  const [rejecting, setRejecting] = useState<RegistrationSlip | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const qs = new URLSearchParams({ status, page: String(page), limit: "20", ...(query ? { search: query } : {}) });
      const res = await apiRequest<Envelope<ListResult>>(`${BASE}?${qs}`);
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the slips.");
    }
  }, [status, page, query]);
  useEffect(() => {
    load();
  }, [load]);

  const viewFile = async (slip: RegistrationSlip) => {
    // The file needs the admin's token, so it is fetched and shown from memory
    const tab = window.open("about:blank", "_blank");
    try {
      const res = await fetch(`${API_ORIGIN}${BASE}/${slip.slipId}/file`, { headers: { Authorization: `Bearer ${getAuthToken()}` } });
      if (!res.ok) throw new Error("The slip file could not be opened.");
      const url = URL.createObjectURL(await res.blob());
      if (tab) tab.location.href = url;
      else window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      tab?.close();
      setError(err instanceof Error ? err.message : "The slip file could not be opened.");
    }
  };

  const approve = async () => {
    if (!approving) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`${BASE}/${approving.slipId}/approve`, { method: "POST" });
      setNotice(
        approving.kind === "COURSE_REGISTRATION"
          ? `${approving.candidate.fullName} is enrolled. Their login and welcome email were sent.`
          : `${approving.candidate.fullName}'s seat is confirmed. The confirmation and LMS login were emailed.`
      );
      setApproving(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not approve the slip.");
      setApproving(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Registration &amp; workshop slips</h1>
        <p className="mt-1 text-sm text-slate-500">
          Bank slips sent with website course registrations and workshop bookings. Approving a slip enrols the person
          (creating their LMS login if they have none) or confirms their workshop seat, and emails them. Rejecting asks
          them for a new slip.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs dark:border-slate-800 dark:bg-slate-900">
          {(["PENDING", "APPROVED", "REJECTED", "ALL"] as Status[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                status === s ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
              {s === "PENDING" && data ? ` (${data.pendingCount})` : ""}
            </button>
          ))}
        </div>
        <label className="relative ml-auto">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email"
            className="w-64 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </label>
      </div>

      {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
      {error && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      {!data ? (
        <p className="text-sm text-slate-500">Loading slips…</p>
      ) : data.items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          {status === "PENDING" ? "No slips waiting for review." : "No slips here."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {data.items.map((s) => {
            const Icon = s.kind === "WORKSHOP_BOOKING" ? Presentation : GraduationCap;
            return (
              <li key={s.slipId} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900 dark:text-white">{s.candidate.fullName}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${STATUS_STYLE[s.status]}`}>
                        {s.status.charAt(0) + s.status.slice(1).toLowerCase()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {s.candidate.email}
                      {s.candidate.phone && ` · ${s.candidate.phone}`}
                    </p>
                    <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200">
                      <span className="font-semibold">{s.item?.type}:</span> {s.item?.title}
                      {s.item?.detail && (
                        <span className="text-slate-500">
                          {" "}
                          · {s.item.type === "Workshop" ? new Date(s.item.detail).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : s.item.detail}
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Ref <span className="font-mono">{s.item?.reference.slice(0, 8).toUpperCase()}</span> · sent {when(s.uploadedAt)}
                      {s.note && <> · &ldquo;{s.note}&rdquo;</>}
                    </p>
                    {s.status !== "PENDING" && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {s.status === "APPROVED" ? "Approved" : "Rejected"} {s.reviewedAt ? when(s.reviewedAt) : ""}
                        {s.reviewedBy && ` by ${s.reviewedBy.fullName}`}
                        {s.reviewNote && ` · ${s.reviewNote}`}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-900 dark:text-white">{money(s.amount, s.currencyCode)}</p>
                    <div className="mt-2 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => viewFile(s)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {s.mimeType === "application/pdf" ? <FileText className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} View slip
                      </button>
                      {s.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            onClick={() => setRejecting(s)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => setApproving(s)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {data && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-slate-500">
            Page {page} of {data.pagination.totalPages}
          </span>
          <Button size="sm" variant="outline" disabled={page >= data.pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(approving)}
        onClose={() => setApproving(null)}
        onConfirm={approve}
        isLoading={busy}
        title="Approve this slip?"
        message={
          approving
            ? approving.kind === "COURSE_REGISTRATION"
              ? `${approving.candidate.fullName} will be enrolled in ${approving.item?.title} (${money(approving.amount, approving.currencyCode)} recorded as paid by bank transfer) and emailed their LMS login.`
              : `${approving.candidate.fullName} will get the next seat at ${approving.item?.title} and be emailed the confirmation and their LMS login.`
            : ""
        }
        confirmText="Approve"
        variant="primary"
      />

      <RejectModal
        slip={rejecting}
        onClose={() => setRejecting(null)}
        onRejected={async () => {
          setNotice(`The slip was rejected and ${rejecting?.candidate.fullName} was asked for a new one.`);
          setRejecting(null);
          await load();
        }}
      />
    </div>
  );
}

function RejectModal({ slip, onClose, onRejected }: { slip: RegistrationSlip | null; onClose: () => void; onRejected: () => void }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setReason("");
    setError(null);
  }, [slip]);

  const submit = async () => {
    if (!slip) return;
    if (reason.trim().length < 3) return setError("Give a short reason so they know what to fix.");
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`${BASE}/${slip.slipId}/reject`, { method: "POST", body: JSON.stringify({ reason: reason.trim() }) });
      onRejected();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reject the slip.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={Boolean(slip)} onClose={busy ? () => undefined : onClose} title="Reject this slip?" subtitle={slip?.candidate.fullName ?? ""} maxWidth="md">
      <div className="space-y-3">
        <p className="text-sm text-slate-600 dark:text-slate-300">They are emailed this reason and a link to upload a new slip.</p>
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={500}
          placeholder="e.g. The amount on the slip does not match, or the slip is not readable"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={submit} isLoading={busy}>
            Reject slip
          </Button>
        </div>
      </div>
    </Modal>
  );
}

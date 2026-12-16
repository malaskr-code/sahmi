"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminMessageRow } from "@/lib/admin-types";
import {
  AdminError,
  AdminLoading,
  adminGet,
  adminSend,
  formatAdminDate,
  formatAdminNumber,
  useAdminCopy,
} from "./admin-ui";

type MessagesResponse = { messages: AdminMessageRow[]; unread: number };

export function AdminMessages() {
  const { lang, copy } = useAdminCopy();
  const [data, setData] = useState<MessagesResponse>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [busyId, setBusyId] = useState<string>();
  const [reload, setReload] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setData(await adminGet<MessagesResponse>("/api/admin?view=messages"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "serverError");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load, reload]);

  async function act(message: AdminMessageRow, action: "read" | "delete") {
    if (action === "delete" && !window.confirm(copy.messages.confirmDelete.replace("{name}", message.name))) return;
    setBusyId(message.id);
    setError(undefined);
    try {
      await adminSend("PATCH", action === "delete"
        ? { action: "deleteMessage", id: message.id }
        : { action: "setMessageRead", id: message.id, read: !message.read });
      setReload(value => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "serverError");
    } finally {
      setBusyId(undefined);
    }
  }

  if (loading && !data) return <AdminLoading />;
  if (error && !data) return <AdminError error={error} onRetry={() => setReload(value => value + 1)} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[var(--ink)]">{copy.messages.title}</h2>
        <span className="text-sm text-[var(--muted)]">{formatAdminNumber(data?.unread ?? 0, lang)} {copy.messages.unread}</span>
      </div>
      {error && <AdminError error={error} onRetry={() => setReload(value => value + 1)} />}
      {!data?.messages.length ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">{copy.messages.noMessages}</div>
      ) : (
        <div className="space-y-3">
          {data.messages.map(message => (
            <article
              key={message.id}
              className={`rounded-2xl border p-4 ${message.read ? "border-[var(--line)] bg-[var(--surface)]" : "border-[var(--gold-dark)] bg-[var(--surface-muted)]"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold text-[var(--ink)]">
                    <span className="truncate">{message.name}</span>
                    {!message.read && <span className="shrink-0 rounded-full bg-[var(--gold-dark)] px-2 py-0.5 text-[11px] font-semibold text-white">{copy.messages.new}</span>}
                  </p>
                  <a href={`mailto:${message.email}`} dir="ltr" className="mt-1 block break-all text-xs text-[var(--gold-dark)] underline-offset-4 hover:underline">{message.email}</a>
                </div>
                <p className="text-xs text-[var(--muted)]">{formatAdminDate(message.createdAt, lang)}</p>
              </div>
              <p dir="auto" className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--ink)]">{message.message}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === message.id}
                  onClick={() => void act(message, "read")}
                  className="min-h-10 rounded-xl border border-[var(--line)] px-3 text-xs font-semibold text-[var(--ink)] disabled:opacity-50"
                >
                  {message.read ? copy.messages.markUnread : copy.messages.markRead}
                </button>
                <button
                  type="button"
                  disabled={busyId === message.id}
                  onClick={() => void act(message, "delete")}
                  className="min-h-10 rounded-xl border border-red-300 px-3 text-xs font-semibold text-red-700 disabled:opacity-50 dark:border-red-800 dark:text-red-300"
                >
                  {copy.messages.delete}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

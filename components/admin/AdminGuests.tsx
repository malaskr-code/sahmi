"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminGuestRow } from "@/lib/admin-types";
import { AdminError, AdminLoading, adminGet, formatAdminDate, formatAdminNumber, useAdminCopy } from "./admin-ui";

type GuestsResponse = { guests: AdminGuestRow[]; total: number; page: number; pageCount: number };

export function AdminGuests() {
  const { lang, copy } = useAdminCopy();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<GuestsResponse>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [reload, setReload] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setData(await adminGet<GuestsResponse>(`/api/admin?view=guests&page=${page}`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "serverError");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { void load(); }, [load, reload]);

  if (loading && !data) return <AdminLoading />;
  if (error && !data) return <AdminError error={error} onRetry={() => setReload(value => value + 1)} />;

  const date = (value: string | null) => value ? formatAdminDate(value, lang) : "—";
  const phone = (value: string) => <a href={`tel:${value}`} dir="ltr" className="hover:text-[var(--gold-dark)] hover:underline">{value}</a>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[var(--ink)]">{copy.guests.title}</h2>
        <span className="text-sm text-[var(--muted)]">{formatAdminNumber(data?.total ?? 0, lang)}</span>
      </div>
      {error && <AdminError error={error} onRetry={() => setReload(value => value + 1)} />}
      {loading ? <AdminLoading /> : !data?.guests.length ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">{copy.guests.noGuests}</div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] md:block">
            <table className="w-full min-w-[700px] border-collapse text-start">
              <thead className="bg-[var(--surface-muted)] text-xs text-[var(--muted)]">
                <tr>
                  {[copy.guests.name, copy.guests.phone, copy.guests.orders, copy.guests.firstOrder, copy.guests.lastOrder].map(label => <th key={label} className="px-4 py-3 text-start font-semibold">{label}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.guests.map(guest => (
                  <tr key={guest.id} className="border-t border-[var(--line)] text-sm text-[var(--ink)]">
                    <td className="px-4 py-3 font-medium">{guest.name}</td>
                    <td className="whitespace-nowrap px-4 py-3">{phone(guest.phone)}</td>
                    <td className="px-4 py-3">{formatAdminNumber(guest.orders, lang)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{date(guest.firstOrderAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{date(guest.lastOrderAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-3 md:hidden">
            {data.guests.map(guest => (
              <article key={guest.id} className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <p className="truncate font-semibold text-[var(--ink)]">{guest.name}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">{phone(guest.phone)}</p>
                <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
                  <div><dt className="text-xs text-[var(--muted)]">{copy.guests.orders}</dt><dd className="mt-1">{formatAdminNumber(guest.orders, lang)}</dd></div>
                  <div><dt className="text-xs text-[var(--muted)]">{copy.guests.firstOrder}</dt><dd className="mt-1">{date(guest.firstOrderAt)}</dd></div>
                  <div><dt className="text-xs text-[var(--muted)]">{copy.guests.lastOrder}</dt><dd className="mt-1">{date(guest.lastOrderAt)}</dd></div>
                </dl>
              </article>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm">
            <button type="button" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="min-h-10 rounded-xl border border-[var(--line)] px-4 disabled:opacity-45">{copy.common.previous}</button>
            <span className="text-[var(--muted)]">{copy.common.page} {formatAdminNumber(data.page, lang)} {copy.common.of} {formatAdminNumber(data.pageCount, lang)}</span>
            <button type="button" disabled={page >= data.pageCount} onClick={() => setPage(value => Math.min(data.pageCount, value + 1))} className="min-h-10 rounded-xl border border-[var(--line)] px-4 disabled:opacity-45">{copy.common.next}</button>
          </div>
        </>
      )}
    </div>
  );
}

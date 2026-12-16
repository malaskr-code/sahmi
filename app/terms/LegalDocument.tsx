"use client";

import Link from "next/link";
import { Mail } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  legalDocs,
  type LegalBlock,
  type LegalDocId,
} from "@/data/legal";

const ORDER: LegalDocId[] = ["terms", "privacy", "refunds"];

/** Shared long-form layout for /terms, /privacy and /refunds. */
export function LegalDocument({ doc }: { doc: LegalDocId }) {
  const { t, lang } = useStore();
  const content = legalDocs[lang][doc];
  const labels = t.legal;
  const number = (i: number) => String(i + 1).padStart(2, "0");

  return (
    <div className="page-shell legal-page">
      <div className="py-12 md:py-16 lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
        <aside className="hidden lg:block">
          <nav aria-label={labels.onThisPage} className="legal-toc sticky top-24 pt-2">
            <p className="text-xs font-medium text-[var(--muted)]">{labels.onThisPage}</p>
            <ol className="mt-3 grid gap-1 text-sm">
              {content.sections.map((section, i) => (
                <li key={section.heading}>
                  <a
                    href={`#section-${i + 1}`}
                    className="flex gap-2 rounded-md py-1 text-[var(--muted)] transition-colors hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold-dark)]"
                  >
                    <span className="tabular-nums text-[var(--gold-dark)]">{number(i)}</span>
                    <span>{section.heading}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="max-w-[68ch]">
          <header className="border-b border-[var(--line)] pb-8">
            <h1 className="font-display text-4xl font-semibold leading-tight md:text-5xl">{content.title}</h1>
            <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--muted)]">
              <span>
                {labels.lastUpdated}: <span className="tabular-nums">{LEGAL_LAST_UPDATED[lang]}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{labels.draft}</span>
            </p>
            <p className="legal-lead mt-6 text-lg text-[var(--ink)]">{content.intro}</p>
          </header>

          <nav aria-label={labels.onThisPage} className="legal-toc mt-8 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-5 lg:hidden">
            <p className="text-xs font-medium text-[var(--muted)]">{labels.onThisPage}</p>
            <ol className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              {content.sections.map((section, i) => (
                <li key={section.heading}>
                  <a href={`#section-${i + 1}`} className="flex min-h-8 items-center gap-2 text-[var(--muted)] hover:text-[var(--ink)]">
                    <span className="tabular-nums text-[var(--gold-dark)]">{number(i)}</span>
                    <span>{section.heading}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="legal-body">
            {content.sections.map((section, i) => (
              <section key={section.heading} id={`section-${i + 1}`} aria-labelledby={`section-${i + 1}-title`} className="scroll-mt-28 pt-10">
                <h2 id={`section-${i + 1}-title`} className="flex items-baseline gap-3 text-xl font-semibold text-[var(--ink)] md:text-2xl">
                  <span className="text-sm font-medium tabular-nums text-[var(--gold-dark)]">{number(i)}</span>
                  <span className="font-display">{section.heading}</span>
                </h2>
                <div className="mt-4 grid gap-4">
                  {section.body.map((block: LegalBlock, j) =>
                    typeof block === "string" ? (
                      <p key={j}>{block}</p>
                    ) : (
                      <ul key={j} className="grid gap-2 ps-5">
                        {block.map(item => (
                          <li key={item} className="list-disc marker:text-[var(--gold-dark)]">{item}</li>
                        ))}
                      </ul>
                    ),
                  )}
                </div>
              </section>
            ))}
          </div>

          <aside className="mt-12 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-6">
            <h2 className="text-base font-semibold">{labels.questions}</h2>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <Mail size={16} aria-hidden="true" className="text-[var(--gold-dark)]" />
              <span className="sr-only">{labels.emailUs}: </span>
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} dir="ltr" className="font-medium underline-offset-4 hover:text-[var(--gold-dark)] hover:underline">{LEGAL_CONTACT_EMAIL}</a>
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">{labels.contactForm}</p>
          </aside>

          <nav aria-label={labels.related} className="legal-related mt-8 text-sm">
            <p className="text-xs font-medium text-[var(--muted)]">{labels.related}</p>
            <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
              {ORDER.filter(id => id !== doc).map(id => (
                <li key={id}>
                  <Link
                    href={`/${id}`}
                    className="inline-flex min-h-10 items-center text-[var(--gold-dark)] underline decoration-[var(--line)] underline-offset-4 transition-colors hover:decoration-[var(--gold-dark)]"
                  >
                    {legalDocs[lang][id].title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </article>
      </div>
    </div>
  );
}

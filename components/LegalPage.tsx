import type { ReactNode } from "react";
import { PageIntro } from "@/components/PageIntro";
import { RichText } from "@/components/RichText";
import { companyLines } from "@/lib/cms";
import type { PrivacyPage, TermsPage } from "@/lib/types";

/** "06/12/2026", in Saigon time */
const dayOf = (iso: string) =>
  new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));

/**
 * A legal page as written in the CMS (privacy policy, terms of use): the text, then the
 * academy's registered details when they are filled in, then anything the page adds (the data
 * request form on the privacy policy).
 */
export function LegalPage({
  page,
  updatedLabel,
  company,
  children,
}: {
  page: PrivacyPage | TermsPage;
  updatedLabel: string;
  company: PrivacyPage["company"];
  children?: ReactNode;
}) {
  const lines = companyLines(company);
  return (
    <>
      <PageIntro intro={page.intro} />
      <article className="news-body privacy-body">
        {page.updatedOn ? (
          <p className="label privacy-updated">
            {updatedLabel} <time dateTime={page.updatedOn}>{dayOf(page.updatedOn)}</time>
          </p>
        ) : null}
        <RichText content={page.content ?? null} className="prose" />
        {lines.length ? (
          <section className="legal-company" aria-label={company?.title?.trim() || undefined}>
            {company?.title?.trim() ? <h2>{company.title}</h2> : null}
            <dl>
              {lines.map((line) => (
                <div key={line.label + line.value}>
                  {line.label ? <dt>{line.label}</dt> : null}
                  <dd>{line.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
      </article>
      {children}
    </>
  );
}

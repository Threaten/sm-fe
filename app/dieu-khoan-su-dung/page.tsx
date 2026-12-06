import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/LegalPage";
import { getPrivacyPage, getTermsPage, hasTermsPage, TERMS_PATH } from "@/lib/cms";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getTermsPage();
  return pageMetadata(TERMS_PATH, page.seo, { title: page.intro.title || "Điều Khoản Sử Dụng", description: page.intro.copy });
}

export default async function TermsOfUsePage() {
  const [page, privacy] = await Promise.all([getTermsPage(), getPrivacyPage()]);
  if (!hasTermsPage(page)) notFound();
  return <LegalPage page={page} updatedLabel={privacy.links.updatedLabel} company={privacy.company} />;
}

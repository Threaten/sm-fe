import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DataRequestForm } from "@/components/DataRequestForm";
import { LegalPage } from "@/components/LegalPage";
import { getPrivacyPage, hasPrivacyPage, PRIVACY_PATH } from "@/lib/cms";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPrivacyPage();
  return pageMetadata(PRIVACY_PATH, page.seo, {
    title: page.intro.title || "Chính Sách Bảo Vệ Dữ Liệu Cá Nhân",
    description: page.intro.copy,
  });
}

export default async function PrivacyPolicyPage() {
  const page = await getPrivacyPage();
  if (!hasPrivacyPage(page)) notFound();
  return (
    <LegalPage page={page} updatedLabel={page.links.updatedLabel} company={page.company}>
      {page.requestForm?.title?.trim() ? <DataRequestForm text={page.requestForm} /> : null}
    </LegalPage>
  );
}

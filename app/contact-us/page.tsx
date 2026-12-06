import type { Metadata } from "next";
import { PageIntro } from "@/components/PageIntro";
import { getContactPage, getCourses, getCoursesPage, getPrivacyPage, getSiteSettings, hasPrivacyPage, pageNumber, PRIVACY_PATH } from "@/lib/cms";
import { pageMetadata } from "@/lib/seo";
import { ContactDetails } from "./_components/ContactDetails";
import { ContactForm } from "./_components/ContactForm";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getContactPage();
  return pageMetadata("/contact-us", page.seo, { title: "Liên Hệ", description: page.intro.copy });
}

export default async function ContactPage() {
  const [courses, page, settings, coursesPage, privacyPage] = await Promise.all([
    getCourses(),
    getContactPage(),
    getSiteSettings(),
    getCoursesPage(),
    getPrivacyPage(),
  ]);
  const privacy =
    hasPrivacyPage(privacyPage) && privacyPage.links.consent.trim()
      ? { consent: privacyPage.links.consent, linkLabel: privacyPage.links.linkLabel, href: PRIVACY_PATH }
      : null;

  return (
    <>
      <PageIntro intro={page.intro} number={pageNumber(settings.navigation, "/contact-us")} />
      <ContactDetails panels={page.panels} contact={settings.contact} />
      <ContactForm courses={courses} content={page.form} labels={coursesPage.detail} privacy={privacy} />
    </>
  );
}

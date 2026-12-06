import type { Metadata, Viewport } from "next";
import { preconnect } from "react-dom";
import { EntryPopup } from "@/components/EntryPopup";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { backendUrl } from "@/lib/backend";
import {
  companyLines,
  getEntryPopup,
  getPrivacyPage,
  getSiteSettings,
  getTermsPage,
  hasPrivacyPage,
  hasTermsPage,
  PRIVACY_PATH,
  TERMS_PATH,
} from "@/lib/cms";
import { APPLE_ICON_SIZE, ICON_SIZES } from "@/lib/icons";
import { organization, website } from "@/lib/structuredData";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getSiteSettings();
  const keywords = seo.keywords?.split(/[,\n]/).map((word) => word.trim()).filter(Boolean);
  return {
    metadataBase: seo.siteUrl ? new URL(seo.siteUrl) : undefined,
    applicationName: seo.siteName,
    title: { default: seo.siteName, template: `%s | ${seo.siteName}` },
    description: seo.description,
    keywords: keywords?.length ? keywords : undefined,
    // Generated from Site settings → Brand → Browser icon and served from this site at fixed
    // addresses (app/favicon.ico, app/icons), so a new upload never changes the URLs Google knows.
    icons: seo.favicon
      ? {
          icon: [
            { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
            ...ICON_SIZES.map((size) => ({ url: `/icons/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
          ],
          apple: { url: "/icons/apple-touch-icon.png", sizes: `${APPLE_ICON_SIZE}x${APPLE_ICON_SIZE}` },
        }
      : undefined,
    robots: seo.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: seo.siteName,
      description: seo.description,
      images: seo.shareImage.url ? [{ url: seo.shareImage.url, alt: seo.shareImage.alt }] : undefined,
    },
    twitter: { card: "summary_large_image" },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { theme } = await getSiteSettings();
  return { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: theme.white };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [settings, popup, privacy, terms] = await Promise.all([
    getSiteSettings(),
    getEntryPopup(),
    getPrivacyPage(),
    getTermsPage(),
  ]);
  const legalLinks = [
    ...(hasPrivacyPage(privacy) ? [{ href: PRIVACY_PATH, label: privacy.links.linkLabel || privacy.intro.title }] : []),
    ...(hasTermsPage(terms) ? [{ href: TERMS_PATH, label: terms.linkLabel || terms.intro.title }] : []),
  ];
  const { theme, seo } = settings;
  // Videos stream straight from the CMS: open that connection early so the first one starts sooner.
  if (backendUrl) preconnect(backendUrl);

  return (
    <html
      lang="vi"
      style={
        {
          "--white": theme.white,
          "--black": theme.black,
          "--red": theme.red,
        } as React.CSSProperties
      }
    >
      <body>
        {seo.siteUrl && !seo.noIndex ? (
          <JsonLd items={[organization(settings, seo.siteUrl), website(settings, seo.siteUrl)]} />
        ) : null}
        <a className="skip-link" href="#main-content">
          Chuyển đến nội dung chính
        </a>
        <SiteHeader
          announcementBar={settings.announcementBar}
          navigation={settings.navigation}
          cta={settings.headerCta}
          logo={settings.logo.image}
        />
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter settings={settings} legalLinks={legalLinks} company={companyLines(privacy.company)} />
        <EntryPopup content={popup} />
      </body>
    </html>
  );
}

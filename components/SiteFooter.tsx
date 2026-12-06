import Link from "next/link";
import type { SiteSettings } from "@/lib/types";
import { BrandMark } from "./BrandMark";
import { Lines } from "./Lines";
import { SocialLinks } from "./SocialLinks";

export function SiteFooter({
  settings,
  legalLinks = [],
  company = [],
}: {
  settings: SiteSettings;
  /** The privacy policy and terms of use, once written in the CMS */
  legalLinks?: { href: string; label: string }[];
  /** The academy's registered details, once filled in */
  company?: { label: string; value: string }[];
}) {
  const { footer, contact, socialLinks, navigation, headerCta, logo } = settings;

  return (
    <footer className="site-footer">
      <div className="footer-call">
        <p className="label">{footer.tagline}</p>
        <h2>{footer.headline}</h2>
        <Link className="footer-cta" href={headerCta.href}>
          <span>{footer.ctaLabel}</span>
        </Link>
      </div>
      <div className="footer-grid">
        <div>
          <p className="label">{footer.addressLabel}</p>
          <p>
            <Lines text={contact.address} />
          </p>
          {contact.hours ? (
            <>
              <p className="label footer-hours-label">{footer.hoursLabel}</p>
              <p>
                <Lines text={contact.hours} />
              </p>
            </>
          ) : null}
        </div>
        <div>
          <p className="label">{footer.contactLabel}</p>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          <a href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>
          <SocialLinks links={socialLinks} className="footer-social" icons />
        </div>
        <nav aria-label="Footer navigation">
          <p className="label">{footer.linksLabel}</p>
          {navigation.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="footer-base">
        <BrandMark logo={logo.imageOnDark ?? logo.image} inverse />
        <p>
          {footer.copyright}
          {legalLinks.map((link) => (
            <Link key={link.href} className="footer-privacy" href={link.href}>
              {link.label}
            </Link>
          ))}
        </p>
      </div>
      {company.length ? (
        <p className="footer-company">
          {company.map((line) => (line.label ? `${line.label}: ${line.value}` : line.value)).join(" · ")}
        </p>
      ) : null}
    </footer>
  );
}

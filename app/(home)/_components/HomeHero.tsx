import { CmsImage } from "@/components/CmsImage";
import { ArrowLink } from "@/components/ArrowLink";
import { Lines } from "@/components/Lines";
import { Starburst } from "@/components/Starburst";
import type { HomePage } from "@/lib/types";

export function HomeHero({ content }: { content: HomePage["hero"] }) {
  return (
    <section className="home-hero">
      <div className="hero-kicker label">
        {/* The page's one h1 for search engines: the Vietnamese line (Home page → Hero → Kicker left),
            not the English slogan below, which is styled display text. */}
        <h1>{content.kickerLeft}</h1>
        <span>{content.kickerRight}</span>
      </div>
      <p className="hero-title">
        <span className="hero-line">{content.titleLineOne}</span>
        <span className="hero-line hero-line-big">
          {content.titleWord} <em>{content.titleEmphasis}</em>
        </span>
        <span className="hero-line">{content.titleLineThree}</span>
      </p>
      <div className="hero-stage">
        <figure className="hero-photo hero-photo-left tape">
          <CmsImage image={content.imageLeft} sizes="(max-width: 820px) 50vw, 25vw" priority />
        </figure>
        <figure className="hero-photo hero-photo-right tape">
          <CmsImage image={content.imageRight} sizes="(max-width: 820px) 55vw, 28vw" priority />
        </figure>
        <Starburst text={content.burst} className="hero-burst" />
      </div>
      <div className="hero-foot">
        <p className="hero-summary">{content.summary}</p>
        <ArrowLink href="/courses" tone="red">
          {content.buttonLabel}
        </ArrowLink>
        <p className="hero-note">
          <Lines text={content.note} />
        </p>
      </div>
    </section>
  );
}

import { CmsImage } from "@/components/CmsImage";
import { Starburst } from "@/components/Starburst";
import type { AboutPage } from "@/lib/types";

export function StoryCollage({ content }: { content: AboutPage["story"] }) {
  return (
    <section className="story">
      <div className="story-lead">
        <p className="label">{content.eyebrow}</p>
        <h2>{content.title}</h2>
        <p>{content.copy}</p>
      </div>
      <figure className="story-photo story-photo-one tape">
        <CmsImage image={content.imageOne} sizes="(max-width: 820px) 100vw, 50vw" />
        <figcaption>{content.imageOneCaption}</figcaption>
      </figure>
      <figure className="story-photo story-photo-two tape">
        <CmsImage image={content.imageTwo} sizes="(max-width: 820px) 100vw, 50vw" />
      </figure>
      <Starburst text={content.stamp} className="story-burst" />
    </section>
  );
}

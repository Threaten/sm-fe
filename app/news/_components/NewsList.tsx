import { CmsImage } from "@/components/CmsImage";
import Link from "next/link";
import { formatDate } from "@/lib/date";
import type { Accent, NewsPost } from "@/lib/types";

const other = (accent: Accent): Accent => (accent === "red" ? "black" : "red");

/**
 * Posts newest first: the lead gets a full accent block, the rest are rows in the index.
 * The lead is the post marked "Featured post" in the CMS, or else the newest.
 */
export function NewsList({
  posts,
  readMoreLabel,
  emptyLabel,
  featuredLabel,
  feature = true,
}: {
  posts: NewsPost[];
  readMoreLabel: string;
  emptyLabel?: string;
  featuredLabel?: string;
  feature?: boolean;
}) {
  if (!posts.length) return emptyLabel ? <p className="news-empty">{emptyLabel}</p> : null;
  const featured = feature ? posts.find((post) => post.featured) : undefined;
  const lead = feature ? (featured ?? posts[0]) : null;
  const rest = lead ? posts.filter((post) => post !== lead) : posts;
  // Taking an older post out of the list breaks the red/black alternation: the rows re-alternate after the lead.
  const pulled = Boolean(featured && featured !== posts[0]);
  const accentOf = (post: NewsPost, index: number): Accent =>
    pulled && lead ? (index % 2 === 0 ? other(lead.accent) : lead.accent) : post.accent;

  return (
    <section className="news">
      {lead ? (
        <article className={`news-lead accent-${lead.accent}${featured ? " news-lead-featured" : ""}`}>
          {featured && featuredLabel ? (
            <span className="news-featured-sticker" aria-hidden="true">
              {featuredLabel}
            </span>
          ) : null}
          <figure className="tape news-lead-image">
            <CmsImage image={lead.image} sizes="(max-width: 820px) 100vw, 50vw" priority />
          </figure>
          <div className="news-lead-copy">
            <div className="news-lead-meta">
              <time className="label" dateTime={lead.publishedAt}>
                {formatDate(lead.publishedAt)}
              </time>
            </div>
            <h2>
              <Link href={`/news/${lead.slug}`}>{lead.title}</Link>
            </h2>
            <p>{lead.excerpt}</p>
            <Link className="catalog-link" href={`/news/${lead.slug}`} aria-hidden="true" tabIndex={-1}>
              {readMoreLabel}
            </Link>
          </div>
        </article>
      ) : null}
      {rest.length ? (
        <ol className="news-index">
          {rest.map((post, index) => (
            <li key={post.slug} className={`accent-${accentOf(post, index)}`}>
              <Link href={`/news/${post.slug}`}>
                <time className="label" dateTime={post.publishedAt}>
                  {formatDate(post.publishedAt)}
                </time>
                <CmsImage image={post.image} sizes="(max-width: 820px) 100vw, 33vw" />
                <div className="news-index-copy">
                  <h3>{post.title}</h3>
                  <p>{post.excerpt}</p>
                </div>
                <span className="news-index-more">{readMoreLabel}</span>
              </Link>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}

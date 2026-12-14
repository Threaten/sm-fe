import { CmsImage, cmsImageUrl } from "@/components/CmsImage";
import Link from "next/link";
import type { ReactNode } from "react";
import type { RichText as RichTextValue, RichTextNode } from "@/lib/types";
import { TEXT_COLORS } from "@/lib/textColors";
import { videoSrc } from "@/lib/video";

/* Lexical stores text styles as bit flags. */
const BOLD = 1;
const ITALIC = 2;
const STRIKETHROUGH = 4;
const UNDERLINE = 8;

/** Website paths for documents an editor links to inside the CMS. */
const DOCUMENT_PATHS: Record<string, string> = { news: "/news", courses: "/courses", staff: "/staffs" };
/** Documents without a page of their own: the link opens their list page */
const LIST_PAGES: Record<string, string> = { services: "/services" };

function linkHref(fields: RichTextNode["fields"]) {
  // A typed address, or a page of the site picked from the list
  if (fields?.linkType !== "internal") {
    // The picked page wins: an address left at the editor's default "https://" goes nowhere
    const page = (fields as { page?: string } | undefined)?.page;
    return page || (fields?.url && fields.url !== "https://" ? fields.url : "#");
  }
  const doc = fields.doc;
  const slug = doc?.value && typeof doc.value === "object" ? (doc.value as { slug?: string }).slug : undefined;
  if (doc?.relationTo && LIST_PAGES[doc.relationTo]) return LIST_PAGES[doc.relationTo];
  const base = doc?.relationTo ? DOCUMENT_PATHS[doc.relationTo] : undefined;
  return base && slug ? `${base}/${slug}` : "#";
}

function renderText(node: RichTextNode, key: number) {
  const format = typeof node.format === "number" ? node.format : 0;
  let text: ReactNode = node.text ?? "";
  if (format & BOLD) text = <strong>{text}</strong>;
  if (format & ITALIC) text = <em>{text}</em>;
  if (format & STRIKETHROUGH) text = <s>{text}</s>;
  if (format & UNDERLINE) text = <u>{text}</u>;
  // Colour picked in the editor (only the key is stored)
  const color = node.$?.color ? TEXT_COLORS[node.$.color] : undefined;
  return (
    <span key={key} style={color ? { color } : undefined}>
      {text}
    </span>
  );
}

function renderNodes(nodes: RichTextNode[] = []): ReactNode[] {
  return nodes.map((node, key) => {
    const children = renderNodes(node.children);
    switch (node.type) {
      case "text":
        return renderText(node, key);
      case "linebreak":
        return <br key={key} />;
      case "tab":
        return " ";
      case "paragraph":
        return children.length ? <p key={key}>{children}</p> : null;
      case "heading": {
        // The page title is the only h1.
        const Tag = (node.tag === "h1" ? "h2" : node.tag ?? "h2") as "h2" | "h3" | "h4" | "h5" | "h6";
        return <Tag key={key}>{children}</Tag>;
      }
      case "list":
        return node.listType === "number" ? <ol key={key}>{children}</ol> : <ul key={key}>{children}</ul>;
      case "listitem":
        return <li key={key}>{children}</li>;
      case "quote":
        return <blockquote key={key}>{children}</blockquote>;
      case "horizontalrule":
        return <hr key={key} />;
      case "upload":
        if (node.video) {
          const caption = node.fields?.caption;
          return (
            <figure key={key} className="rich-video">
              {/* Native player: keyboard and screen-reader accessible, works on every device. */}
              <video
                controls
                playsInline
                preload="metadata"
                poster={cmsImageUrl(node.video.poster, 1080)}
                aria-label={node.video.title || undefined}
              >
                {/* .mov files are usually H.264 too; letting the browser try beats skipping them by type. */}
                <source
                  src={videoSrc(node.video.url, Boolean(node.video.poster?.url))}
                  {...(node.video.mimeType && node.video.mimeType !== "video/quicktime"
                    ? { type: node.video.mimeType }
                    : {})}
                />
              </video>
              {caption ? <figcaption>{caption}</figcaption> : null}
            </figure>
          );
        }
        return node.image ? (
          <figure key={key}>
            <CmsImage image={node.image} sizes="(max-width: 760px) 100vw, 704px" />
          </figure>
        ) : null;
      case "link":
      case "autolink": {
        const href = linkHref(node.fields);
        return href.startsWith("/") ? (
          <Link key={key} href={href}>
            {children}
          </Link>
        ) : (
          <a key={key} href={href} {...(node.fields?.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {children}
          </a>
        );
      }
      default:
        return children.length ? <span key={key}>{children}</span> : null;
    }
  });
}

/** Renders a Payload Lexical field. Only the editor tools enabled in sm-be/src/collections/News.ts are handled (images and videos included). */
export function RichText({ content, className }: { content: RichTextValue | undefined; className?: string }) {
  if (!content?.root) return null;
  return <div className={className}>{renderNodes(content.root.children)}</div>;
}

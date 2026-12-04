import { getImageProps } from "next/image";
import { imageHosts } from "@/lib/backend";
import type { Image } from "@/lib/types";

/** Only CMS uploads with known dimensions go through the optimiser; anything else stays a plain image. */
function optimizable(image: Image) {
  if (!image.width || !image.height || /\.(svg|gif)(\?|$)/i.test(image.url)) return false;
  try {
    const { hostname } = new URL(image.url);
    // Next.js refuses to optimise images from local/private addresses; those stay plain images.
    const local = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|0\.0\.0\.0)/.test(hostname);
    return !local && imageHosts.includes(hostname);
  } catch {
    return false;
  }
}

/**
 * A CMS image, resized for the screen and served as WebP from this site (next.config.ts `images`).
 * Renders a plain <img>, so the existing CSS applies unchanged.
 *
 * `sizes` says how wide the image shows, so phones download a phone-sized file.
 * `priority` is for the main image at the top of a page: fetched first instead of lazily.
 */
export function CmsImage({
  image,
  sizes,
  alt = image.alt,
  priority = false,
  className,
}: {
  image: Image;
  sizes: string;
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  const loading = priority ? "eager" : "lazy";
  const fetchPriority = priority ? "high" : undefined;

  if (!optimizable(image)) {
    return (
      <img className={className} src={image.url} alt={alt} loading={loading} fetchPriority={fetchPriority} decoding="async" />
    );
  }

  // No preload link: it would also fire when other pages prefetch this one, downloading images nobody sees.
  const { props } = getImageProps({
    src: image.url,
    width: image.width!,
    height: image.height!,
    sizes,
    alt,
    loading,
    fetchPriority,
    className,
  });
  return <img {...props} />;
}

/** A single resized URL, for places that take a URL rather than an <img> (video posters). */
export function cmsImageUrl(image: Image | null | undefined, width: number) {
  if (!image?.url) return undefined;
  if (!optimizable(image)) return image.url;
  return getImageProps({ src: image.url, width: image.width!, height: image.height!, sizes: `${width}px`, alt: "" }).props.src;
}

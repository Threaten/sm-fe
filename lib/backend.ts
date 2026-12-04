const configuredBackendUrl =
  process.env.PAYLOAD_URL ?? process.env.NEXT_PUBLIC_PAYLOAD_URL;

export const backendUrl = (
  configuredBackendUrl ??
  (process.env.NODE_ENV === "development" ? "http://admin.skillandmix.com" : "")
).replace(/\/$/, "");

/**
 * Hosts whose images go through Next.js image optimisation (resized per screen, WebP, cached on
 * the website server). Used by next.config.ts `images.remotePatterns` and by components/CmsImage.tsx,
 * so an image is only sent to the optimiser when the optimiser will accept it.
 */
export const imageHosts = [
  ...new Set(
    [backendUrl, "https://admin.skillandmix.com"].flatMap((url) => {
      try {
        return url ? [new URL(url).hostname] : [];
      } catch {
        return [];
      }
    }),
  ),
];

/**
 * Text colour chosen in the CMS editor (sm-be src/fields/textColors.ts), stored as the text's
 * style: "color: #1f4f8f", or "color: var(--text-brand, #661410)" for the brand red (--text-brand
 * is set in globals.css). Only these two shapes are drawn: anything else pasted in is ignored.
 */
const COLOR = /(?:^|;)\s*color:\s*(#[0-9a-f]{3,8}|var\(--text-brand,\s*#[0-9a-f]{3,8}\))\s*(?:;|$)/i;

export const textColor = (style: unknown): string | undefined => {
  const color = typeof style === "string" ? style.match(COLOR)?.[1] : undefined;
  // The brand colour is drawn with the site's own variable (the build may drop an unused --text-brand)
  return color?.startsWith("var(") ? "var(--accent)" : color;
};

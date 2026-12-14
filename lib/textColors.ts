/**
 * Text colours picked in the CMS editor (sm-be src/fields/textColors.ts: keep the keys in step).
 * The CMS stores only the key; "brand" follows the brand colour set in the CMS.
 */
export const TEXT_COLORS: Record<string, string> = {
  brand: "var(--accent)",
  ink: "var(--black)",
  grey: "color-mix(in oklch, var(--black), var(--white) 40%)",
  green: "#2f6b3a",
  blue: "#1f4f8f",
  gold: "#9a6700",
};

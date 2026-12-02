/**
 * Video source for a player without a poster image. With `#t=0.1` browsers load and show the first
 * frame before playback (Safari and iOS otherwise show an empty box with preload="metadata").
 */
export function videoSrc(url: string, hasPoster: boolean) {
  return hasPoster || url.includes("#") ? url : `${url}#t=0.1`;
}

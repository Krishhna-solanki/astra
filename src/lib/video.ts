/** Helpers for video links. Works on server and client. */

/** Extract the 11-character id from YouTube watch / short / embed / youtu.be URLs. */
export function youTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return clean(u.pathname.slice(1));
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") return clean(u.searchParams.get("v"));
      const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/);
      if (m) return clean(m[1]);
    }
  } catch {
    /* not a URL */
  }
  return null;
}

function clean(id: string | null | undefined) {
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

export function youTubeThumbnail(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

/** Privacy-enhanced embed URL (no cookies until the reader presses play). */
export function youTubeEmbedUrl(id: string) {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
}

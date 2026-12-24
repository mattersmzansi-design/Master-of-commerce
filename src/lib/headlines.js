// Business headlines from /api/headlines (our serverless function, which reads the news feeds).

export async function loadHeadlines() {
  try {
    const r = await fetch("/api/headlines");
    return r.ok ? (await r.json()).headlines || [] : [];
  } catch {
    return [];
  }
}

export function timeAgo(iso) {
  const min = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} hour${h === 1 ? "" : "s"} ago` : h < 48 ? "yesterday" : `${Math.round(h / 24)} days ago`;
}

/** "Bloomberg Markets · 2 hours ago" plus who else carries it. */
export const credit = (h) => `${h.source} · ${timeAgo(h.publishedAt)}`;

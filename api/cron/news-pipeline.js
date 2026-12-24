/* global process */
// Vercel cron entry — runs once a day (see vercel.json).
//
// Pipeline:
//   1. Fetch all RSS feeds in parallel
//   2. Store new headlines in Supabase (dedup by url)
//   3. Pull last-24h headlines, ask Claude Haiku to cluster them by topic
//   4. For each cluster where ≥4 of the sources covered the story AND
//      we haven't already acted on this topic → draft + email the owner
//
// Protected by CRON_SECRET: Vercel's cron trigger sends it in the header,
// so no outsider can hit this endpoint and burn through API credits.

import { SOURCES } from "../_news/sources.js";
import { fetchAllFeeds } from "../_news/rss.js";
import {
  upsertNewsItems, recentNewsItems, topicAlreadySeen,
  insertHotTopic, insertDraft, markHotTopicStatus,
} from "../_news/db.js";
import { clusterHeadlines } from "../_news/cluster.js";
import { draftArticle } from "../_news/draft.js";
import { sendDraftEmail } from "../_news/email.js";

const MIN_SOURCES = parseInt(process.env.NEWS_HOT_THRESHOLD || "4", 10);
const LOOKBACK_HOURS = parseInt(process.env.NEWS_LOOKBACK_HOURS || "24", 10);
const MAX_DRAFTS_PER_RUN = parseInt(process.env.NEWS_MAX_DRAFTS_PER_RUN || "3", 10);

export default async function handler(req, res) {
  // Auth: Vercel cron sends a bearer header with CRON_SECRET. Also allow a
  // ?secret= query param so you can trigger it manually from a browser.
  // No secret set means nobody gets in: an open door here lets strangers spend the AI credit.
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.authorization || "";
  const qsec = new URL(req.url, "http://x").searchParams.get("secret");
  if (!secret || (auth !== `Bearer ${secret}` && qsec !== secret)) {
    if (!secret) console.error("news-pipeline: CRON_SECRET isn't set in Vercel, so the pipeline is locked and can't run.");
    res.statusCode = 401;
    res.end("unauthorized");
    return;
  }

  const log = [];
  const info = m => { log.push(m); console.log(m); };

  try {
    // 1 + 2: fetch + store
    info(`Fetching ${SOURCES.length} feeds…`);
    const { items, errors } = await fetchAllFeeds(SOURCES);
    info(`  → got ${items.length} items (${errors.length} feed errors)`);
    errors.forEach(e => info(`    ⚠ ${e}`));

    const inserted = await upsertNewsItems(items);
    info(`  → ${inserted} new rows written to news_items`);

    // 3: cluster
    const recent = await recentNewsItems(LOOKBACK_HOURS);
    info(`Clustering ${recent.length} headlines from last ${LOOKBACK_HOURS}h…`);
    const clusters = await clusterHeadlines(recent);
    info(`  → Claude returned ${clusters.length} cluster(s)`);

    // 4: hot topics → drafts
    let draftsMade = 0;
    const hot = [];
    for (const c of clusters) {
      if (draftsMade >= MAX_DRAFTS_PER_RUN) break;

      const members = recent.filter(r => c.headline_ids.includes(r.id));
      const uniqueSources = [...new Set(members.map(m => m.source))];
      if (uniqueSources.length < MIN_SOURCES) continue;

      if (await topicAlreadySeen(c.fingerprint)) {
        info(`  skip "${c.topic_label}" — already drafted before`);
        continue;
      }

      info(`🔥 "${c.topic_label}" — ${uniqueSources.length} sources`);
      const topic = await insertHotTopic({
        topic_label: c.topic_label,
        fingerprint: c.fingerprint,
        source_count: uniqueSources.length,
        source_names: uniqueSources,
        news_item_ids: c.headline_ids,
      });

      try {
        const draft = await draftArticle({ topicLabel: c.topic_label, newsItems: members });
        const saved = await insertDraft({ topic_id: topic.id, ...draft });
        await sendDraftEmail({ draft: saved, topicLabel: c.topic_label, sourceCount: uniqueSources.length });
        await markHotTopicStatus(topic.id, "drafted");
        hot.push({ topic: c.topic_label, draft_id: saved.id });
        draftsMade++;
        info(`  ✓ draft ${saved.id} emailed`);
      } catch (err) {
        info(`  ✗ draft failed: ${err.message}`);
        await markHotTopicStatus(topic.id, "failed");
      }
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({
      ok: true,
      fetched: items.length,
      inserted,
      clusters_found: clusters.length,
      drafts_made: draftsMade,
      hot,
      log,
    }, null, 2));
  } catch (err) {
    console.error(err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, error: err.message, log }));
  }
}

// Vercel: give this function a longer timeout — Claude calls can take 20s+
export const config = { maxDuration: 300 };

/* global process */
// Topic clustering with Claude Haiku. Given all headlines from the last 24h,
// return a JSON array of clusters {topic_label, fingerprint, headline_ids}.
//
// Haiku is cheap (~$0.01 for 100 headlines) and fast (~2s). We pre-dedupe
// exact titles to shrink the prompt.

import Anthropic from "@anthropic-ai/sdk";

const HAIKU = process.env.CLAUDE_CLUSTER_MODEL || "claude-haiku-4-5-20251001";

const SYSTEM = `You cluster news headlines from South African and global finance sources into topic groups.

Rules:
- A "topic" is one specific real-world story, not a vague theme. "SARB holds repo rate" is a topic; "interest rates" is not.
- Only output clusters where at least 4 headlines are clearly about the same specific story.
- Each headline id goes in at most one cluster.
- Topic label: a short, factual, present-tense summary of the story (max 80 chars). No hype, no clickbait.
- Fingerprint: a lowercase slug of the key entities + action, 3-6 words joined by hyphens. Must uniquely identify this story (so we don't re-draft the same story later). Example: "sarb-holds-repo-rate-nov-2026" or "bitcoin-breaks-100k-institutional-etf".
- Output STRICT JSON: {"clusters": [{"topic_label": "...", "fingerprint": "...", "headline_ids": [12, 34, ...]}]}. No prose before or after.`;

export async function clusterHeadlines(newsItems) {
  if (newsItems.length < 4) return [];

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const compact = newsItems.map(n => `${n.id}|${n.source}|${n.title}`).join("\n");

  const msg = await anthropic.messages.create({
    model: HAIKU,
    max_tokens: 2000,
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `Headlines (id|source|title):\n${compact}\n\nReturn the JSON.`,
    }],
  });

  const text = msg.content.find(b => b.type === "text")?.text || "{}";
  const json = extractJson(text);
  return (json.clusters || []).filter(c =>
    c.topic_label && c.fingerprint && Array.isArray(c.headline_ids) && c.headline_ids.length >= 4
  );
}

function extractJson(text) {
  // Tolerate ```json fences or prose around the JSON
  const fenced = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  const raw = fenced ? fenced[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try { return JSON.parse(raw); } catch { return {}; }
}

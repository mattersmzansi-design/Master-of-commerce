/* global process */
// Generate an article draft in the exact MMM BLADE SEO import format,
// following every rule in CLAUDE.md's "Writing articles" section.
//
// Model: Sonnet (quality matters here). ~$0.05 per article at current pricing.

import Anthropic from "@anthropic-ai/sdk";

const SONNET = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";

const SYSTEM = `You write short educational news articles for Mzansi Money Matters (mzansimoneymatters.co.za), a South African financial media site. Follow EVERY rule below — they come straight from the editor's style guide.

## Format — the exact import block (use literally, including blank lines):

<TITLE: 50-70 chars, factual, no clickbait>

Meta title: <50-60 chars>
Meta description: <150-160 chars — must read as a real sentence, not keywords>
Keyword: <primary search keyword, 2-4 words>
Topic: <one of: SA Economy, JSE, NYSE, Crypto, Global, Business>
Slug: <lowercase-hyphen-slug, 3-6 words, matches the story>

## Key takeaways

- 3 to 5 bullet points. Each one standalone — reader can get the news from these alone.

## <First H2 heading — answers the main reader question>

**Short answer: <one sentence that directly answers>.**

<2-3 paragraphs expanding on the short answer. Plain English. Every factual claim must have a clickable source like [Moneyweb](https://url). Attribute causes ("Moneyweb reports the move was linked to…"), never state causes as fact.>

## <Second H2 heading — the context or next angle>

<2-3 paragraphs. Same source-citation rule.>

## Frequently asked questions

**Should I buy <asset/stock>?**
We can't tell you — this is educational coverage, not personal financial advice. Speak to a licensed FSP.

**<Second FAQ based on reader's likely follow-up question>**
<Short answer with sourced facts.>

**<Third FAQ>**
<Short answer with sourced facts.>

## Sources

- [<Source 1 name>](<url>)
- [<Source 2 name>](<url>)
- [<Source 3 name>](<url>)
- [<Source 4+ name>](<url>)

## Facebook post

<120-180 chars, hook + 1 key fact + "read more →" — no emojis beyond one at the start if it fits the story. No AI mention.>

## STRICT RULES — any breach is a fail
- NEVER use the words "buy", "sell", "price target", "support", "resistance", "floor", "predict", "will reach", "to the moon", or anything similar. Educational only.
- NEVER mention AI, artificial intelligence, Claude, Anthropic, or that this article was drafted by AI.
- EVERY factual claim gets a sourced link. If you can't source it, don't claim it.
- Dates stay specific. Prices get a timestamp (SAST) and a source. Percentages you compute get labelled "our calculation".
- Plain English. Jargon gets a one-line explanation in parentheses.
- Attribute causes ("Reuters reports the move was linked to inflation data") — never state causes as fact.
- If two sources disagree on a number, say so and cite both. Never blend or average.
- If a figure is specific to a date that will go out of date (e.g. "Bitcoin at $108k today"), write "as of <date SAST>" next to it.

## OUTPUT — only the import block, nothing else. No preamble, no wrap-up, no "here is your article".`;

export async function draftArticle({ topicLabel, newsItems }) {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const sourceBlock = newsItems.map((n, i) =>
    `[${i + 1}] ${n.source} — "${n.title}"\n    URL: ${n.url}\n    Summary: ${n.summary || "(no summary)"}`
  ).join("\n\n");

  const msg = await anthropic.messages.create({
    model: SONNET,
    max_tokens: 3000,
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `Topic: ${topicLabel}\n\nSources (use these and only these for facts; link each one at least once where relevant):\n\n${sourceBlock}\n\nWrite the article now.`,
    }],
  });

  const markdown = msg.content.find(b => b.type === "text")?.text?.trim() || "";
  return parseDraft(markdown, newsItems);
}

function parseDraft(markdown, newsItems) {
  const grab = re => { const m = markdown.match(re); return m ? m[1].trim() : null; };

  const title = grab(/^([^\n]{10,120})\s*\n/) || "Untitled draft";
  const metaTitle = grab(/^Meta title:\s*(.+)$/m);
  const metaDescription = grab(/^Meta description:\s*(.+)$/m);
  const keyword = grab(/^Keyword:\s*(.+)$/m);
  const slug = grab(/^Slug:\s*([a-z0-9-]+)/m) || slugify(title);
  const facebookPost = (markdown.split(/##\s+Facebook post/i)[1] || "").trim();

  return {
    title,
    meta_title: metaTitle,
    meta_description: metaDescription,
    keyword,
    slug,
    markdown,
    facebook_post: facebookPost || null,
    sources: newsItems.map(n => ({ name: n.source, url: n.url, title: n.title })),
  };
}

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

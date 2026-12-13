-- News aggregator pipeline — tables for Mzansi Money Matters.
--
-- Run this ONCE in Supabase → SQL Editor. It is idempotent: safe to re-run.
--
-- Three tables:
--   news_items     — every headline we've ever fetched from the 10 feeds
--                    (unique by url, so re-fetching the same feed is a no-op)
--   hot_topics     — stories covered by ≥4 of the 10 sources
--                    (unique by fingerprint, so we only draft each one once)
--   article_drafts — the generated article awaiting your approval

-- ─── news_items ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS news_items (
  id           BIGSERIAL PRIMARY KEY,
  source       TEXT NOT NULL,           -- short slug, e.g. "moneyweb"
  title        TEXT NOT NULL,
  url          TEXT NOT NULL UNIQUE,    -- dedupe key
  summary      TEXT,                    -- RSS description, truncated
  published_at TIMESTAMPTZ,
  fetched_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS news_items_fetched_at_idx  ON news_items (fetched_at  DESC);
CREATE INDEX IF NOT EXISTS news_items_published_at_idx ON news_items (published_at DESC);
CREATE INDEX IF NOT EXISTS news_items_source_idx      ON news_items (source);

-- ─── hot_topics ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hot_topics (
  id             BIGSERIAL PRIMARY KEY,
  topic_label    TEXT NOT NULL,                -- human-readable, e.g. "SARB holds repo rate at 7%"
  fingerprint    TEXT NOT NULL UNIQUE,         -- normalized slug, dedupe key
  source_count   INT  NOT NULL,                -- how many of the 10 sources covered it
  source_names   TEXT[] NOT NULL,              -- the slugs of those sources
  news_item_ids  BIGINT[] NOT NULL,            -- fk to news_items.id (array for simplicity)
  first_seen_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status         TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','drafted','approved','rejected','published','failed'))
);
CREATE INDEX IF NOT EXISTS hot_topics_status_idx ON hot_topics (status, first_seen_at DESC);

-- ─── article_drafts ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS article_drafts (
  id               BIGSERIAL PRIMARY KEY,
  topic_id         BIGINT REFERENCES hot_topics(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  meta_title       TEXT,
  meta_description TEXT,
  keyword          TEXT,
  slug             TEXT NOT NULL,
  markdown         TEXT NOT NULL,              -- the full BLADE SEO import block
  sources          JSONB NOT NULL,             -- [{name, url, title}]
  facebook_post    TEXT,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','approved','rejected')),
  reviewed_at      TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS article_drafts_status_idx ON article_drafts (status, created_at DESC);

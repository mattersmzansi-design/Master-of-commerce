/* global process */
// Thin Supabase client + helpers for the news pipeline. Reuses the same
// credentials as /api/sectors so no new env vars are needed.

import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client = null;
export function db() {
  if (!URL || !KEY) throw new Error("Supabase not configured (NEXT_PUBLIC_SUPABASE_URL / KEY)");
  if (!client) {
    client = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}

/** Insert fetched items, ignoring rows that already exist (by url). */
export async function upsertNewsItems(items) {
  if (!items.length) return 0;
  const { error, count } = await db()
    .from("news_items")
    .upsert(items, { onConflict: "url", ignoreDuplicates: true, count: "exact" });
  if (error) throw error;
  return count ?? 0;
}

/** News items from the last N hours, newest first. */
export async function recentNewsItems(hours = 24) {
  const since = new Date(Date.now() - hours * 3600 * 1000).toISOString();
  const { data, error } = await db()
    .from("news_items")
    .select("id, source, title, url, summary, published_at")
    .gte("fetched_at", since)
    .order("fetched_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return data || [];
}

/** True if we've already acted on this topic fingerprint (any status). */
export async function topicAlreadySeen(fingerprint) {
  const { data, error } = await db()
    .from("hot_topics")
    .select("id")
    .eq("fingerprint", fingerprint)
    .limit(1);
  if (error) throw error;
  return (data || []).length > 0;
}

export async function insertHotTopic(row) {
  const { data, error } = await db().from("hot_topics").insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function markHotTopicStatus(id, status) {
  const { error } = await db().from("hot_topics").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function insertDraft(row) {
  const { data, error } = await db().from("article_drafts").insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function getDraft(id) {
  const { data, error } = await db().from("article_drafts").select("*").eq("id", id).single();
  if (error) throw error;
  return data;
}

export async function markDraftStatus(id, status) {
  const { error } = await db()
    .from("article_drafts")
    .update({ status, reviewed_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

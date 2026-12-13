/* global process */
// Deliver a draft to the owner for approval. Uses Resend (free tier: 100
// emails/day, 3000/month — plenty for a 2-hourly pipeline).
//
// Each email contains the full article markdown + two signed action links:
// Approve (shows the ready-to-paste BLADE SEO block) and Reject.

import crypto from "node:crypto";

const BASE = "https://www.mzansimoneymatters.co.za";
const TO = process.env.NEWS_APPROVAL_EMAIL || "mattersmzansi@gmail.com";
const FROM = process.env.NEWS_FROM_EMAIL || "news@mzansimoneymatters.co.za";
const SECRET = process.env.APPROVAL_SECRET || "";

export function signDraft(draftId, action) {
  if (!SECRET) throw new Error("APPROVAL_SECRET env var is not set");
  const payload = `${draftId}:${action}`;
  const token = crypto.createHmac("sha256", SECRET).update(payload).digest("hex").slice(0, 32);
  return `${BASE}/api/approve-draft?id=${draftId}&action=${action}&token=${token}`;
}

export function verifyToken(draftId, action, token) {
  if (!SECRET || !token) return false;
  const expected = crypto.createHmac("sha256", SECRET).update(`${draftId}:${action}`).digest("hex").slice(0, 32);
  // constant-time compare
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function sendDraftEmail({ draft, topicLabel, sourceCount }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY env var is not set");

  const approve = signDraft(draft.id, "approve");
  const reject  = signDraft(draft.id, "reject");

  const html = emailHtml({ draft, topicLabel, sourceCount, approve, reject });
  const text = emailText({ draft, topicLabel, sourceCount, approve, reject });

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      from: FROM,
      to: TO,
      subject: `🔥 Hot topic draft · ${topicLabel.slice(0, 60)}`,
      html,
      text,
    }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return r.json();
}

function emailHtml({ draft, topicLabel, sourceCount, approve, reject }) {
  const srcList = draft.sources.map(s =>
    `<li><a href="${s.url}" style="color:#F24E01">${escapeHtml(s.name)}</a> — ${escapeHtml(s.title)}</li>`
  ).join("");
  return `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;max-width:640px;margin:0 auto;padding:24px;color:#012030;background:#FFF8F0">
  <div style="border-left:4px solid #F24E01;padding:12px 16px;background:#FFF3E5;margin-bottom:24px">
    <div style="font-weight:700;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#F24E01">Hot topic · ${sourceCount} sources</div>
    <div style="font-size:18px;font-weight:700;margin-top:4px">${escapeHtml(topicLabel)}</div>
  </div>

  <h2 style="font-size:14px;font-weight:700;margin:0 0 8px;color:#012030">Sources covering it</h2>
  <ul style="font-size:13px;line-height:1.6;padding-left:20px;margin:0 0 24px">${srcList}</ul>

  <div style="margin:24px 0">
    <a href="${approve}" style="background:#F24E01;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;display:inline-block;margin-right:8px">✓ Approve &amp; show paste block</a>
    <a href="${reject}" style="background:#eee;color:#012030;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;display:inline-block">✗ Reject</a>
  </div>

  <h2 style="font-size:14px;font-weight:700;margin:24px 0 8px">Draft preview</h2>
  <pre style="white-space:pre-wrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.55;background:#fff;border:1px solid #e3d8c7;border-radius:8px;padding:16px;color:#012030">${escapeHtml(draft.markdown)}</pre>

  <p style="font-size:11px;color:#6b7a82;margin-top:24px">You are receiving this because the news aggregator detected ${sourceCount} of its 10 sources covering the same story. Links expire when the draft is reviewed.</p>
</body></html>`;
}

function emailText({ draft, topicLabel, sourceCount, approve, reject }) {
  return `HOT TOPIC (${sourceCount} sources): ${topicLabel}\n\nApprove: ${approve}\nReject:  ${reject}\n\n--- DRAFT ---\n${draft.markdown}\n`;
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

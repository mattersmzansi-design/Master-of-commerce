/* global process */
// Approval endpoint hit when the owner clicks "Approve" or "Reject" in the
// email. HMAC-signed tokens prevent anyone else from firing these actions.
//
//   /api/approve-draft?id=123&action=approve&token=abc
//   /api/approve-draft?id=123&action=reject&token=def
//
// On approve, returns an HTML page with the full BLADE SEO import block,
// a big Copy button, and a link straight to BLADE SEO so the owner can
// paste + publish in two taps.

import { getDraft, markDraftStatus, markHotTopicStatus } from "./_news/db.js";
import { verifyToken } from "./_news/email.js";

const BLADE_SEO_IMPORT_URL = process.env.BLADE_SEO_IMPORT_URL || "https://mmm-blade-seo.vercel.app/dashboard/articles/import";

export default async function handler(req, res) {
  const u = new URL(req.url, "http://x");
  const id = u.searchParams.get("id");
  const action = u.searchParams.get("action");
  const token = u.searchParams.get("token");

  if (!id || !/^\d+$/.test(id) || !["approve", "reject"].includes(action) || !token) {
    return send(res, 400, page("Bad request", "<p>Missing or invalid parameters.</p>"));
  }
  if (!verifyToken(id, action, token)) {
    return send(res, 403, page("Link not valid", "<p>This link has expired or was tampered with. Trigger a new draft from the pipeline.</p>"));
  }

  let draft;
  try { draft = await getDraft(id); }
  catch { return send(res, 404, page("Draft not found", "<p>That draft id doesn't exist.</p>")); }

  if (draft.status !== "pending") {
    return send(res, 200, page(
      "Already reviewed",
      `<p>This draft was already <strong>${esc(draft.status)}</strong> on ${esc(draft.reviewed_at || "a previous visit")}.</p>`,
      draft.status === "approved" ? pasteBlock(draft) : "",
    ));
  }

  if (action === "reject") {
    await markDraftStatus(id, "rejected");
    if (draft.topic_id) await markHotTopicStatus(draft.topic_id, "rejected");
    return send(res, 200, page("Rejected ✓", "<p>Draft marked as rejected. Nothing was published.</p>"));
  }

  // approve
  await markDraftStatus(id, "approved");
  if (draft.topic_id) await markHotTopicStatus(draft.topic_id, "approved");
  return send(res, 200, page(
    "Ready to paste ✓",
    `<p>Click <strong>Copy</strong>, then open BLADE SEO → Articles → Import an article, and paste.</p>
     <p><a href="${esc(BLADE_SEO_IMPORT_URL)}" target="_blank" style="background:#F24E01;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;display:inline-block;margin:12px 0">Open BLADE SEO →</a></p>`,
    pasteBlock(draft),
  ));
}

function pasteBlock(draft) {
  return `<h3 style="margin-top:24px">Import block</h3>
  <div style="position:relative">
    <button onclick="(async()=>{try{await navigator.clipboard.writeText(document.getElementById('md').textContent);this.textContent='Copied ✓';setTimeout(()=>this.textContent='Copy',2000)}catch(e){alert('Copy failed — long-press the text instead')}})()" style="position:absolute;top:8px;right:8px;background:#012030;color:#fff;border:0;padding:8px 16px;border-radius:6px;font-weight:600;cursor:pointer">Copy</button>
    <pre id="md" style="white-space:pre-wrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.55;background:#fff;border:1px solid #e3d8c7;border-radius:8px;padding:48px 16px 16px;color:#012030;margin:0;overflow-x:auto">${esc(draft.markdown)}</pre>
  </div>
  ${draft.facebook_post ? `
    <h3 style="margin-top:24px">Facebook post</h3>
    <div style="background:#fff;border:1px solid #e3d8c7;border-radius:8px;padding:16px;font-family:-apple-system,sans-serif;font-size:14px;line-height:1.55">${esc(draft.facebook_post)}</div>
  ` : ""}`;
}

function page(title, body, extra = "") {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Mzansi Money Matters</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;max-width:720px;margin:0 auto;padding:32px 20px;color:#012030;background:#FFF8F0">
  <h1 style="margin:0 0 16px">${esc(title)}</h1>
  ${body}
  ${extra}
</body></html>`;
}

function send(res, status, html) {
  res.statusCode = status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(html);
}

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

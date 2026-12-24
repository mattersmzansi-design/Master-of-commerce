// /jse as plain HTML for prerender.mjs: what Google and link previews read before the app loads.
// Same words as the page (jseContent.js). It never says "open" or "closed": this is written once,
// when the site is built, and would be wrong hours later.
import { CHECK, GUIDES, HOURS_NOTE, INTRO, LIVE, NOTE, QUESTIONS, SHARES, splitFact } from "./jseContent.js";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const a = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const fact = ({ text, src }) => {
  if (!src) return esc(text);
  const [words, stop] = splitFact(text);
  return `${esc(words)} (${a(src[1], src[0])})${stop}`;
};

export function jseMarkup() {
  return `
      <h1>${esc(INTRO.h1)}</h1>
      <p>${esc(INTRO.lead)}</p>
      <h2>JSE trading hours</h2>
      <p>${fact(HOURS_NOTE)}</p>
      <h2>${esc(CHECK.h2)}</h2>
      <p>${fact(CHECK.lead)}</p>
      ${CHECK.items.map((i) => `<h3>${esc(i.h3)}</h3><p>${fact(i)} ${a(i.url, i.button)}</p>`).join("\n      ")}
      <h2>${esc(LIVE.h2)}</h2>
      <ul>${LIVE.items.map((i) => `<li><strong>${esc(i.name)}</strong>: ${fact(i)}</li>`).join("")}</ul>
      <h2>Big names on the JSE</h2>
      <ul>${SHARES.map((s) => `<li><strong>${esc(s.name)}</strong> (${esc(s.code)}), ${esc(s.sector.toLowerCase())}: ${a(s.url, `${s.name} share price`)}</li>`).join("")}</ul>
      <h2>Understand what you're seeing</h2>
      <ul>${GUIDES.map((g) => `<li>${a(g.path, g.title)}: ${esc(g.text)}</li>`).join("")}</ul>
      <h2>The JSE, answered simply</h2>
      ${QUESTIONS.map((x) => `<h3>${esc(x.q)}</h3><p><strong>${esc(x.short)}</strong></p>${
        x.table ? `<table><tr>${x.table[0].map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${x.table.slice(1).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>` : ""
      }${x.more.map((m) => `<p>${fact(m)}</p>`).join("")}<p>${a(x.read.path, `Read: ${x.read.title}`)}</p>`).join("\n      ")}
      <p><em>${esc(NOTE)}</em></p>
    `;
}

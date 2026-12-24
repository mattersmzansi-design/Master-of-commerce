import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import Home from "./pages/Home";
import Crypto from "./pages/Crypto";
import News from "./pages/News";
import Calendar from "./pages/Calendar";
import NYSE from "./pages/NYSE";
import JSE from "./pages/JSE";
import Predictions from "./pages/Predictions";
import Legal from "./pages/Legal";
import Blog from "./pages/Blog";
import BlogArticle from "./pages/BlogArticle";
import NotFound from "./pages/NotFound";
import { fetchSubstackPosts } from "./lib/substack.js";
import { loadBlogList, longDate } from "./lib/blog.js";
import { addToIndex } from "./lib/searchIndex.js";

export default function App() {
  // Add the site's own articles and Substack posts to search once, on app boot.
  useEffect(() => {
    loadBlogList().then(articles => {
      addToIndex(articles.map(a => ({
        title:    a.title,
        subtitle: `${a.topic || "Guide"} · ${longDate(a.publishedAt)}`,
        path:     `/blog/${a.slug}`,
        kind:     "Article",
      })));
    }).catch(() => {});
    fetchSubstackPosts().then(posts => {
      addToIndex(posts.map(p => ({
        title:    p.title,
        subtitle: `Substack · ${p.author || "Ntokozo Cele"} · ${new Date(p.date).toLocaleDateString("en-ZA",{day:"numeric",month:"short"})}`,
        path:     p.link,       // external Substack URL — the search handler treats http(s) links as new-tab
        kind:     "Substack",
      })));
    });
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/crypto" element={<Crypto />} />
        <Route path="/news" element={<News />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/nyse" element={<NYSE />} />
        <Route path="/jse" element={<JSE />} />
        <Route path="/predictions" element={<Predictions />} />
        <Route path="/legal" element={<Legal />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogArticle />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {/* Vercel Analytics — page views, top pages, referrers. Cookie-less &
          POPIA-friendly. Renders nothing visible; only runs in production. */}
      <Analytics />
      {/* Vercel Speed Insights — real-world page load performance (LCP, CLS,
          INP). Same deal: invisible, production-only. */}
      <SpeedInsights />
    </BrowserRouter>
  );
}

/**
 * 刷新 sitemap、rss、llms、search-index；可選回寫摘要靜態頁與週報 SEO。
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  loadSeoConfig,
  writeLlmsTxt,
  writeSitemap,
  writeRssFeed,
  collectWeeklyArticleUrls,
  collectMonthlyInsightUrls,
} from './seo-lib.mjs';
import { buildSearchIndex } from './build-search-index.mjs';
import { writeDigestStaticPages, collectDigestArticleUrls } from './digest-pages.mjs';
import { refreshExistingWeeklyPages } from './weekly-article.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const digestPath = path.join(root, 'data', 'sen-swim-digest.json');
if (fs.existsSync(digestPath)) {
  try {
    const digest = JSON.parse(fs.readFileSync(digestPath, 'utf8'));
    const result = writeDigestStaticPages(root, digest);
    digest.items = result.items;
    fs.writeFileSync(digestPath, JSON.stringify(digest, null, 2), 'utf8');
    console.error(`Digest pages: wrote ${result.written.length}, removed ${result.removed.length}`);
  } catch (e) {
    console.error('digest pages skip:', e.message || e);
  }
}

try {
  const n = refreshExistingWeeklyPages(root);
  console.error(`Refreshed SEO on ${n} weekly pages`);
} catch (e) {
  console.error('weekly SEO refresh skip:', e.message || e);
}

const config = loadSeoConfig(root);
writeLlmsTxt(root, config);
writeSitemap(root, config, [
  ...collectWeeklyArticleUrls(root),
  ...collectMonthlyInsightUrls(root),
  ...collectDigestArticleUrls(root),
]);
writeRssFeed(root, config);
const search = buildSearchIndex(root);
console.error(
  `Refreshed discovery files; search-index ${search.count} items`
);

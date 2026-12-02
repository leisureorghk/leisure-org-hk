/**
 * 依現有 data/sen-swim-digest.json 產出 digest/*.html（不重新抓 RSS）。
 * 執行：node automation/render-digest-pages.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { writeDigestStaticPages, collectDigestArticleUrls } from './digest-pages.mjs';
import {
  loadSeoConfig,
  writeSitemap,
  writeRssFeed,
  writeLlmsTxt,
  collectWeeklyArticleUrls,
  collectMonthlyInsightUrls,
} from './seo-lib.mjs';
import { buildSearchIndex } from './build-search-index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const digestPath = path.join(root, 'data', 'sen-swim-digest.json');

const payload = JSON.parse(fs.readFileSync(digestPath, 'utf8'));
const result = writeDigestStaticPages(root, payload);
payload.items = result.items;
fs.writeFileSync(digestPath, JSON.stringify(payload, null, 2), 'utf8');

const seoConfig = loadSeoConfig(root);
writeSitemap(root, seoConfig, [
  ...collectWeeklyArticleUrls(root),
  ...collectMonthlyInsightUrls(root),
  ...collectDigestArticleUrls(root),
]);
writeRssFeed(root, seoConfig);
writeLlmsTxt(root, seoConfig);
const search = buildSearchIndex(root);

console.error(
  `Rendered ${result.written.length} digest pages (removed ${result.removed.length}); search-index ${search.count}`
);

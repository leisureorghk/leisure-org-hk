/**
 * 產業摘要可索引靜態頁：digest/{slug}.html
 * slug 由原文 URL 穩定短雜湊產生；每批覆寫並刪除不在本批的舊檔。
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  loadSeoConfig,
  renderSeoHead,
  absUrl,
  pickRelatedLandingPages,
  buildFallbackSocialCopy,
} from './seo-lib.mjs';
import {
  CSS_HREF,
  SCRIPT_TAGS,
  renderFooter,
  renderHeader,
  renderNavInlineScript,
} from './site-chrome.mjs';

const DIGEST_DIR = 'digest';

export function digestSlugFromUrl(url) {
  const h = crypto.createHash('sha256').update(String(url || '').trim()).digest('hex').slice(0, 12);
  return `d${h}`;
}

export function digestPagePath(slug) {
  return `${DIGEST_DIR}/${slug}.html`;
}

/** 將根目錄相對路徑改成從 digest/ 往上一層 */
function nestAssets(html, depth = 1) {
  const p = '../'.repeat(depth);
  return String(html || '').replace(
    /(href|src)="(?!https?:|\/\/|mailto:|tel:|#|data:|\/)([^"]+)"/gi,
    (_, attr, u) => `${attr}="${p}${u}"`
  );
}

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDateZh(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('zh-HK', { year: 'numeric', month: 'long', day: 'numeric' });
}

function soften(s) {
  return String(s || '')
    .replace(/\bAI\b/g, '相關工具')
    .replace(/人工智能/g, '相關技術');
}

/**
 * @param {object} item digest JSON item（須含 url, title, summary）
 * @param {object} site seo-config.site
 * @param {object[]} related pickRelatedLandingPages 結果
 */
export function buildDigestPageHtml(item, site, related = []) {
  const title = soften(item.title || '產業摘要');
  const summary = soften((item.summary || '').trim() || '本則為 SEN／游泳相關公開資訊之繁中整理摘要。');
  const slug = item.slug || digestSlugFromUrl(item.url);
  const pageRel = digestPagePath(slug);
  const pagePath = `/${pageRel}`;
  const publishedAt = item.publishedAt || new Date().toISOString();
  const keywords = ['SEN游泳', '產業摘要', '特殊需要', item.sourceName].filter(Boolean);
  const kwStr = keywords.join(', ');
  const description = summary.length > 160 ? `${summary.slice(0, 157)}…` : summary;
  const pageUrl = absUrl(site, pagePath);
  const social = buildFallbackSocialCopy({
    title,
    description,
    url: pageUrl,
    phone: site.telephone,
  });

  const seoPage = {
    path: pagePath,
    title: `${title} | 新天地產業摘要`,
    description,
    keywords: kwStr,
    ogType: 'article',
    image: '/images/og/og-digest.png',
    imageAlt: '新天地產業資訊摘要',
    breadcrumb: [
      { name: '教練專欄', path: '/blog.html' },
      { name: title.slice(0, 40), path: pagePath },
    ],
    schemas: ['breadcrumb'],
    datePublished: publishedAt,
    dateModified: publishedAt,
  };

  const seoHead = renderSeoHead(site, seoPage);

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    keywords: kwStr,
    url: pageUrl,
    mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
    inLanguage: 'zh-Hant-HK',
    datePublished: publishedAt,
    dateModified: publishedAt,
    author: { '@type': 'Organization', name: site.nameFull },
    publisher: { '@id': `${site.baseUrl.replace(/\/$/, '')}/#organization` },
    isPartOf: { '@id': `${site.baseUrl.replace(/\/$/, '')}/#website` },
    image: absUrl(site, '/images/og/og-digest.png'),
    isBasedOn: item.url,
    citation: item.url,
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '首頁', item: absUrl(site, '/') },
      { '@type': 'ListItem', position: 2, name: '教練專欄', item: absUrl(site, '/blog.html') },
      { '@type': 'ListItem', position: 3, name: title.slice(0, 40), item: pageUrl },
    ],
  };

  const relatedBlock =
    related.length > 0
      ? `<section class="digest-related" aria-labelledby="digest-related-h">
        <h2 id="digest-related-h">延伸閱讀</h2>
        <ul>
          ${related
            .map(
              (r) =>
                `<li><a href="../${esc(String(r.path || '').replace(/^\//, ''))}">${esc(r.title)}</a></li>`
            )
            .join('\n')}
        </ul>
      </section>`
      : '';

  const header = nestAssets(renderHeader({ active: 'blog' }));
  const footer = nestAssets(renderFooter({ variant: 'compact' }));
  const scripts = nestAssets(SCRIPT_TAGS);
  const css = `../${CSS_HREF}`;

  return `<!DOCTYPE html>
<html lang="zh-Hant-HK">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="description" content="${esc(description)}">
  <meta name="keywords" content="${esc(kwStr)}">
  <title>${esc(seoPage.title)}</title>
${seoHead}
  <script type="application/ld+json">
${JSON.stringify(breadcrumbLd, null, 2)}
  </script>
  <script type="application/ld+json">
${JSON.stringify(articleJsonLd, null, 2)}
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700&display=swap" rel="stylesheet">
  <link rel="icon" type="image/svg+xml" href="../images/icons/app-icon.svg">
  <link rel="stylesheet" href="${css}">
  <style>
    .digest-static-shell { max-width: 820px; margin: 0 auto; padding: 2rem 1rem 4rem; }
    .digest-static-banner {
      background: linear-gradient(135deg, rgba(30,87,153,0.08), rgba(42,157,143,0.08));
      border: 1px solid rgba(13,40,71,0.08);
      border-radius: 12px;
      padding: 1rem 1.25rem;
      margin-bottom: 1.5rem;
      font-size: 0.9rem;
      color: var(--text-muted);
      line-height: 1.7;
    }
    .digest-static-meta { font-size: 0.9rem; color: var(--text-muted); margin-bottom: 1rem; }
    .digest-static-body p { margin-bottom: 1rem; line-height: 2; }
    .digest-related { margin-top: 2rem; padding-top: 1.25rem; border-top: 1px solid var(--gray-mist); }
    .digest-related h2 { font-size: 1.1rem; margin-bottom: 0.5rem; }
    .weekly-share { display:flex; flex-direction:column; align-items:flex-start; gap:0.4rem; margin:0.75rem 0 1.25rem; }
    .weekly-share-row { display:flex; flex-wrap:wrap; align-items:center; gap:0.4rem; }
    .weekly-share .btn { min-height:32px; padding:0.28rem 0.7rem; font-size:0.8rem; border-width:1.5px; letter-spacing:0; line-height:1.2; }
    .weekly-share .btn:hover { transform:translateY(-1px); }
    .digest-static-actions { display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem; margin-top:0.35rem; }
    .digest-static-actions .btn { min-height:40px; padding:0.45rem 1.1rem; font-size:0.9rem; }
    .digest-static-actions .btn:hover { transform:translateY(-1px); }
  </style>
</head>
<body>
  <a class="skip-link" href="#main-content">略過導覽，前往正文</a>
  <div class="loading" id="loading"><div class="loading-spinner"></div></div>
  <div class="nav-backdrop" id="nav-backdrop"></div>
${header}
  <main class="digest-static-shell container" id="main-content">
    <p class="digest-static-meta">產業資訊摘要 · ${esc(item.sourceName || item.sourceId || '來源')}</p>
    <h1 style="font-size:clamp(1.35rem,4vw,1.85rem);color:var(--text-dark);margin-bottom:0.75rem;line-height:1.3;">${esc(title)}</h1>
    <p class="digest-static-meta">${
      publishedAt
        ? `<time datetime="${esc(publishedAt)}">原文 ${esc(fmtDateZh(publishedAt))}</time>`
        : ''
    }</p>
    <div class="weekly-share" data-share-root
         data-share-title="${esc(title)}"
         data-share-text="${esc(description)}"
         data-share-url="${esc(pageUrl)}"
         data-share-whatsapp-text="${esc(social.whatsappPost)}"
         data-share-linkedin-text="${esc(social.linkedinPost)}">
      <div class="weekly-share-row">
        <button type="button" class="btn btn-outline" data-share-native>分享</button>
        <button type="button" class="btn btn-outline" data-share-copy>複製連結</button>
        <a class="btn btn-outline" data-share-whatsapp target="_blank" rel="noopener">WhatsApp</a>
        <a class="btn btn-outline" data-share-linkedin target="_blank" rel="noopener">LinkedIn</a>
        <a class="btn btn-outline" data-share-facebook target="_blank" rel="noopener">Facebook</a>
      </div>
      <div class="weekly-share-row">
        <button type="button" class="btn btn-outline" data-share-copy-whatsapp>複製 WhatsApp 短文</button>
        <button type="button" class="btn btn-outline" data-share-copy-linkedin>複製 LinkedIn 短文</button>
      </div>
    </div>
    <div class="digest-static-banner">
      <strong>聲明：</strong>本頁僅整理公開 RSS 之標題與短摘要，並連結至原文；<strong>非原文翻譯或轉載全文</strong>。版權與立場歸原發布者，請以「閱讀原文」核對。
    </div>
    <article class="digest-static-body">
      <p>${esc(summary)}</p>
      <p class="digest-static-actions"><a class="btn btn-primary" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">閱讀原文</a>
      <a class="btn btn-outline" href="../blog.html">返回教練專欄</a></p>
    </article>
    ${relatedBlock}
  </main>
${footer}
    ${scripts}
    ${renderNavInlineScript()}
</body>
</html>`;
}

/**
 * 寫入本批摘要靜態頁、刪除過期檔、回寫 item.slug，並更新 blog.html 靜態清單。
 * @returns {{ written: string[], removed: string[], items: object[] }}
 */
export function writeDigestStaticPages(root, digestPayload) {
  const config = loadSeoConfig(root);
  const site = config.site;
  const dir = path.join(root, DIGEST_DIR);
  fs.mkdirSync(dir, { recursive: true });

  const items = (digestPayload.items || []).map((it) => {
    const slug = digestSlugFromUrl(it.url);
    return { ...it, slug };
  });

  const keep = new Set(items.map((it) => `${it.slug}.html`));
  const written = [];

  for (const it of items) {
    if (!it.url) continue;
    const related = pickRelatedLandingPages(
      config,
      `${it.title || ''} ${it.summary || ''} ${it.sourceName || ''}`,
      3
    );
    // 盡量加一則最新週報
    const weeklyMetaPath = path.join(root, 'data', 'weekly-article-meta.json');
    if (fs.existsSync(weeklyMetaPath)) {
      try {
        const meta = JSON.parse(fs.readFileSync(weeklyMetaPath, 'utf8'));
        if (meta.latest?.slug && meta.latest?.title) {
          const already = related.some((r) => r.path === `/${meta.latest.slug}` || r.path === meta.latest.slug);
          if (!already) {
            related.unshift({
              path: `/${meta.latest.slug}`,
              title: meta.latest.title,
              description: meta.latest.description || '',
            });
            if (related.length > 3) related.pop();
          }
        }
      } catch {
        /* ignore */
      }
    }
    const html = buildDigestPageHtml(it, site, related);
    const file = `${it.slug}.html`;
    fs.writeFileSync(path.join(dir, file), html, 'utf8');
    written.push(`${DIGEST_DIR}/${file}`);
  }

  const removed = [];
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.html')) continue;
    if (keep.has(name)) continue;
    fs.unlinkSync(path.join(dir, name));
    removed.push(`${DIGEST_DIR}/${name}`);
  }

  updateBlogDigestStaticIndex(root, items);
  return { written, removed, items };
}

export function collectDigestArticleUrls(root) {
  const config = loadSeoConfig(root);
  const dir = path.join(root, DIGEST_DIR);
  if (!fs.existsSync(dir)) return [];
  const urls = [];
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith('.html')).sort()) {
    let lastmod = config.site.contentLastmod;
    try {
      lastmod = fs.statSync(path.join(dir, name)).mtime.toISOString().slice(0, 10);
    } catch {
      /* keep default */
    }
    urls.push({
      loc: absUrl(config.site, `/${DIGEST_DIR}/${name}`),
      priority: 0.55,
      changefreq: 'weekly',
      lastmod,
    });
  }
  return urls;
}

/** 覆寫 blog.html 內 <!-- digest-static-index:start --> … <!-- digest-static-index:end --> */
export function updateBlogDigestStaticIndex(root, items) {
  const blogPath = path.join(root, 'blog.html');
  if (!fs.existsSync(blogPath)) return;
  let html = fs.readFileSync(blogPath, 'utf8');
  const list = (items || [])
    .slice(0, 20)
    .map((it) => {
      const slug = it.slug || digestSlugFromUrl(it.url);
      const title = soften(it.title || '產業摘要');
      return `<li><a href="${DIGEST_DIR}/${slug}.html">${esc(title)}</a></li>`;
    })
    .join('');
  const block = `<!-- digest-static-index:start -->
            <noscript>
              <ul class="digest-static-index">${list || '<li>暫無摘要</li>'}</ul>
            </noscript>
            <div class="digest-static-index" hidden aria-hidden="true">
              <ul>${list || '<li>暫無摘要</li>'}</ul>
            </div>
            <!-- digest-static-index:end -->`;

  if (/<!-- digest-static-index:start -->[\s\S]*?<!-- digest-static-index:end -->/.test(html)) {
    html = html.replace(
      /<!-- digest-static-index:start -->[\s\S]*?<!-- digest-static-index:end -->/,
      block
    );
  } else {
    // 插在 digest-grid 之前
    html = html.replace(
      /<div class="digest-grid" id="digest-grid"/,
      `${block}\n            <div class="digest-grid" id="digest-grid"`
    );
  }
  fs.writeFileSync(blogPath, html, 'utf8');
}

/** 覆寫 blog.html 月報區塊內過期週報清單（標記外的 <ul>） */
export function updateBlogWeeklyStaticList(root, meta) {
  const blogPath = path.join(root, 'blog.html');
  if (!fs.existsSync(blogPath)) return;
  let html = fs.readFileSync(blogPath, 'utf8');
  const list = [];
  const seen = new Set();
  const add = (e) => {
    if (!e?.slug || seen.has(e.slug)) return;
    seen.add(e.slug);
    list.push(e);
  };
  if (meta?.latest) add(meta.latest);
  for (const h of meta?.history || []) add(h);
  const lis = list
    .slice(0, 4)
    .map((e) => `<li><a href="${esc(e.slug)}">${esc(e.title || e.slug)}</a></li>`)
    .join('');
  if (!lis) return;

  // 月報區塊內緊接月報連結後的第一個 ul
  html = html.replace(
    /(<!-- monthly-audit:start -->[\s\S]*?<p id="monthly-insights-latest">[\s\S]*?<\/p>\s*)<ul>[\s\S]*?<\/ul>/,
    `$1<ul>${lis}</ul>`
  );
  fs.writeFileSync(blogPath, html, 'utf8');
}

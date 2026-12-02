# 教練分享區 — 登入碼方案

靜態 GitHub Pages：**公開資料**人人可看；**限制內容**需本會發出的登入碼（瀏覽器 `sessionStorage`）。無需 Firebase。

## 流程

1. **公開區**（`coach-share.html`）：列出入門連結；訪客可用 WhatsApp **申請登入碼**
2. **登入**：輸入登入碼 → 進入 `coach-app/`
3. **限制內容**：深入 `sen-swim-*.html` 會呼叫 `CoachGate.requireCoachAccess()`；未登入導回分享區
4. **留言**：會員區表單以 WhatsApp 傳給本會（無雲端留言板）

## 更換登入碼

1. 計算 SHA-256 hex（小寫）：

```bash
node -e "console.log(require('crypto').createHash('sha256').update('你的新登入碼','utf8').digest('hex'))"
```

2. 更新 [`js/coach-gate.js`](../js/coach-gate.js) 內的 `PASS_HASH`
3. 推送後等 Pages 部署；關閉舊分頁後舊 session 即失效

**注意：** 靜態站無法做到真正「伺服器端保密」；登入碼＋`noindex` 是降低外洩與搜尋曝光。勿把含敏感學員資料的內容放上網。明文登入碼**不要**寫進倉庫。

## 門檻性質（必讀）

登入碼是**禮貌門檻／減少誤入**，不是機密級保護：

- 限制頁的**全文仍寫在公開部署的 HTML**；任何人可「檢視原始碼」或直接下載該 URL 讀到正文。
- `PASS_HASH` 在 [`js/coach-gate.js`](../js/coach-gate.js)，只能驗證輸入是否正確，無法阻止已取得 HTML 的人閱讀。
- 適合：教練教材、課堂策略等「不想被搜尋引擎／路過訪客輕易點開」的內容。
- **不適合**：學員個資、未公開教案、合約或必須保密的原文。此類內容不要放進 GitHub Pages 的 HTML。

若日後需要真保密，應改為登入後才由私密來源載入正文（或本機／內網教材），而不是只靠 `coach-gate.js`。

## 公開 vs 限制

| 類型 | 例子 | 門檻 |
|------|------|------|
| 公開 | `sen-guide`、第一次課、安全、自閉症／ADHD 家長向、`resources` | 無 |
| 限制 | 課堂結構、行為、溝通、感統細節、發展路徑等 | 登入碼（禮貌門檻，見上） |

重新產生限制頁：

```bash
node automation/generate-content-pages.mjs
```

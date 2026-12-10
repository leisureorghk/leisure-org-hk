# 自動化與 GitHub Actions 說明

## 這份文件在講什麼？

**`AUTOMATION.md` 只負責兩件事：**（1）要在 GitHub 哪裡填哪些 **Secrets**；（2）排程（每日摘要、每週專題、每月內容審計＋SEN 教師課程升級）各自做什麼。

**第一次把專案放上 GitHub**（建立倉庫、`git push`、開 Pages、開 Actions 寫入權限）請先看 **[GITHUB_SETUP.md](./GITHUB_SETUP.md)**，那份才是「從零到網站上線」的完整步驟。`AUTOMATION.md` 假設你**已經**有 GitHub 倉庫，只是要開自動化。

---

## 你要設定的其實只有這幾步（對照做即可）

1. **（若還沒做）** 依 `GITHUB_SETUP.md` 開好倉庫，並在 **Settings → Actions → General** 把 **Workflow permissions** 設成 **Read and write permissions**，否則排程無法直接 push `main`。
2. **（可選，但建議）** 打開瀏覽器 → 你的倉庫 → **Settings** → 左欄 **Secrets and variables** → **Actions** → **New repository secret**。
3. **若只要「每日產業摘要」且標題／摘要維持 RSS 原文語言**：**不必**新增任何 Secret；排程仍會跑，成功後**直接 push `main`** 更新 `data/sen-swim-digest.json` 並部署 Pages。
4. **若要「每週專題文章」、每月內容審計／SEN 課程升級，或「摘要英→繁」**：新增一筆 Secret，**Name** 填 `MINIMAX_API_KEY`，**Secret** 貼上你在 MiniMax 平台複製的金鑰；存檔即可。`daily-digest`、`weekly-article` 與 `monthly-content-audit`（含課程升級）會共用此金鑰。其餘 `MINIMAX_MODEL`、`MINIMAX_API_BASE` **可不填**（用預設即可）。**若本機或 Actions 出現 `401 invalid api key`，金鑰已確認無誤時**，請再新增 Secret **`MINIMAX_API_BASE`**，值設為 **`https://api.minimaxi.com/v1`**（與本機 PowerShell `$env:MINIMAX_API_BASE` 相同效果）。
5. 到倉庫 **Actions** 分頁，可手動點 **Run workflow** 測試 **Daily digest**、**Weekly featured article** 或 **Monthly content audit**（後者會一併跑 SEN 教師課程升級）。這三個排程成功後會 **直接更新 `main` 並部署 Pages**。

---

**本機改完如何同步到 GitHub Pages**：見 [`GITHUB_SETUP.md`](./GITHUB_SETUP.md) **第十節**。自動化讓網上比本機新時，在專案根目錄執行 `.\tools\sync-from-github.ps1` 即可把本機更新成 GitHub `main`。

## Repository secrets（在 GitHub 網頁上設定）

在 GitHub 倉庫 **Settings → Secrets and variables → Actions** 新增：

| Secret | 必填 | 說明 |
|--------|------|------|
| `MINIMAX_API_KEY` | 週報與每月審計必填；**摘要若要英→繁亦必填**（同一筆） | [MiniMax 平台](https://platform.minimax.io) 取得之 API Key；Bearer 驗證。 |
| `MINIMAX_MODEL` | 否 | 預設為 **`MiniMax-M4`**（旗艦）。若 Secret 仍設成舊的 `MiniMax-M3`／`MiniMax-M3.1-Flash`，會覆寫預設；要跟進 M4 請刪除該 Secret 或改成 `MiniMax-M4`。要省用量可改設 `MiniMax-M3.1-Flash`。 |
| `MINIMAX_REASONING_EFFORT` | 否 | 預設 **`low`**（M4／Flash 最低思考深度，省 reasoning token）。可選 `medium`／`high`／`xhigh`／`max`；**不可**設 `none`（平台會 400）。 |
| `MINIMAX_API_BASE` | 否 | 預設 `https://api.minimax.io`。部分帳戶／地區需改為 **`https://api.minimaxi.com/v1`** 才能通過驗證（否則可能出現 **401 invalid api key**）；設為此值時腳本會正確接上 `chat/completions`。 |
| `MINIMAX_COURSE_SVG` | 否 | 設為 `1` 才用 MiniMax 畫課程 SVG；**預設關閉**（本機範本圖）。 |
| `DIGEST_TRANSLATE_BODY` | 否 | 設為 `1` 才強制詳情頁長文翻譯；預設跟隨 `feed-sources.yaml` 的 `digestDetailTranslateMax`（現為 **0＝關閉**）。 |
| `INDEXNOW_KEY` | 否（建議） | [IndexNow](https://www.indexnow.org/) 金鑰（UUID 或任意字串）。**GitHub Secret 與網站根目錄 `{金鑰}.txt` 必須相同**；digest／週報 workflow 會用此金鑰通知 Bing 等引擎。 |

未設定 `MINIMAX_API_KEY` 時，`automation/weekly-article.mjs`、`automation/monthly-content-audit.mjs` 與 `automation/monthly-sen-course-upgrade.mjs` 會**安靜結束**（exit 0），不會更新內容檔案。`build-digest.mjs` 則不會翻譯，摘要 JSON 內標題／摘要維持 RSS 原文。

**官網部署（GitHub Pages）**：`www.leisure.org.hk` 已 CNAME 指向 `leisureorghk.github.io` 時，digest／週報 workflow 會在 push 後**自動部署 Pages**。若內容仍舊，請到 Actions 手動執行 **Deploy GitHub Pages** 或 **Daily RSS digest**（`workflow_dispatch` 會強制重新部署）。

## Workflows

| 檔案 | 排程 | 說明 |
|------|------|------|
| [`.github/workflows/daily-digest.yml`](.github/workflows/daily-digest.yml) | 每日 UTC 01:00（約香港 09:00） | 執行 `automation/build-digest.mjs`，更新 [`data/sen-swim-digest.json`](data/sen-swim-digest.json)、搜尋索引／llms／sitemap，可選 IndexNow，**直接 commit 並 push 到 `main`**（觸發 Pages 部署；無需手動合併 PR）。 |
| [`.github/workflows/weekly-article.yml`](.github/workflows/weekly-article.yml) | 每週一 UTC 03:00（約香港 11:00） | 執行 `automation/weekly-article.mjs`，成功後 **直接 push 到 `main`**（含 `blog-weekly-*.html`、sitemap、rss、llms、社群文案、IndexNow），並部署 Pages。建議發布前快速閱讀週報文稿。 |
| [`.github/workflows/monthly-content-audit.yml`](.github/workflows/monthly-content-audit.yml) | 每月 28 日 UTC 03:00（約香港 11:00） | 執行 `automation/monthly-content-audit.mjs`：消化當月週報與 RSS 摘要，更新家長月報、首頁／服務／資源／專欄標記區塊、SEN 專頁補充 FAQ；接著執行 `automation/monthly-sen-course-upgrade.mjs`：逐步升級 `Learn/特殊需要人士教師課程`（每月約 1 單元，可增章／教學 SVG），並把精簡 FAQ 寫入現有 `sen-*.html`；再套用 SEO／IndexNow，**直接 push `main` 並部署**。不改收費、電話、預約表。 |
| [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) | `main` push；digest／週報／每月審計成功後 | **唯一** Pages 部署：rsync 排除 `Learn/`、`private/`、`docs/`、`tools/` 後上傳 `_site`（concurrency `pages`）。摘要／週報／月審 **不再** 自行上傳整倉。 |

digest、週報與每月審計 workflow 皆支援 **Actions 手動執行**（`workflow_dispatch`）。內容 push 後由 **Deploy GitHub Pages** 部署；若僅要重部署可手動跑該 workflow。

## 審核與合規建議

1. **每日 digest**：已自動 push 至 `main` 並部署 Pages；若需抽查，可在 Actions 日誌或 `data/sen-swim-digest.json` 的 `updatedAt` 確認。排程會為本批摘要產出可索引靜態頁 `digest/{slug}.html`（只含標題與短摘要＋原文連結），並寫入 sitemap／RSS；**不轉載 RSS 全文**。掉出本批的舊摘要頁會刪除。
2. **每週專題**：務必由機構負責人閱讀全文；頁面已含「非抄襲／參考來源」聲明，仍可能有事實錯誤。產文時一併產出 LinkedIn／WhatsApp **可複製短文**（`data/weekly-social-copy.txt` 與文章頁分享列）；**不接自動發文 API**。
3. **每月內容審計**：會改常駐說明與 FAQ 補充，但凍結收費／聯絡；hub 區塊改由本機產生（省 token），模型只產月報與 `sen-guide` extras。建議抽查 `data/monthly-audit-log.json` 與當月 `monthly-insights-YYYY-MM.html`。
4. **每月 SEN 教師課程升級**：會改寫 `Learn/特殊需要人士教師課程` 內選定單元（備份於 `history/YYYY-MM/`）、更新 `course-knowledge.json`，並精簡寫入對應 `sen-*.html` FAQ。預設不呼叫 MiniMax 畫 SVG、不強制重產粵語講稿。建議抽查 `data/sen-course-upgrade-log.json` 與該月升級單元 HTML。網上經 **[教練分享區](./coach-share.html)**（登入碼護欄）進入；教材隨 `main`／Pages 部署一併上線。
5. **著作權**：摘要僅使用 RSS 之標題與短描述並連結至原文；站內不轉載全文。週報為模型依摘要**改寫與在地化**之文稿，文末列出參考連結。

## 本機執行

見 [`automation/README.md`](automation/README.md)。

## 失敗重試

- RSS 單一來源失敗時，`build-digest.mjs` 會記錄於 log 並繼續其他來源。
- MiniMax 請求失敗時 `weekly-article.mjs` 以 **exit 1** 結束，該次 workflow 顯示失敗，可於 Actions 介面重跑。
- `monthly-content-audit.mjs` 在模型失敗時會改用本機摘要仍寫出月報；未設金鑰則略過。
- `monthly-sen-course-upgrade.mjs` 未設金鑰則安靜略過；模型失敗時 workflow 該步會失敗（可於 Actions 重跑）；升級前單元會備份至 `Learn/特殊需要人士教師課程/history/YYYY-MM/`。
- MiniMax 出現 **`401`／`invalid api key`** 而金鑰種類與複製內容已確認正確時：本機設 `$env:MINIMAX_API_BASE="https://api.minimaxi.com/v1"`（或 bash `export …`）後重跑；GitHub 則新增 Repository secret **`MINIMAX_API_BASE`** 同上值，再 **Re-run workflow**。

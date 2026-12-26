---
name: news-anchor-broadcast
description: 維護 Google 新聞虛擬主播：改寫播報稿、選擇朗讀聲、更新語音引擎。當使用者要改新聞播報、主播聲音、朗讀或 docs/news-anchor 時使用。
---

# 新聞主播播報

## 何時使用

- 改寫播報稿、調整口語或長輩慢讀
- 更換朗讀聲、語音引擎、Azure／Gemini 金鑰說明
- 修改 `docs/news-anchor/`

## 必守

- 介面、提示、錯誤訊息一律繁體中文
- 金鑰只存在使用者本機，不可寫進程式或提交 GitHub
- 播報稿不可編造新聞沒提供的細節
- 改程式後把 `docs/news-anchor/sw.js` 的快取名稱加一號

## 播報稿

1. 先抓新聞原文摘要，再改寫成適合朗讀的稿
2. 改寫模式：
   - `news`：專業快報
   - `plain`：口語好懂
   - `slow`：長輩慢讀，短句、多停頓
3. 有 Gemini 金鑰時走改寫；失敗或無金鑰時用本機模板
4. 連接詞用「首先／接著／另外／最後」，不要「第1則、第2則」

## 朗讀聲

優先順序由使用者選擇：

1. **Gemini 朗讀聲**：需 Gemini 金鑰；女聲建議 Kore，男聲建議 Charon；模型 `gemini-3.8-flash-lite-tts`，備援 `gemini-3.8-flash-tts`
2. **Azure Speech**：需 Speech 金鑰；台灣語音 `zh-TW-HsiaoChenNeural`、`zh-TW-HsiaoYuNeural`、`zh-TW-YunJheNeural`
3. **系統語音**：免費備援

Gemini 朗讀失敗時改回系統語音，並用繁中說明原因。

## 驗收

1. 打開 `docs/news-anchor/index.html`
2. 按「產生播報稿」，確認是繁中口語稿
3. 切換改寫模式後按「改寫目前播報稿」
4. 按「試聽自然口吻」，確認有聲音或出現清楚的失敗說明
5. 正式網址：https://copyshae.github.io/-/news-anchor/

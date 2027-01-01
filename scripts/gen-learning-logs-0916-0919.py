#!/usr/bin/env python3
"""Generate 0916–0919 learning logs. Continues after 0915, one theme per day."""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGETS = [
    ROOT / "docs/directory/202609",
    ROOT / "_export/hello-world/directory/202609",
]

STYLE = """    :root {
      --ink: #1a1f1c; --paper: #e8efe6; --accent: #2d6a4f; --muted: #4a5c52; --line: rgba(45, 106, 79, 0.2);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh; font-family: "DM Sans", sans-serif; color: var(--ink); line-height: 1.7;
      background:
        radial-gradient(ellipse 80% 50% at 10% 0%, rgba(149, 213, 178, 0.35), transparent 55%),
        linear-gradient(160deg, #f4faf6 0%, var(--paper) 50%, #d8e8dc 100%);
    }
    .wrap { max-width: 52rem; margin: 0 auto; padding: 2rem 1.35rem 4rem; }
    .nav { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 2rem; font-size: 0.95rem; }
    .nav a { color: var(--accent); text-decoration: none; font-weight: 500; }
    .nav a:hover { text-decoration: underline; text-underline-offset: 0.2em; }
    article {
      background: rgba(255,255,255,0.55); border: 1px solid var(--line); padding: 1.75rem 1.5rem 2.5rem;
    }
    h1 {
      font-family: "Instrument Serif", Georgia, serif; font-size: clamp(1.45rem, 4.5vw, 2rem);
      font-weight: 400; color: var(--accent); line-height: 1.35; margin-bottom: 0.75rem;
    }
    .lead { color: var(--muted); margin-bottom: 1.5rem; }
    h2 {
      font-family: "Instrument Serif", Georgia, serif; font-size: 1.3rem; font-weight: 400;
      color: var(--accent); margin: 1.75rem 0 0.85rem; padding-top: 0.75rem; border-top: 1px solid var(--line);
    }
    ul, ol { margin: 0.5rem 0 0.85rem 1.35rem; }
    li { margin: 0.3rem 0; }
    code { font-size: 0.9em; background: rgba(45,106,79,0.1); padding: 0.1em 0.35em; }
    a.inline { color: var(--accent); word-break: break-all; }
    .callout {
      margin: 1rem 0; padding: 0.85rem 1rem; border-left: 3px solid var(--accent);
      background: rgba(45,106,79,0.08); font-size: 0.95rem;
    }
    .note { font-size: 0.85rem; color: var(--muted); margin-top: 1rem; }
    .chain {
      margin: 1rem 0 0; padding: 0.85rem 1rem; background: rgba(255,255,255,0.65);
      border: 1px dashed var(--line); font-size: 0.92rem;
    }"""

CHAIN_ITEMS = []
for n in range(30, 32):
    CHAIN_ITEMS.append((f"08{n}", f"../202608/202608{n}-learning-log.html"))
for n in range(1, 20):
    CHAIN_ITEMS.append((f"09{n:02d}", f"./202609{n:02d}-learning-log.html"))


def chain_html() -> str:
    links = " →\n        ".join(
        f'<a class="inline" href="{href}">{label}</a>' for label, href in CHAIN_ITEMS
    )
    return (
        '<div class="chain">\n'
        "        <strong>日期連續（依主題一天接一天）</strong>：\n"
        f"        {links}\n"
        '        ｜<a class="inline" href="../index.html">學習日誌首頁</a>\n'
        "      </div>"
    )


LOGS = [
    {
        "day": "16",
        "title": "每日14樣功課內容改寫",
        "prev": ("15", "0915 雙目錄可滑動點選", "./20260915-learning-log.html"),
        "next": ("17", "0917 錯題成因台", "./20260917-learning-log.html"),
        "app": "https://copyshae.github.io/-/daily-14/",
        "app_label": "開啟每日14樣功課",
        "lead": "接日誌 <a class=\"inline\" href=\"./20260915-learning-log.html\">0915 雙目錄</a>。本日依最新清單改寫每日 14 樣功課，完整版與簡易版分開記錄。",
        "sections": """
      <h2>一｜十四樣</h2>
      <ol>
        <li>基本潛修步驟一：懺悔心法 加 發願 加 行願</li>
        <li>基本潛修步驟二：愛與感恩心法 加 秒秒感恩</li>
        <li>基本潛修步驟三：太陽心法</li>
        <li>看弟子規影片 1 集或以上</li>
        <li>聆聽超碼歌曲 3 次以上</li>
        <li>照鏡子</li>
        <li>閱讀超碼書籍、聆聽網路學習音檔</li>
        <li>寫心得</li>
        <li>參加每週網路共修</li>
        <li>隨時度人</li>
        <li>做到去我</li>
        <li>積極營造生活</li>
        <li>秒秒 GPS、秒秒轉念</li>
        <li>從生活中隨機參悟空</li>
      </ol>

      <h2>二｜入口</h2>
      <ul>
        <li>完整版：<a class="inline" href="https://copyshae.github.io/-/daily-14/">https://copyshae.github.io/-/daily-14/</a></li>
        <li>簡易版：<a class="inline" href="https://copyshae.github.io/-/daily-14/simple/">https://copyshae.github.io/-/daily-14/simple/</a></li>
        <li>舊勾選不延用，避免編號錯位。網址須打 <strong>copyshae</strong>（有 co）。</li>
      </ul>
""",
    },
    {
        "day": "17",
        "title": "錯題成因台",
        "prev": ("16", "0916 每日14樣功課", "./20260916-learning-log.html"),
        "next": ("18", "0918 手機空間清理", "./20260918-learning-log.html"),
        "app": "https://copyshae.github.io/-/error-cause/",
        "app_label": "開啟錯題成因台",
        "lead": "接日誌 <a class=\"inline\" href=\"./20260916-learning-log.html\">0916 每日14樣</a>。本日新增錯題成因台，依座號分出概念、計算、粗心，並產出明日 3 題補強。",
        "sections": """
      <h2>一｜做法</h2>
      <ul>
        <li>只用座號，不存姓名。</li>
        <li>可從習作批改進度匯入、貼上文字，或拍照／上傳卷面（掃描王）。</li>
        <li>金鑰與習作批改共用，存在這台裝置，不上傳。</li>
        <li>可看整班摘要，也可儲存或匯出單一 JSON。</li>
      </ul>

      <h2>二｜入口</h2>
      <ul>
        <li>主頁：<a class="inline" href="https://copyshae.github.io/-/error-cause/">https://copyshae.github.io/-/error-cause/</a></li>
        <li>加入主畫面：<a class="inline" href="https://copyshae.github.io/-/error-cause/share.html">https://copyshae.github.io/-/error-cause/share.html</a></li>
      </ul>
""",
    },
    {
        "day": "18",
        "title": "手機空間清理",
        "prev": ("17", "0917 錯題成因台", "./20260917-learning-log.html"),
        "next": ("19", "0919 天圓文化歌曲", "./20260919-learning-log.html"),
        "app": "https://copyshae.github.io/-/phone-clean/",
        "app_label": "開啟清理手機空間",
        "lead": "接日誌 <a class=\"inline\" href=\"./20260917-learning-log.html\">0917 錯題成因台</a>。本日加上清理手機空間頁，協助在備份之後釋放本機照片與本站快取。",
        "sections": """
      <h2>一｜做法</h2>
      <ul>
        <li>先開 Google 相簿雲端備份與權限，再釋放本機照片。</li>
        <li>權限被拒時，到系統設定改回允許後重開。</li>
        <li>也可清本站快取。網頁無法直接改手機系統權限。</li>
      </ul>

      <h2>二｜入口</h2>
      <ul>
        <li>主頁：<a class="inline" href="https://copyshae.github.io/-/phone-clean/">https://copyshae.github.io/-/phone-clean/</a></li>
        <li>加入主畫面：<a class="inline" href="https://copyshae.github.io/-/phone-clean/share.html">https://copyshae.github.io/-/phone-clean/share.html</a></li>
      </ul>
""",
    },
    {
        "day": "19",
        "title": "天圓文化歌曲",
        "prev": ("18", "0918 手機空間清理", "./20260918-learning-log.html"),
        "next": None,
        "app": "https://copyshae.github.io/-/tianyuan-songs/",
        "app_label": "開啟天圓文化歌曲",
        "lead": "接日誌 <a class=\"inline\" href=\"./20260918-learning-log.html\">0918 手機空間清理</a>。本日把天圓文化歌曲做成可點選播放頁，手機與筆電視窗都能用。",
        "sections": """
      <h2>一｜播放</h2>
      <ul>
        <li>曲庫 204 首，可點清單、搜尋、分類、連播、伴唱。</li>
        <li>優先連播：注入彩虹、富有、美麗天堂，各 3 次。</li>
        <li>手機改在本頁播放影片，避免畫面轉一下就變黑。</li>
        <li>筆電可用電腦視窗版，並可建立桌面捷徑。</li>
      </ul>

      <h2>二｜投影</h2>
      <ul>
        <li>按「投影到這台電視」後，選 <strong>MiraAir-A12BC5</strong>，不要選 HomePod。</li>
        <li>手機與電視需在同一個 Wi-Fi。網頁無法代替手機在清單中選定電視。</li>
      </ul>

      <h2>三｜入口</h2>
      <ul>
        <li>手機完整版：<a class="inline" href="https://copyshae.github.io/-/tianyuan-songs/">https://copyshae.github.io/-/tianyuan-songs/</a></li>
        <li>電腦視窗版：<a class="inline" href="https://copyshae.github.io/-/tianyuan-songs/desktop/">https://copyshae.github.io/-/tianyuan-songs/desktop/</a></li>
        <li>簡易版：<a class="inline" href="https://copyshae.github.io/-/tianyuan-songs/simple/">https://copyshae.github.io/-/tianyuan-songs/simple/</a></li>
        <li>程式：<code>TianyuanSongs.play("注入彩虹")</code> 或網址 <code>?play=歌名</code>。</li>
      </ul>
""",
    },
]


def page(log: dict) -> str:
    day = log["day"]
    stamp = f"202609{day}"
    url = f"https://copyshae.github.io/-/directory/202609/{stamp}-learning-log.html"
    prev_label, prev_title, prev_href = log["prev"][1], log["prev"][1], log["prev"][2]
    nav_next = ""
    note_next = ""
    if log["next"]:
        note_next = f'｜下一則：<a class="inline" href="{log["next"][2]}">{log["next"][1]}</a>'
    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{stamp} 學習日誌・{log["title"]}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Instrument+Serif&display=swap" rel="stylesheet" />
  <style>
{STYLE}
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="../../index.html">← 習作工具首頁</a>
      <a href="../index.html">← 學習日誌首頁</a>
      <a href="./index.html">← 本月列表</a>
      <a href="{log["app"]}">{log["app_label"]}</a>
    </nav>
    <article>
      <h1>{stamp} {log["title"]}</h1>
      <p class="lead">{log["lead"]}</p>
      <div class="callout"><strong>手機立刻可開（免開電腦；網址須有 <code>co</code>：copyshae）：</strong><br />
        本篇：<a class="inline" href="{url}">{url}</a><br />
        App：<a class="inline" href="{log["app"]}">{log["app"]}</a>
      </div>
{log["sections"]}
      {chain_html()}
      <p class="note">
        本篇：<a class="inline" href="{url}">{url}</a>
        ｜上一則：<a class="inline" href="{log["prev"][2]}">{log["prev"][1]}</a>
        {note_next}
        ｜App：<a class="inline" href="{log["app"]}">{log["app"]}</a>
        ｜<a class="inline" href="../index.html">學習日誌首頁</a>
      </p>
    </article>
  </div>
</body>
</html>
"""


def main() -> None:
    for folder in TARGETS:
        folder.mkdir(parents=True, exist_ok=True)
        for log in LOGS:
            path = folder / f"202609{log['day']}-learning-log.html"
            path.write_text(page(log), encoding="utf-8")
            print(path)


if __name__ == "__main__":
    main()

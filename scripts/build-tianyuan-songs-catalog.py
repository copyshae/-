#!/usr/bin/env python3
"""從公開 Google Drive 資料夾建立「天圓文化歌曲」曲庫 catalog.json。

不需 API 金鑰：讀取 embeddedfolderview 與巢狀資料夾清單。
"""
from __future__ import annotations

import html
import json
import re
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "tianyuan-songs" / "catalog.json"
FOLDER_ID = "1ktDtqFbOfNW8h0hlA1dQpLb1RQo1XiVv"
FOLDER_URL = "https://drive.google.com/drive/folders/" + FOLDER_ID
UA = "Mozilla/5.0 (compatible; tianyuan-songs-catalog/1.0)"

ENTRY_RE = re.compile(
    r'<div class="flip-entry" id="entry-([^"]+)"[\s\S]*?<div class="flip-entry-title">([^<]*)</div>'
)
PRIORITY_NAMES = {"注入彩虹": 3, "富有": 3, "美麗天堂": 3}
PRIORITY_ORDER = {"注入彩虹": 0, "富有": 1, "美麗天堂": 2}


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.read().decode("utf-8", "replace")


def list_folder(folder_id: str) -> list[dict]:
    raw = fetch("https://drive.google.com/embeddedfolderview?id=" + folder_id)
    items = []
    for eid, title in ENTRY_RE.findall(raw):
        start = raw.find(f'id="entry-{eid}"')
        chunk = raw[start : start + 1800]
        kind = "folder" if "folders/" in chunk else "file"
        items.append({"id": eid, "name": html.unescape(title).strip(), "kind": kind})
    return items


def strip_ext(name: str) -> str:
    return re.sub(r"\.(mp4|m4v|mov|webm|mp3|m4a)$", "", name, flags=re.I).strip()


def song_name(file_name: str) -> str:
    base = strip_ext(file_name)
    m = re.search(r"〈([^〉]+)〉", base)
    if m:
        return re.sub(r"\s+", "", m.group(1)).strip()
    if base.startswith("太陽盛德導師作品"):
        m = re.search(r"〈([^〉]+)〉", base)
        if m:
            return re.sub(r"\s+", "", m.group(1)).strip()
    head = re.split(r"[＿_｜|]", base, maxsplit=1)[0].strip()
    return re.sub(r"\s+", "", head) or base


def detect_kind(file_name: str, folder: str) -> str:
    text = file_name + " " + folder
    if "前導" in folder or "前導片" in file_name:
        return "intro"
    if re.search(r"伴奏", text):
        return "karaoke"
    if re.search(r"演奏版", text) and "人聲" not in text:
        return "instrumental"
    return "vocal"


def detect_performer(file_name: str, kind: str) -> tuple[str, str]:
    text = strip_ext(file_name)
    if kind == "intro":
        return "intro", "前導片"
    if kind in {"karaoke", "instrumental"}:
        return "karaoke", "伴奏／演奏"
    if re.search(r"太陽盛德導師|導師演唱|導師演唱版|_導師", text):
        return "master", "太陽盛德導師"
    labels = [
        "佳潔", "莉君", "甲子慧", "嘉玲", "依蓮", "翊恩", "若陽", "御風",
        "夢棠", "沐瑤", "沐晴", "秋棠", "晴嵐", "詩妍", "烏日高娃",
    ]
    found = [lb for lb in labels if lb in text]
    if found:
        return "other", "、".join(found)
    return "other", "其他演唱者"


def karaoke_key(song: dict) -> str:
    return song.get("name") or ""


def build_songs(files: list[dict]) -> list[dict]:
    songs = []
    for item in files:
        file_name = item["name"]
        folder = item.get("folder") or ""
        kind = detect_kind(file_name, folder)
        performer, performer_label = detect_performer(file_name, kind)
        name = song_name(file_name)
        if kind == "intro":
            name = strip_ext(file_name)
        title = strip_ext(file_name)
        songs.append(
            {
                "id": item["id"],
                "name": name,
                "title": title,
                "fileName": file_name,
                "folder": folder,
                "kind": kind,
                "performer": performer,
                "performerLabel": performer_label,
                "repeat": PRIORITY_NAMES.get(name, 1) if kind == "vocal" else 1,
                "size": int(item.get("size") or 0),
                "previewUrl": f"https://drive.google.com/file/d/{item['id']}/preview",
                "openUrl": f"https://drive.google.com/file/d/{item['id']}/view",
                "mediaUrl": (
                    "https://drive.usercontent.google.com/download?id="
                    + item["id"]
                    + "&export=download&confirm=t"
                ),
            }
        )

    by_name: dict[str, list[dict]] = {}
    for s in songs:
        if s["kind"] in {"karaoke", "instrumental"}:
            by_name.setdefault(karaoke_key(s), []).append(s)

    for s in songs:
        if s["kind"] != "vocal":
            continue
        cands = by_name.get(s["name"]) or []
        karaoke = next((c for c in cands if c["kind"] == "karaoke"), None)
        instrumental = next((c for c in cands if c["kind"] == "instrumental"), None)
        pick = karaoke or instrumental
        if pick:
            s["karaokeId"] = pick["id"]
            s["karaokeTitle"] = pick["title"]
    return songs


def sort_songs(songs: list[dict]) -> list[dict]:
    kind_order = {"vocal": 0, "karaoke": 1, "instrumental": 2, "intro": 3}

    def key(s: dict):
        pri = 0 if s.get("repeat") == 3 else 1
        pri_rank = PRIORITY_ORDER.get(s.get("name") or "", 9)
        vocal_rank = 0 if s.get("performer") == "master" else 1
        return (
            pri,
            pri_rank,
            kind_order.get(s.get("kind"), 9),
            vocal_rank,
            s.get("name") or "",
            s.get("performerLabel") or "",
            s.get("title") or "",
        )

    return sorted(songs, key=key)


def collect_files() -> list[dict]:
    files: list[dict] = []
    root_items = list_folder(FOLDER_ID)
    for item in root_items:
        if item["kind"] == "folder":
            nested = list_folder(item["id"])
            for n in nested:
                if n["kind"] == "folder":
                    for sub in list_folder(n["id"]):
                        if sub["kind"] == "file":
                            files.append({**sub, "folder": item["name"] + "/" + n["name"]})
                else:
                    files.append({**n, "folder": item["name"]})
        else:
            files.append({**item, "folder": ""})
    return files


def main() -> int:
    files = collect_files()
    songs = sort_songs(build_songs(files))
    counts = {
        "all": len(songs),
        "vocal": sum(1 for s in songs if s["kind"] == "vocal"),
        "master": sum(1 for s in songs if s["kind"] == "vocal" and s["performer"] == "master"),
        "other": sum(1 for s in songs if s["kind"] == "vocal" and s["performer"] == "other"),
        "karaoke": sum(1 for s in songs if s["kind"] in {"karaoke", "instrumental"}),
        "intro": sum(1 for s in songs if s["kind"] == "intro"),
    }
    catalog = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "name": "天圓文化歌曲",
        "sourceFolderId": FOLDER_ID,
        "sourceFolderUrl": FOLDER_URL,
        "sourceFolderName": "2026_12/19_20遊覽車蜜之歌",
        "counts": counts,
        "songs": songs,
        "api": {
            "playQuery": "?play=歌曲名稱或檔案編號",
            "js": "window.TianyuanSongs.play(idOrName)",
            "catalog": "./catalog.json",
        },
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT} ({counts['all']} files)")
    print(json.dumps(counts, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

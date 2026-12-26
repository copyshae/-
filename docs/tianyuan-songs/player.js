/* 天圓文化歌曲：選單點選、連播、程式操作 */
(function () {
  const body = document.body;
  const MODE = body.dataset.mode || "full";
  const CATALOG_URL = body.dataset.catalog || "./catalog.json";
  const STORE = "tianyuan-songs-" + MODE;

  const $ = (id) => document.getElementById(id);

  let catalog = { songs: [] };
  let filter = "all";
  let query = "";
  let queue = [];
  let qIndex = 0;
  let autoPlay = false;
  let useKaraoke = false;
  let current = null;
  let usingIframe = false;

  function songs() {
    return catalog.songs || [];
  }

  function visibleSongs() {
    const q = query.trim().toLowerCase();
    return songs().filter((s) => {
      if (filter === "master" && !(s.kind === "vocal" && s.performer === "master")) return false;
      if (filter === "other" && !(s.kind === "vocal" && s.performer === "other")) return false;
      if (filter === "karaoke" && !(s.kind === "karaoke" || s.kind === "instrumental")) return false;
      if (filter === "intro" && s.kind !== "intro") return false;
      if (filter === "vocal" && s.kind !== "vocal") return false;
      if (!q) return true;
      const blob = [s.name, s.title, s.fileName, s.performerLabel, s.folder].join(" ").toLowerCase();
      return blob.indexOf(q) !== -1;
    });
  }

  function findSong(idOrName) {
    if (!idOrName) return null;
    const key = String(idOrName).trim();
    const list = songs();
    return (
      list.find((s) => s.id === key) ||
      list.find((s) => s.name === key) ||
      list.find((s) => s.title === key) ||
      list.find((s) => (s.name || "").indexOf(key) !== -1) ||
      list.find((s) => (s.title || "").indexOf(key) !== -1) ||
      null
    );
  }

  function mediaFileId(song, karaoke) {
    if (!song) return "";
    if (karaoke && song.karaokeId) return song.karaokeId;
    return song.id;
  }

  function mediaUrl(song, karaoke) {
    const id = mediaFileId(song, karaoke);
    if (!id) return "";
    return "https://www.googleapis.com/drive/v3/files/" + id + "?alt=media&key=AIzaSyAWGrfCCr7albM3lmCc937gx4uIphbpeKQ&filename=song.mp4";
  }

  function previewUrl(song, karaoke) {
    const id = karaoke && song.karaokeId ? song.karaokeId : song.id;
    return "https://drive.google.com/file/d/" + id + "/preview";
  }

  const PRIORITY_ORDER = ["注入彩虹", "富有", "美麗天堂"];

  function priorityRank(song) {
    const i = PRIORITY_ORDER.indexOf(song && song.name);
    return i < 0 ? 99 : i;
  }

  function buildQueue(list) {
    const src = list || songs();
    const ordered = [];
    const add = (s, times) => {
      const n = times || 1;
      for (let i = 0; i < n; i++) {
        ordered.push({ song: s, pass: i + 1, total: n });
      }
    };
    src
      .filter((s) => s.kind === "vocal" && s.repeat === 3)
      .slice()
      .sort((a, b) => priorityRank(a) - priorityRank(b))
      .forEach((s) => add(s, 3));
    src.filter((s) => s.kind === "vocal" && s.repeat !== 3 && s.performer === "master").forEach((s) => add(s, 1));
    src.filter((s) => s.kind === "vocal" && s.repeat !== 3 && s.performer !== "master").forEach((s) => add(s, 1));
    src.filter((s) => s.kind === "intro").forEach((s) => add(s, 1));
    return ordered;
  }

  function setStatus(text) {
    if ($("statusLine")) $("statusLine").textContent = text || "";
  }

  function kindLabel(s) {
    if (!s) return "";
    if (s.kind === "intro") return "前導片";
    if (s.kind === "karaoke") return "伴奏";
    if (s.kind === "instrumental") return "演奏";
    if (s.performer === "master") return "導師親唱";
    return s.performerLabel || "其他演唱者";
  }

  function renderSelect() {
    const sel = $("songSelect");
    if (!sel) return;
    const list = visibleSongs();
    const groups = [
      { label: "優先連播 ×3", items: list.filter((s) => s.kind === "vocal" && s.repeat === 3).slice().sort((a, b) => priorityRank(a) - priorityRank(b)) },
      { label: "導師親唱", items: list.filter((s) => s.kind === "vocal" && s.repeat !== 3 && s.performer === "master") },
      { label: "其他演唱者", items: list.filter((s) => s.kind === "vocal" && s.repeat !== 3 && s.performer === "other") },
      { label: "伴奏／演奏", items: list.filter((s) => s.kind === "karaoke" || s.kind === "instrumental") },
      { label: "前導片", items: list.filter((s) => s.kind === "intro") },
    ];
    let html = '<option value="">— 請選擇歌曲 —</option>';
    groups.forEach((g) => {
      if (!g.items.length) return;
      html += '<optgroup label="' + g.label + "（" + g.items.length + '）">';
      g.items.forEach((s) => {
        html += '<option value="' + s.id + '">' + escapeHtml(s.name) + "（" + escapeHtml(kindLabel(s)) + "）</option>";
      });
      html += "</optgroup>";
    });
    sel.innerHTML = html;
    if (current && list.some((s) => s.id === current.id)) sel.value = current.id;
    if ($("listCount")) $("listCount").textContent = "（共 " + list.length + " 首）";
  }

  function renderList() {
    const box = $("songList");
    if (!box) return;
    const list = visibleSongs();
    if (!list.length) {
      box.innerHTML = '<p class="empty">此分類沒有符合的歌曲</p>';
      return;
    }
    box.innerHTML = list
      .map((s) => {
        const on = current && current.id === s.id ? " active" : "";
        return (
          '<button type="button" class="song-item' +
          on +
          '" data-id="' +
          s.id +
          '"><span class="t">' +
          escapeHtml(s.name) +
          '</span><span class="m">' +
          escapeHtml(s.title) +
          " · " +
          escapeHtml(kindLabel(s)) +
          "</span></button>"
        );
      })
      .join("");
    const active = box.querySelector(".song-item.active");
    if (active) active.scrollIntoView({ block: "nearest" });
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function updateNow() {
    const item = queue[qIndex];
    const song = (item && item.song) || current;
    if ($("nowTitle")) $("nowTitle").textContent = song ? song.name : "準備播放";
    if ($("nowMeta")) {
      if (!song) $("nowMeta").textContent = "請從選單點選歌曲";
      else {
        const rep = item && item.total > 1 ? "（第 " + item.pass + " 次／共 " + item.total + " 次）" : "";
        $("nowMeta").textContent =
          "第 " +
          (qIndex + 1) +
          "／" +
          Math.max(queue.length, 1) +
          " 段 · " +
          kindLabel(song) +
          (useKaraoke && song.karaokeId ? " · 伴唱" : "") +
          rep +
          " · " +
          song.title;
      }
    }
    if ($("nowLine") && song) {
      $("nowLine").innerHTML = "<strong>" + escapeHtml(song.name) + "</strong> · " + escapeHtml(kindLabel(song));
    }
    if ($("progressFill")) {
      $("progressFill").style.width = queue.length ? ((qIndex + 1) / queue.length) * 100 + "%" : "0%";
    }
    if ($("btnPrev")) $("btnPrev").disabled = qIndex <= 0;
    if ($("btnNext")) $("btnNext").disabled = qIndex >= queue.length - 1;
    if ($("btnKaraoke")) {
      const hasK = !!(song && song.karaokeId);
      $("btnKaraoke").disabled = !hasK;
      $("btnKaraoke").classList.toggle("karaoke-on", useKaraoke && hasK);
      $("btnKaraoke").textContent = useKaraoke && hasK ? "🎵 伴唱中" : "🎵 伴唱";
    }
    if ($("songSelect") && song) {
      if ([].some.call($("songSelect").options, (o) => o.value === song.id)) $("songSelect").value = song.id;
    }
    renderList();
  }

  function showVideo() {
    const video = $("video");
    const frame = $("driveFrame");
    if (video) {
      video.hidden = usingIframe;
      video.style.display = usingIframe ? "none" : "block";
    }
    if (frame) {
      frame.hidden = !usingIframe;
      frame.style.display = usingIframe ? "block" : "none";
    }
  }

  function playSongObj(song, play) {
    if (!song) {
      setStatus("找不到此歌曲");
      return false;
    }
    current = song;
    usingIframe = false;
    const video = $("video");
    const frame = $("driveFrame");
    setStatus("切換：" + song.name + (useKaraoke && song.karaokeId ? "（伴唱）" : ""));
    updateNow();
    try {
      localStorage.setItem(STORE + "-last", song.id);
    } catch (_) {}

    if (frame) frame.src = "about:blank";
    if (!video) {
      fallbackIframe();
      return true;
    }
    video.src = mediaUrl(song, useKaraoke);
    video.load();
    showVideo();
    if (play) {
      const p = video.play();
      if (p && p.catch) p.catch(() => setStatus("請再按一次「播放」"));
      else setStatus("正在播放「" + song.name + "」");
    } else {
      setStatus("已載入「" + song.name + "」，按「播放」開始");
    }
    if (history.replaceState) {
      const u = new URL(location.href);
      u.searchParams.set("play", song.id);
      history.replaceState(null, "", u.pathname + u.search);
    }
    return true;
  }

  function fallbackIframe() {
    if (!current) return;
    usingIframe = true;
    const frame = $("driveFrame");
    if (!frame) return;
    frame.src = previewUrl(current, useKaraoke);
    showVideo();
    setStatus("正在播放「" + current.name + "」。若畫面變黑，請再按「播放」。");
  }

  function playById(idOrName, play) {
    const song = findSong(idOrName);
    if (!song) {
      setStatus("找不到：" + idOrName);
      return false;
    }
    let i = queue.findIndex((q) => q.song.id === song.id);
    if (i < 0) {
      queue.splice(Math.min(qIndex + 1, queue.length), 0, { song: song, pass: 1, total: 1 });
      i = Math.min(qIndex + 1, queue.length - 1);
    }
    qIndex = i;
    autoPlay = play !== false;
    return playSongObj(song, play !== false);
  }

  function jumpTo(i, play) {
    if (i < 0 || i >= queue.length) return;
    qIndex = i;
    playSongObj(queue[qIndex].song, play !== false);
  }

  function playerShell() {
    return document.querySelector(".player-shell") || document.querySelector(".player");
  }

  function isFullscreen() {
    const shell = playerShell();
    return !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      (shell && shell.classList.contains("is-full"))
    );
  }

  function syncFullscreenBtn() {
    const btn = $("btnFullscreen");
    if (!btn) return;
    btn.textContent = isFullscreen() ? "⛶ 離開全螢幕" : "⛶ 全螢幕";
  }

  function toggleFullscreen() {
    const shell = playerShell();
    const frame = $("driveFrame");
    if (!shell) return;
    if (isFullscreen()) {
      shell.classList.remove("is-full");
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit && (document.fullscreenElement || document.webkitFullscreenElement)) {
        try { exit.call(document); } catch (_) {}
      }
      syncFullscreenBtn();
      return;
    }
    if (!current) {
      setStatus("請先選擇歌曲");
      return;
    }
    shell.classList.add("is-full");
    const video = $("video");
    if (video && !usingIframe && video.webkitEnterFullscreen) {
      try { video.webkitEnterFullscreen(); } catch (_) {}
    }
    syncFullscreenBtn();
    setStatus("已放大全螢幕，按「離開全螢幕」可返回");
  }

  function castToTv() {
    const video = $("video");
    if (!current) {
      setStatus("請先選擇歌曲，再按「投影到電視」");
      return;
    }
    if (!video) {
      setStatus("目前沒有可投影的影片");
      return;
    }
    if (usingIframe || !video.getAttribute("src")) playSongObj(current, true);
    const start = video.paused ? video.play() : Promise.resolve();
    Promise.resolve(start).catch(() => {}).then(() => {
      if (typeof video.webkitShowPlaybackTargetPicker === "function") {
        try {
          video.webkitShowPlaybackTargetPicker();
          setStatus("請在清單中選電視。不要選 HomePod。手機與電視需在同一個 Wi-Fi。");
        } catch (_) {
          setStatus("無法開啟投影選單。請確認手機與電視在同一個 Wi-Fi。");
        }
        return;
      }
      if (video.remote && typeof video.remote.prompt === "function") {
        video.remote.prompt().then(() => {
          setStatus("已送到電視。若電視沒有畫面，請確認兩邊在同一個 Wi-Fi。");
        }).catch(() => {
          setStatus("沒有完成投影。請確認手機與電視在同一個 Wi-Fi，並開啟電視的投放。");
        });
        return;
      }
      setStatus("這個瀏覽器沒有投影選單。請讓手機與電視連同一個 Wi-Fi，再用系統的「螢幕鏡像輸出」或「投放」。");
    });
  }

  function togglePlay() {
    const video = $("video");
    if (usingIframe || !video) {
      if (current) playSongObj(current, true);
      else if ($("songSelect") && $("songSelect").value) playById($("songSelect").value, true);
      else setStatus("請先選擇歌曲");
      return;
    }
    if (!current) {
      if ($("songSelect") && $("songSelect").value) playById($("songSelect").value, true);
      else if (queue[qIndex]) playSongObj(queue[qIndex].song, true);
      else setStatus("請先選擇歌曲");
      return;
    }
    if (!video.getAttribute("src")) {
      playSongObj(current, true);
      return;
    }
    if (video.paused) {
      const p = video.play();
      if (p && p.catch) p.catch(() => setStatus("請再按一次「播放」"));
    } else video.pause();
  }

  function bindVideo() {
    const video = $("video");
    if (!video) return;
    video.addEventListener("play", () => {
      if ($("btnPlay")) $("btnPlay").textContent = "⏸ 暫停";
    });
    video.addEventListener("pause", () => {
      if ($("btnPlay") && video.paused) $("btnPlay").textContent = MODE === "simple" ? "▶ 播放" : "▶ 播放";
    });
    video.addEventListener("ended", () => {
      if ($("btnPlay")) $("btnPlay").textContent = "▶ 播放";
      if (autoPlay && qIndex < queue.length - 1) {
        jumpTo(qIndex + 1, true);
        return;
      }
      autoPlay = false;
      try { video.currentTime = 0; } catch (_) {}
      setStatus(qIndex >= queue.length - 1 ? "全部播放完畢" : "本首播放完畢");
    });
    video.addEventListener("error", () => fallbackIframe());
    video.addEventListener("timeupdate", () => {
      if (!$("progressFill") || !video.duration) return;
      const base = queue.length ? qIndex / queue.length : 0;
      const part = queue.length ? (video.currentTime / video.duration) / queue.length : 0;
      $("progressFill").style.width = (base + part) * 100 + "%";
    });
  }

  async function loadCatalog() {
    setStatus("載入曲庫…");
    let remote = null;
    try {
      const res = await fetch(CATALOG_URL + "?t=" + Date.now(), { cache: "no-store" });
      if (res.ok) remote = await res.json();
    } catch (_) {}
    if (!remote) {
      try {
        const res = await fetch(CATALOG_URL);
        if (res.ok) remote = await res.json();
      } catch (_) {}
    }
    if (remote) {
      catalog = remote;
      try {
        localStorage.setItem("tianyuan-songs-catalog", JSON.stringify(catalog));
      } catch (_) {}
    } else {
      try {
        const saved = localStorage.getItem("tianyuan-songs-catalog");
        if (saved) catalog = JSON.parse(saved);
      } catch (_) {}
    }
    queue = buildQueue(songs().filter((s) => s.kind === "vocal" || s.kind === "intro"));
    qIndex = 0;
    renderSelect();
    renderList();
    updateNow();
    const c = catalog.counts || {};
    if ($("catalogMeta")) {
      $("catalogMeta").textContent =
        "演唱 " + (c.vocal || 0) + " · 伴奏 " + (c.karaoke || 0) + " · 共 " + (c.all || songs().length) + " 首";
    }
    setStatus(songs().length ? "曲庫已載入，點選歌曲即可播放" : "無法載入曲庫");

    const params = new URLSearchParams(location.search);
    const want = params.get("play") || params.get("song") || params.get("id") || params.get("q");
    if (want) playById(want, true);
    else {
      try {
        const last = localStorage.getItem(STORE + "-last");
        if (last && MODE === "simple") {
          const s = findSong(last);
          if (s && $("songSelect")) $("songSelect").value = s.id;
        }
      } catch (_) {}
    }
  }

  function bindUi() {
    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-filter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        filter = btn.dataset.filter || "all";
        renderSelect();
        renderList();
      });
    });
    if ($("searchBox")) {
      $("searchBox").addEventListener("input", () => {
        query = $("searchBox").value || "";
        renderSelect();
        renderList();
      });
    }
    if ($("songSelect")) {
      $("songSelect").addEventListener("change", () => {
        if ($("songSelect").value) playById($("songSelect").value, true);
      });
    }
    if ($("btnPlaySelected")) {
      $("btnPlaySelected").addEventListener("click", () => {
        const id = $("songSelect") && $("songSelect").value;
        if (id) playById(id, true);
        else setStatus("請先選擇歌曲");
      });
    }
    if ($("songList")) {
      $("songList").addEventListener("click", (e) => {
        const btn = e.target.closest(".song-item");
        if (btn && btn.dataset.id) playById(btn.dataset.id, true);
      });
    }
    if ($("btnPlay")) $("btnPlay").addEventListener("click", togglePlay);
    if ($("btnPrev")) $("btnPrev").addEventListener("click", () => jumpTo(qIndex - 1, true));
    if ($("btnNext")) $("btnNext").addEventListener("click", () => jumpTo(qIndex + 1, true));
    if ($("btnRestart")) $("btnRestart").addEventListener("click", () => jumpTo(0, true));
    if ($("btnStart")) {
      $("btnStart").addEventListener("click", () => {
        autoPlay = true;
        queue = buildQueue(visibleSongs().filter((s) => s.kind === "vocal" || s.kind === "intro"));
        jumpTo(0, true);
      });
    }
    if ($("btnKaraoke")) {
      $("btnKaraoke").addEventListener("click", () => {
        useKaraoke = !useKaraoke;
        if (current) playSongObj(current, true);
      });
    }
    if ($("btnRefresh")) $("btnRefresh").addEventListener("click", () => loadCatalog());
    if ($("btnFullscreen")) $("btnFullscreen").addEventListener("click", toggleFullscreen);
    if ($("btnCast")) $("btnCast").addEventListener("click", castToTv);
    if ($("btnExitFull")) $("btnExitFull").addEventListener("click", toggleFullscreen);

    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const shell = playerShell();
        if (shell) shell.classList.remove("is-full");
      }
      syncFullscreenBtn();
    });
    document.addEventListener("webkitfullscreenchange", () => {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const shell = playerShell();
        if (shell) shell.classList.remove("is-full");
      }
      syncFullscreenBtn();
    });

    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight") jumpTo(qIndex + 1, true);
      else if (e.code === "ArrowLeft") jumpTo(qIndex - 1, true);
      else if (e.key === "/") {
        e.preventDefault();
        if ($("searchBox")) $("searchBox").focus();
      }
    });
  }

  window.TianyuanSongs = {
    catalog: () => catalog,
    list: () => songs().map((s) => ({ id: s.id, name: s.name, title: s.title, kind: s.kind })),
    find: findSong,
    play: (idOrName) => playById(idOrName, true),
    pause: () => {
      const video = $("video");
      if (video && !usingIframe) video.pause();
      const frame = $("driveFrame");
      if (frame && usingIframe) frame.src = "about:blank";
      setStatus("已停止播放");
    },
    next: () => jumpTo(qIndex + 1, true),
    prev: () => jumpTo(qIndex - 1, true),
    current: () => current,
  };

  bindVideo();
  bindUi();
  loadCatalog();

  if ("serviceWorker" in navigator) {
    const sw = body.dataset.sw || "./sw.js";
    navigator.serviceWorker.register(sw).catch(() => {});
  }
})();

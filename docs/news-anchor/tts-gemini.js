/* Gemini TTS：用既有 Gemini 金鑰朗讀播報稿（金鑰只存本機） */
(function (global) {
  var KEY_GEMINI = "news-anchor-gemini-key";
  var KEY_VOICE = "news-anchor-gemini-voice-v1";
  var MODELS = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];
  var VOICES = {
    F: [
      { id: "Kore", label: "Kore｜穩重女聲（建議）" },
      { id: "Aoede", label: "Aoede｜輕快女聲" },
      { id: "Achernar", label: "Achernar｜柔和女聲" },
      { id: "Leda", label: "Leda｜年輕女聲" }
    ],
    M: [
      { id: "Charon", label: "Charon｜新聞男聲（建議）" },
      { id: "Orus", label: "Orus｜沉穩男聲" },
      { id: "Puck", label: "Puck｜明亮男聲" },
      { id: "Alnilam", label: "Alnilam｜厚實男聲" }
    ]
  };

  var speakSession = 0;
  var speakActive = false;
  var speakPaused = false;
  var speakChunks = [];
  var speakIndex = 0;
  var speakOptsActive = null;
  var statusListeners = [];
  var currentAudio = null;
  var audioCtx = null;
  var analyser = null;
  var ampRaf = null;

  function getKey() {
    try { return localStorage.getItem(KEY_GEMINI) || ""; } catch (e) { return ""; }
  }

  function hasKey() {
    return !!getKey();
  }

  function loadVoicePref() {
    try {
      var raw = localStorage.getItem(KEY_VOICE);
      if (!raw) return { F: "Kore", M: "Charon" };
      var p = JSON.parse(raw);
      return { F: p.F || "Kore", M: p.M || "Charon" };
    } catch (e) {
      return { F: "Kore", M: "Charon" };
    }
  }

  function saveVoicePref(pref) {
    try { localStorage.setItem(KEY_VOICE, JSON.stringify(pref)); } catch (e) {}
  }

  function listVoices(gender) {
    return (gender === "M" ? VOICES.M : VOICES.F).slice();
  }

  function pickVoice(opts) {
    var pref = loadVoicePref();
    var gender = (opts && opts.gender) || "F";
    var chosen = (opts && opts.geminiVoice) || (gender === "M" ? pref.M : pref.F);
    var list = listVoices(gender);
    var hit = list.find(function (v) { return v.id === chosen; });
    return hit ? hit.id : list[0].id;
  }

  function onSpeakStatus(fn) {
    if (typeof fn === "function") statusListeners.push(fn);
  }

  function notify(ev) {
    statusListeners.forEach(function (fn) {
      try { fn(ev); } catch (e) {}
    });
  }

  function splitChunks(text, maxLen) {
    if (global.TtsVoices && global.TtsVoices.splitSpeechChunks) {
      return global.TtsVoices.splitSpeechChunks(text, maxLen);
    }
    var t = String(text || "").trim();
    return t ? [t] : [];
  }

  function stopAmpLoop() {
    if (ampRaf) {
      cancelAnimationFrame(ampRaf);
      ampRaf = null;
    }
  }

  function startAmpLoop(sessionId) {
    stopAmpLoop();
    if (!analyser) return;
    var data = new Uint8Array(analyser.frequencyBinCount);
    function tick() {
      if (sessionId !== speakSession || !speakActive || speakPaused) return;
      analyser.getByteFrequencyData(data);
      var sum = 0;
      for (var i = 0; i < data.length; i++) sum += data[i];
      var avg = sum / (data.length * 255);
      notify({ reason: "amplitude", level: Math.min(1, avg * 2.8) });
      ampRaf = requestAnimationFrame(tick);
    }
    ampRaf = requestAnimationFrame(tick);
  }

  function stopAudio() {
    stopAmpLoop();
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.removeAttribute("src");
        currentAudio.load();
      } catch (e) {}
      currentAudio = null;
    }
    if (audioCtx) {
      try { audioCtx.close(); } catch (e) {}
      audioCtx = null;
      analyser = null;
    }
  }

  function unlockAudio() {
    try {
      if (!audioCtx || audioCtx.state === "closed") {
        audioCtx = new (global.AudioContext || global.webkitAudioContext)();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }
      var buf = audioCtx.createBuffer(1, 1, 22050);
      var src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.connect(audioCtx.destination);
      src.start(0);
    } catch (e) {}
  }

  function styleFor(opts) {
    var mode = (opts && opts.styleMode) || "pro";
    if (mode === "slow") return "Speak slowly and clearly in Taiwan Mandarin, with gentle pauses, like reading news to older listeners.";
    if (mode === "warm") return "Warm, friendly Taiwan Mandarin news narration, natural and conversational.";
    if (mode === "formal") return "Formal Taiwan Mandarin newscast, concise and steady.";
    return "Professional Taiwan Mandarin television news anchor, calm, clear, and steady.";
  }

  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function extractAudio(data) {
    var parts = data && data.candidates && data.candidates[0] && data.candidates[0].content
      && data.candidates[0].content.parts;
    if (!parts || !parts.length) return null;
    for (var i = 0; i < parts.length; i++) {
      var inline = parts[i].inlineData || parts[i].inline_data;
      if (inline && inline.data) {
        return {
          mime: inline.mimeType || inline.mime_type || "audio/wav",
          bytes: b64ToBytes(inline.data)
        };
      }
    }
    return null;
  }

  async function synthesizeChunk(text, opts) {
    var key = getKey();
    if (!key) throw new Error("尚未儲存 Gemini 金鑰");
    var voice = pickVoice(opts || {});
    var lastErr = null;
    for (var i = 0; i < MODELS.length; i++) {
      var model = MODELS[i];
      var body = {
        contents: [{
          role: "user",
          parts: [{
            text: String(text || ""),
            speech_metadata: { style: styleFor(opts) }
          }]
        }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { voice: voice } }
        }
      };
      try {
        var res = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent",
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            body: JSON.stringify(body)
          }
        );
        var raw = await res.text();
        var data = null;
        try { data = JSON.parse(raw); } catch (e) {}
        if (!res.ok) {
          lastErr = new Error((data && data.error && data.error.message) || (model + "：" + res.status));
          continue;
        }
        var audio = extractAudio(data);
        if (audio) return audio;
        lastErr = new Error(model + " 沒有回傳語音");
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error("Gemini 語音合成失敗");
  }

  function playChunk(audio, sessionId) {
    return new Promise(function (resolve, reject) {
      if (sessionId !== speakSession) {
        resolve(false);
        return;
      }
      stopAudio();
      var blob = new Blob([audio.bytes], { type: audio.mime.indexOf("wav") >= 0 ? "audio/wav" : audio.mime });
      var url = URL.createObjectURL(blob);
      var el = new Audio();
      currentAudio = el;
      el.preload = "auto";
      el.src = url;

      el.onended = function () {
        URL.revokeObjectURL(url);
        if (currentAudio === el) currentAudio = null;
        resolve(true);
      };
      el.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("音訊播放失敗"));
      };

      var useAnalyser = false;
      try {
        if (!audioCtx || audioCtx.state === "closed") {
          audioCtx = new (global.AudioContext || global.webkitAudioContext)();
        }
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        var source = audioCtx.createMediaElementSource(el);
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
        useAnalyser = true;
      } catch (e) {
        analyser = null;
      }

      function beginPlay() {
        var playPromise = el.play();
        if (!playPromise || typeof playPromise.then !== "function") {
          if (useAnalyser) startAmpLoop(sessionId);
          return;
        }
        playPromise.then(function () {
          if (useAnalyser) startAmpLoop(sessionId);
        }).catch(reject);
      }

      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().then(beginPlay).catch(beginPlay);
      } else {
        beginPlay();
      }
    });
  }

  function waitIfPaused(sessionId) {
    return new Promise(function (resolve) {
      function check() {
        if (sessionId !== speakSession) { resolve(false); return; }
        if (!speakPaused) { resolve(true); return; }
        setTimeout(check, 80);
      }
      check();
    });
  }

  async function speakQueueAsync(sessionId) {
    if (sessionId !== speakSession) return;
    if (speakIndex >= speakChunks.length) {
      speakActive = false;
      speakPaused = false;
      stopAudio();
      notify({ reason: "done" });
      return;
    }
    if (speakPaused) {
      var ok = await waitIfPaused(sessionId);
      if (!ok || sessionId !== speakSession) return;
      return speakQueueAsync(sessionId);
    }

    var chunk = speakChunks[speakIndex];
    notify({ reason: "speaking", index: speakIndex });
    try {
      var audio = await synthesizeChunk(chunk, speakOptsActive || {});
      if (sessionId !== speakSession) return;
      var played = await playChunk(audio, sessionId);
      if (!played || sessionId !== speakSession) return;
      speakIndex += 1;
      notify({ reason: "progress", index: speakIndex });
      return speakQueueAsync(sessionId);
    } catch (err) {
      if (sessionId !== speakSession) return;
      var failedAt = speakIndex;
      speakIndex += 1;
      notify({
        reason: failedAt === 0 ? "fatal" : "error",
        message: err && err.message ? err.message : String(err)
      });
      if (failedAt === 0) {
        speakActive = false;
        stopAudio();
        return;
      }
      return speakQueueAsync(sessionId);
    }
  }

  function stopSpeakQueue() {
    speakSession += 1;
    speakActive = false;
    speakPaused = false;
    speakChunks = [];
    speakIndex = 0;
    speakOptsActive = null;
    stopAudio();
    notify({ reason: "stop" });
  }

  function pauseSpeakQueue() {
    if (!speakActive || speakPaused) return;
    speakPaused = true;
    stopAmpLoop();
    if (currentAudio) {
      try { currentAudio.pause(); } catch (e) {}
    }
    notify({ reason: "pause" });
  }

  function resumeSpeakQueue() {
    if (!speakActive || !speakPaused) return;
    speakPaused = false;
    notify({ reason: "resume" });
    if (currentAudio) {
      try {
        currentAudio.play().then(function () {
          startAmpLoop(speakSession);
        }).catch(function () {});
        return;
      } catch (e) {}
    }
    speakQueueAsync(speakSession);
  }

  function togglePauseSpeakQueue() {
    if (!speakActive) return;
    if (speakPaused) resumeSpeakQueue();
    else pauseSpeakQueue();
  }

  function speakQueued(text, opts) {
    if (!hasKey()) {
      alert("請先在「Gemini 播報稿」儲存金鑰，才能使用 Gemini 朗讀聲。");
      return false;
    }
    stopSpeakQueue();
    speakOptsActive = Object.assign({ gender: "F" }, opts || {});
    var maxLen = (opts && opts.maxLen) || 90;
    var chunks = splitChunks(text, maxLen);
    if (!chunks.length) return false;
    speakSession += 1;
    var sessionId = speakSession;
    speakChunks = chunks;
    speakIndex = 0;
    speakPaused = false;
    speakActive = true;
    notify({ reason: "start" });
    speakQueueAsync(sessionId);
    return true;
  }

  function getSpeakState() {
    return {
      active: speakActive,
      paused: speakPaused,
      index: speakIndex,
      total: speakChunks.length
    };
  }

  global.TtsGemini = {
    hasKey: hasKey,
    listVoices: listVoices,
    loadVoicePref: loadVoicePref,
    saveVoicePref: saveVoicePref,
    speakQueued: speakQueued,
    stopSpeakQueue: stopSpeakQueue,
    pauseSpeakQueue: pauseSpeakQueue,
    resumeSpeakQueue: resumeSpeakQueue,
    togglePauseSpeakQueue: togglePauseSpeakQueue,
    getSpeakState: getSpeakState,
    onSpeakStatus: onSpeakStatus,
    unlockAudio: unlockAudio
  };
})(typeof window !== "undefined" ? window : this);

(() => {
  const audio = document.getElementById("keepsakeAudio");
  if (!audio) return;

  const player = document.getElementById("keepsakeMusicPlayer");
  const upload = document.getElementById("keepsakeAudioUpload");
  const title = document.getElementById("keepsakeTrackName");
  const playButton = document.getElementById("keepsakePlayPause");
  const seek = document.getElementById("keepsakeSeek");
  const currentTime = document.getElementById("keepsakeCurrentTime");
  const duration = document.getElementById("keepsakeDuration");
  const minimize = document.getElementById("keepsakeMusicMinimize");
  const artwork = player && player.querySelector(".keepsake-music-art");
  const defaultTitle = title ? title.textContent : "";
  const defaultSource = audio.getAttribute("src") ? new URL(audio.getAttribute("src"), document.baseURI).href : "";
  let audioUrl = null;
  let currentTitle = defaultTitle;
  let seeking = false;
  let restored = false;

  const formatTime = value => {
    if (!Number.isFinite(value)) return "0:00";
    const seconds = Math.floor(value);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };

  const updateDuration = () => {
    if (!duration || !seek) return;
    duration.textContent = formatTime(audio.duration);
    seek.value = "0";
  };

  const handoffState = () => {
    const usingDefaultTrack = audio.src === defaultSource;
    return {
      time: usingDefaultTrack && Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      playing: usingDefaultTrack && !audio.paused && !audio.ended
    };
  };

  document.addEventListener("click", event => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest('a[href="ring.html"], a[href="index.html"]');
    if (!link) return;

    const state = handoffState();
    const destination = new URL(link.getAttribute("href"), document.baseURI);
    destination.searchParams.set("musicTime", String(state.time));
    destination.searchParams.set("musicPlaying", String(state.playing));
    link.href = destination.href;
  }, true);

  const params = new URLSearchParams(window.location.search);
  const requestedTime = params.has("musicTime") ? Number(params.get("musicTime")) : null;
  const shouldResume = params.get("musicPlaying") === "true";
  const restorePlayback = () => {
    if (restored) return;
    restored = true;
    if (requestedTime !== null && Number.isFinite(requestedTime) && requestedTime >= 0 && Number.isFinite(audio.duration)) {
      audio.currentTime = Math.min(requestedTime, Math.max(0, audio.duration - 0.1));
    }
    if (shouldResume) {
      audio.play().catch(() => {
        if (title) title.textContent = "Press play to continue";
      });
    }
  };

  audio.addEventListener("loadedmetadata", restorePlayback, { once: true });
  if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) restorePlayback();

  if (player && upload && title && playButton && seek && currentTime && duration && minimize && artwork) {
    playButton.disabled = !audio.getAttribute("src");
    seek.disabled = !audio.getAttribute("src");

    upload.addEventListener("change", () => {
      const file = upload.files && upload.files[0];
      if (!file) return;
      if (!file.type.startsWith("audio/")) {
        title.textContent = "Please choose an audio file";
        upload.value = "";
        return;
      }

      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioUrl = URL.createObjectURL(file);
      audio.src = audioUrl;
      audio.load();
      currentTitle = file.name.replace(/\.[^.]+$/, "");
      title.textContent = currentTitle;
      playButton.disabled = false;
      seek.disabled = false;
      playButton.textContent = "▶";
      playButton.setAttribute("aria-label", "Play music");
    });

    playButton.addEventListener("click", async () => {
      if (!audio.currentSrc && !audio.getAttribute("src")) return;
      if (audio.paused) {
        try {
          await audio.play();
        } catch {
          title.textContent = "Unable to play this track";
        }
      } else {
        audio.pause();
      }
    });

    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("timeupdate", () => {
      currentTime.textContent = formatTime(audio.currentTime);
      if (!seeking && Number.isFinite(audio.duration) && audio.duration > 0) {
        seek.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
      }
    });
    audio.addEventListener("error", () => {
      title.textContent = "Unable to load the selected audio file";
      playButton.disabled = true;
      seek.disabled = true;
    });
    audio.addEventListener("play", () => {
      playButton.textContent = "Ⅱ";
      playButton.setAttribute("aria-label", "Pause music");
      title.textContent = currentTitle;
    });
    audio.addEventListener("pause", () => {
      playButton.textContent = "▶";
      playButton.setAttribute("aria-label", "Play music");
    });
    audio.addEventListener("ended", () => {
      playButton.textContent = "▶";
      playButton.setAttribute("aria-label", "Play music");
      seek.value = "0";
    });
    seek.addEventListener("input", () => { seeking = true; });
    seek.addEventListener("change", () => {
      if (Number.isFinite(audio.duration)) audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
      seeking = false;
    });
    minimize.addEventListener("click", () => {
      const minimized = player.classList.toggle("is-minimized");
      minimize.setAttribute("aria-label", minimized ? "Expand music player" : "Minimize music player");
      minimize.textContent = minimized ? "+" : "−";
    });
    artwork.addEventListener("click", () => player.classList.remove("is-minimized"));

    if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) updateDuration();
  }
})();

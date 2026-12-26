// Çalan şarkı: YouTube video kimliği
const VIDEO = "6TfNkrY6Sjs";
const icon = document.querySelector("#play");
const button = document.querySelector("#mute");
const slider = document.querySelector("#volume");
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
};
let volume = Number(store.get("volume") ?? 0.5);
let muted = store.get("muted") === "1";
// Ziyaretçi durdurduysa kendiliğinden başlamaz
let stopped = store.get("stopped") === "1";
let touched = false;
let player;
let ready = false;
let playing = false;

function render() {
  slider.value = muted ? 0 : volume;
  button.textContent = muted ? "sound off" : "sound on";
  button.setAttribute("aria-pressed", String(muted));
  store.set("volume", volume);
  store.set("muted", muted ? "1" : "0");
  if (!ready) return;
  player.setVolume(volume * 100);
  muted ? player.mute() : player.unMute();
}
button.addEventListener("click", () => {
  muted = !muted;
  if (!muted && volume === 0) volume = 0.5;
  render();
});
slider.addEventListener("input", () => {
  volume = Number(slider.value);
  muted = volume === 0;
  render();
});

// YouTube çalarken videonun görünür olmasını istiyor; durunca gizlenir
const show = (on) => document.querySelector(".video").classList.toggle("on", on);
const play = () => { show(true); player.playVideo(); };

icon.addEventListener("click", () => {
  if (!ready) return;
  touched = true;
  stopped = playing;
  store.set("stopped", stopped ? "1" : "0");
  if (!stopped) return play();
  player.pauseVideo();
  show(false);
});

// Tarayıcı otomatik sesi engellerse ilk dokunuşta başlar
["pointerup", "keydown"].forEach((name) => addEventListener(name, (e) => {
  if (touched || !ready || icon.contains(e.target)) return;
  touched = true;
  if (!playing && !stopped) play();
}));

window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("video", {
    width: 200,
    height: 200,
    videoId: VIDEO,
    playerVars: {
      loop: 1,
      playlist: VIDEO,
      playsinline: 1,
      start: Math.floor(Number(store.get("time") ?? 0)),
    },
    events: {
      onAutoplayBlocked() {
        if (!touched) show(false);
      },
      onReady() {
        ready = true;
        render();
        if (!stopped) play();
      },
      onStateChange({ data }) {
        playing = data === YT.PlayerState.PLAYING;
        if (playing) show(true);
        icon.classList.toggle("spin", playing);
        icon.setAttribute("aria-label", playing ? "pause music" : "play music");
      },
    },
  });
};
addEventListener("pagehide", () => {
  if (!ready) return;
  store.set("time", player.getCurrentTime());
});
render();
const api = document.createElement("script");
api.src = "https://www.youtube.com/iframe_api";
document.head.append(api);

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
let stopped = store.get("stopped") === "1";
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

icon.addEventListener("click", () => {
  if (!ready) return;
  stopped = playing;
  store.set("stopped", stopped ? "1" : "0");
  playing ? player.pauseVideo() : player.playVideo();
});

// Tarayıcı sesi engellerse ilk dokunuşta başlar
const events = ["pointerup", "keydown"];
const start = (e) => {
  if (ready && !playing && !stopped && !icon.contains(e.target)) player.playVideo();
};
events.forEach((e) => addEventListener(e, start));

window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("video", {
    width: 240,
    height: 200,
    videoId: VIDEO,
    playerVars: {
      autoplay: stopped ? 0 : 1,
      loop: 1,
      playlist: VIDEO,
      playsinline: 1,
      start: Math.floor(Number(store.get("time") ?? 0)),
    },
    events: {
      onReady() {
        ready = true;
        render();
        if (!stopped) player.playVideo();
      },
      onStateChange({ data }) {
        playing = data === YT.PlayerState.PLAYING;
        icon.classList.toggle("spin", playing);
        icon.setAttribute("aria-label", playing ? "pause music" : "play music");
        if (playing) events.forEach((e) => removeEventListener(e, start));
      },
    },
  });
};
addEventListener("pagehide", () => ready && store.set("time", player.getCurrentTime()));
render();
const api = document.createElement("script");
api.src = "https://www.youtube.com/iframe_api";
document.head.append(api);

// Şarkı ve başlangıç saniyesi sayfadaki data-song ve data-start ile seçilir
const { song: VIDEO, start: START } = document.querySelector(".video").dataset;
const TIME = `time-${VIDEO}`;
const icon = document.querySelector("#play");
const button = document.querySelector("#mute");
const slider = document.querySelector("#volume");
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
};
let volume = Number(store.get("volume") ?? 0.5);
let muted = store.get("muted") === "1";
const enter = document.querySelector("#enter");
const root = document.documentElement;
let entered = !root.classList.contains("locked");
let stopped = false;
let touched = false;
// Tarayıcı sesli başlatmayı engellerse sessiz başlar, ilk dokunuşta ses açılır
let silent = false;
let player;
let ready = false;
let playing = false;

function render() {
  const off = muted || silent;
  slider.value = muted ? 0 : volume;
  button.textContent = silent ? "tap for sound" : off ? "sound off" : "sound on";
  button.setAttribute("aria-pressed", String(off));
  store.set("volume", volume);
  store.set("muted", muted ? "1" : "0");
  if (!ready) return;
  player.setVolume(volume * 100);
  off ? player.mute() : player.unMute();
}
button.addEventListener("click", () => {
  if (silent) return unlock();
  muted = !muted;
  if (!muted && volume === 0) volume = 0.5;
  render();
});
slider.addEventListener("input", () => {
  volume = Number(slider.value);
  muted = volume === 0;
  render();
});

const play = () => player.playVideo();
const cover = (on) => document.querySelector(".video").classList.toggle("on", !on);

icon.addEventListener("click", () => {
  if (!ready) return;
  if (silent) return unlock();
  touched = true;
  stopped = playing;
  if (!stopped) return play();
  cover(true);
  player.pauseVideo();
});

const startSilent = () => {
  if (touched || playing || stopped) return;
  silent = true;
  render();
  play();
};
const begin = () => {
  play();
  // Şarkı hâlâ yükleniyorsa sesi kapatma
  setTimeout(() => {
    if (player.getPlayerState() !== YT.PlayerState.BUFFERING) startSilent();
  }, 6000);
};
enter?.addEventListener("click", () => {
  root.classList.remove("locked");
  entered = true;
  if (ready) begin();
});
document.querySelectorAll('a[href^="/"]').forEach((a) =>
  a.addEventListener("click", () => store.set("skip", "1")));
const unlock = () => {
  touched = true;
  silent = false;
  render();
  play();
};

["pointerup", "keydown"].forEach((name) => addEventListener(name, (e) => {
  if (!entered || touched || !ready || icon.contains(e.target) || button.contains(e.target)) return;
  if (stopped) touched = true;
  else unlock();
}));

window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("video", {
    width: 356,
    height: 200,
    videoId: VIDEO,
    playerVars: {
      controls: 0,
      loop: 1,
      playlist: VIDEO,
      playsinline: 1,
      start: (entered && Math.floor(Number(store.get(TIME)))) || Number(START),
    },
    events: {
      onAutoplayBlocked: startSilent,
      onReady() {
        ready = true;
        render();
        if (entered) begin();
      },
      onStateChange({ data }) {
        playing = data === YT.PlayerState.PLAYING;
        cover(!playing);
        icon.classList.toggle("spin", playing);
        icon.setAttribute("aria-label", playing ? "pause music" : "play music");
      },
    },
  });
};
addEventListener("pagehide", () => {
  if (!ready) return;
  store.set(TIME, player.getCurrentTime());
});
render();
const api = document.createElement("script");
api.src = "https://www.youtube.com/iframe_api";
document.head.append(api);

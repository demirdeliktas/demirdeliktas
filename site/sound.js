// Müziği değiştirmek için /audio/loop.mp3 dosyasını değiştir.
const audio = document.querySelector("audio");
const button = document.querySelector("#mute");
const slider = document.querySelector("#volume");
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
};
let volume = Number(store.get("volume") ?? 0.5);
let muted = store.get("muted") === "1";

function render() {
  audio.volume = volume;
  audio.muted = muted;
  slider.value = muted ? 0 : volume;
  button.textContent = muted ? "sound off" : "sound on";
  button.setAttribute("aria-pressed", String(muted));
  store.set("volume", volume);
  store.set("muted", muted ? "1" : "0");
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

// Sayfa değişince müzik kaldığı yerden sürer
audio.currentTime = Number(store.get("time") ?? 0);
addEventListener("pagehide", () => store.set("time", audio.currentTime));

// Tarayıcılar sesi ilk dokunuşa kadar engelleyebilir
const events = ["pointerup", "keydown"];
const start = () => audio.play().then(
  () => events.forEach((e) => removeEventListener(e, start)),
  () => {},
);
events.forEach((e) => addEventListener(e, start));
render();
start();

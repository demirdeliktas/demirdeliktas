// Sayfalar: şarkı = YouTube video kimliği, start = başladığı saniye
const VIEWS = {
  home: {
    path: "/", title: "theAcedia", heading: "big movies coming soon",
    link: "archive", to: "archive",
    song: "6TfNkrY6Sjs", start: 65, cover: "I AM MUSIC",
  },
  archive: {
    path: "/archive/", title: "archive — theAcedia", heading: "coming soon",
    link: "go back", to: "home",
    song: "qaqgEjj077U", start: 173.5, cover: "Burn This Shit Down",
  },
};
const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const [icon, button, slider, enter, link] = ["#play", "#mute", "#volume", "#enter", "a.button"].map($);
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
};
const current = () => (location.pathname.startsWith("/archive") ? VIEWS.archive : VIEWS.home);
let view = current();
let homeTime = VIEWS.home.start;
let volume = Number(store.get("volume") ?? 0.5);
let muted = store.get("muted") === "1";
let entered = false;
let enteredAt = 0;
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
  off || !entered ? player.mute() : player.unMute();
}

// Telefonda tarayıcının üst ve alt çubuğu da sayfanın rengini alır
const paint = () => {
  $('meta[name="theme-color"]').content = !entered ? "#000000" : view === VIEWS.archive ? "#222222" : "#dcdcdc";
};
const imageUrl = (song) => `https://i.ytimg.com/vi/${song}/maxresdefault.jpg`;
function draw() {
  paint();
  root.classList.toggle("dark", view === VIEWS.archive);
  document.title = view.title;
  $("h1").setAttribute("aria-label", view.heading);
  $("h1 span").replaceChildren(...view.heading.split(" ").flatMap((text, i) => {
    const word = document.createElement("span");
    word.append(...[...text].map((x) => {
      const letter = document.createElement("span");
      letter.className = "letter";
      letter.textContent = x;
      return letter;
    }));
    return i ? [" ", word] : [word];
  }));
  link.textContent = view.link;
  link.href = VIEWS[view.to].path;
  const image = $(".cover");
  image.src = imageUrl(view.song);
  image.alt = view.cover;
}

const letters = () => [...document.querySelectorAll(view === VIEWS.archive ? "h1 .letter" : "h1 path")]
  .filter((x) => x.getClientRects().length);
let flights = [];
let tails = [];
const finish = () => Promise.all(flights.map((x) => x.finished));
// Harfin ekranın ortasına göre yeri ve çizim biriminin piksel karşılığı
const measure = (x) => {
  const box = x.getBoundingClientRect();
  const svg = x.ownerSVGElement;
  const left = box.left + box.width / 2;
  return {
    x, left, top: box.top + box.height / 2, offset: left - innerWidth / 2,
    unit: svg ? svg.viewBox.baseVal.width / svg.getBoundingClientRect().width : 1,
  };
};
// Yazılar ortadan ikiye ayrılır: soldakiler sola, sağdakiler sağa uçar, önce dıştakiler
function flyOut(items) {
  flights = [...items, link, $("p")].map(measure).map(({ x, offset, unit }, i) => {
    // Tam ortadaki düğme sola, altındaki yazı sağa gider
    const side = Math.abs(offset) < 2 ? (x === link ? -1 : 1) : Math.sign(offset);
    const turn = items.includes(x) ? side * (15 + (i * 37) % 40) : 0;
    return x.animate([
      { transform: "none" },
      { transform: `translateX(${side * innerWidth * unit}px) rotate(${turn}deg)` },
    ], {
      duration: 450,
      delay: (1 - Math.min(1, Math.abs(offset) / (innerWidth / 2))) * 200,
      easing: "cubic-bezier(.6,0,.9,.5)",
      fill: "both",
    });
  });
  return finish();
}
// Harfler yıldız gibi tek tek kayar: ortadan dışa, bir soldan bir sağdan, arkalarında kuyrukla
function flyIn(items) {
  const stars = items.map(measure).sort((a, b) => Math.abs(a.offset) - Math.abs(b.offset));
  const step = 900 / stars.length;
  flights = stars.flatMap(({ x, left, top, offset, unit }, i) => {
    const dx = Math.sign(offset || 1) * innerWidth;
    const dy = -innerWidth * 0.4;
    const angle = Math.atan2(dy, dx);
    const timing = { duration: 700, delay: 250 + i * step, easing: "cubic-bezier(.2,.5,.3,1)", fill: "both" };
    const tail = document.createElement("i");
    tail.className = "tail";
    tail.style.left = `${left}px`;
    tail.style.top = `${top}px`;
    document.body.append(tail);
    tails.push(tail);
    return [
      x.animate([{ transform: `translate(${dx * unit}px, ${dy * unit}px)` }, { transform: "translate(0px, 0px)" }], timing),
      tail.animate([
        { transform: `translate(${dx}px, ${dy}px) rotate(${angle}rad) scaleX(1)` },
        { offset: 0.85, transform: `translate(${dx * 0.15}px, ${dy * 0.15}px) rotate(${angle}rad) scaleX(1)` },
        { transform: `translate(0px, 0px) rotate(${angle}rad) scaleX(0)` },
      ], timing),
    ];
  });
  [link, $("p")].forEach((x) => flights.push(
    x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 1300, fill: "both" }),
  ));
  return finish();
}
const land = () => {
  flights.forEach((x) => x.cancel());
  flights = [];
  tails.forEach((x) => x.remove());
  tails = [];
  root.classList.remove("flying");
};
async function change(leaving) {
  root.classList.add("flying");
  try {
    await flyOut(leaving);
    const old = flights;
    draw();
    old.forEach((x) => x.cancel());
    await flyIn(letters());
    land();
  } catch {} // Geçiş yarıda kesildi, yeni sayfa zaten çizildi
}

const play = () => player.playVideo();
const cover = (on) => $(".video").classList.toggle("on", !on);
const load = () => player.loadVideoById({
  videoId: view.song,
  startSeconds: view === VIEWS.home ? homeTime : view.start,
});
const startSilent = () => {
  if (touched || playing || stopped) return;
  silent = true;
  render();
  play();
};
// Şarkı hâlâ yükleniyorsa sesi kapatma
let timer;
const watch = () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (player.getPlayerState() !== YT.PlayerState.BUFFERING) startSilent();
  }, 6000);
};
const unlock = () => {
  touched = true;
  silent = false;
  render();
  play();
};

// Sayfa yenilenmeden geçilir; böylece tıklama şarkıyı doğrudan başlatır
function show(next, animate) {
  if (next === view) return;
  land();
  const leaving = letters();
  if (ready && view === VIEWS.home) homeTime = player.getCurrentTime() || homeTime;
  view = next;
  cover(true);
  if (animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) change(leaving);
  else draw();
  if (!ready || !entered) return;
  stopped = touched = silent = false;
  render();
  load();
  watch();
}
document.querySelectorAll('a[href^="/"]').forEach((a) => a.addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const next = a === link ? VIEWS[view.to] : VIEWS.home;
  if (next === view) return;
  history.pushState(null, "", next.path);
  show(next, true);
}));
addEventListener("popstate", () => show(current()));

// Giriş düğmesi, şarkı arkada sessizce çalmaya başlayınca açılır
const others = [...document.body.children].filter((x) => x !== enter && x.tagName !== "SCRIPT");
others.forEach((x) => { x.inert = true; });
const allowEnter = () => {
  if (!enter.disabled) return;
  enter.disabled = false;
  enter.textContent = "enter";
};
setTimeout(allowEnter, 6000);
enter.addEventListener("click", () => {
  root.classList.remove("locked");
  entered = true;
  paint();
  enteredAt = Date.now();
  others.forEach((x) => { x.inert = false; });
  if (!ready) return;
  // Şarkı arkada sessiz çalıyor: sesi aç ve başa sar
  render();
  player.seekTo(view.start, true);
  play();
  watch();
});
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
icon.addEventListener("click", () => {
  if (!ready) return;
  if (silent) return unlock();
  touched = true;
  stopped = playing;
  if (!stopped) return play();
  cover(true);
  player.pauseVideo();
});
["pointerup", "keydown"].forEach((name) => addEventListener(name, (e) => {
  if (!entered || touched || !ready) return;
  if ([icon, button, link].some((x) => x.contains(e.target))) return;
  if (stopped) touched = true;
  else unlock();
}));

window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("video", {
    width: 356,
    height: 200,
    videoId: view.song,
    playerVars: { controls: 0, playsinline: 1, start: Math.floor(view.start) },
    events: {
      onAutoplayBlocked: () => (entered ? startSilent() : allowEnter()),
      onReady() {
        ready = true;
        render();
        if (!player.getVideoUrl().includes(view.song)) load();
        else play();
        if (entered) watch();
      },
      onStateChange({ data }) {
        playing = data === YT.PlayerState.PLAYING;
        if (playing) allowEnter();
        // Ses açılınca tarayıcı durdurduysa sessiz sürdür
        if (data === YT.PlayerState.PAUSED && !stopped && Date.now() - enteredAt < 3000) startSilent();
        cover(!playing);
        icon.classList.toggle("spin", playing);
        icon.setAttribute("aria-label", playing ? "pause music" : "play music");
        // Şarkı bitince sevilen yerden yeniden başlar
        if (data === YT.PlayerState.ENDED) {
          player.seekTo(view.start, true);
          play();
        }
      },
    },
  });
};
draw();
render();
new Image().src = imageUrl(VIEWS.archive.song);
const api = document.createElement("script");
api.src = "https://www.youtube.com/iframe_api";
document.head.append(api);

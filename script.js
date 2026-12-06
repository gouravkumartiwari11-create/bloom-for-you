const TOTAL_FLOWERS = 317;
const FLOWER_INTERVAL_MS = 135;
const BLOOM_COMPLETE_MS = 2220;
const BLOOM_TYPES = [
  {
    name: "Rose",
    shape: "rose",
    petals: "M0 5 C-28 -18 -68 -53 -59 -96 C-51 -137 -16 -160 19 -148 C60 -134 68 -88 43 -53 C24 -26 15 -7 0 5Z",
    palettes: [
      { light: "#ffb7a4", mid: "#cf3442", dark: "#71212f", center: "#f5c56b", shade: "#401a28" },
      { light: "#ffe0d0", mid: "#e88891", dark: "#9b4655", center: "#e8b862", shade: "#593442" },
      { light: "#f7d8c6", mid: "#c69b81", dark: "#755146", center: "#d8ad67", shade: "#49332d" },
    ],
  },
  {
    name: "Tulip",
    shape: "tulip",
    petals: "M0 6 C-25 -22 -64 -72 -48 -128 C-40 -159 -12 -145 0 -115 C12 -145 40 -159 48 -128 C64 -72 25 -22 0 6Z",
    palettes: [
      { light: "#ffd8ac", mid: "#ec733e", dark: "#9a3428", center: "#f0c05e", shade: "#562321" },
      { light: "#ffe1eb", mid: "#e17b9c", dark: "#963b60", center: "#d7a455", shade: "#512c3e" },
      { light: "#fff0bd", mid: "#e2b64b", dark: "#a3652d", center: "#63372a", shade: "#4b3027" },
    ],
  },
  {
    name: "Sunflower",
    shape: "daisy",
    petals: "M0 4 C-13 -23 -25 -78 -17 -126 C-12 -158 12 -158 18 -126 C26 -78 13 -22 0 4Z",
    palettes: [
      { light: "#fff2a5", mid: "#eab83c", dark: "#a86625", center: "#492d1c", shade: "#59341c" },
      { light: "#ffe6a0", mid: "#d99431", dark: "#8e4d20", center: "#39251a", shade: "#4c2b19" },
    ],
  },
  {
    name: "Lily",
    shape: "lily",
    petals: "M0 6 C-34 -28 -42 -88 -15 -157 C-6 -180 2 -185 13 -156 C40 -88 34 -30 0 6Z",
    palettes: [
      { light: "#fff8e9", mid: "#f1dfc7", dark: "#c28d91", center: "#d69b3a", shade: "#88605e", throat: "#b5444b" },
      { light: "#fff0ef", mid: "#eab1bb", dark: "#bc627b", center: "#e0ae48", shade: "#88435b", throat: "#a83b58" },
      { light: "#fff9e6", mid: "#ead69a", dark: "#bf8647", center: "#8f522b", shade: "#80532d", throat: "#b67a36" },
    ],
  },
  {
    name: "Orchid",
    shape: "orchid",
    petals: "M0 6 C-28 -15 -72 -57 -60 -105 C-53 -134 -24 -139 0 -113 C24 -139 53 -134 60 -105 C72 -57 28 -15 0 6Z",
    palettes: [
      { light: "#ffd2e4", mid: "#d76eaa", dark: "#713d78", center: "#f7d174", shade: "#4a2857", throat: "#ffe69a" },
      { light: "#fff0ec", mid: "#e6b7cd", dark: "#9f688b", center: "#e7c56e", shade: "#59405d", throat: "#f2d783" },
      { light: "#e9c9ff", mid: "#a878d0", dark: "#573b86", center: "#f2d074", shade: "#352552", throat: "#f8df98" },
    ],
  },
  {
    name: "Daisy",
    shape: "daisy",
    petals: "M0 4 C-12 -25 -24 -80 -16 -128 C-11 -159 13 -159 19 -128 C28 -80 12 -23 0 4Z",
    palettes: [
      { light: "#fffef3", mid: "#f7f1df", dark: "#d9d2bb", center: "#e4ae43", shade: "#726a56" },
      { light: "#fff1f4", mid: "#f4d8df", dark: "#ce9aa8", center: "#e8b74e", shade: "#795461" },
      { light: "#fff4d2", mid: "#ecd99c", dark: "#c9a754", center: "#79502a", shade: "#66502d" },
    ],
  },
];

const experience = document.querySelector("#experience");
const stage = document.querySelector("#flower-stage");
const countElement = document.querySelector("#bloom-count");
const typeElement = document.querySelector("#flower-name");
const statusElement = document.querySelector("#garden-status");
const progressFill = document.querySelector("#progress-fill");
const startButton = document.querySelector("#start-garden");
const soundButton = document.querySelector("#sound-toggle");
const soundLabel = document.querySelector("#sound-label");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const bloomTimers = new Set();

let bloomedCount = 0;
let audioContext;
let ambienceGain;
let ambienceSource;

function schedule(callback, delay) {
  const timer = window.setTimeout(() => {
    bloomTimers.delete(timer);
    callback();
  }, delay);
  bloomTimers.add(timer);
}

function updateCounter() {
  countElement.replaceChildren(
    document.createTextNode(`${String(bloomedCount).padStart(3, "0")} `),
    Object.assign(document.createElement("span"), { textContent: `/ ${TOTAL_FLOWERS}` }),
  );
  progressFill.style.width = `${(bloomedCount / TOTAL_FLOWERS) * 100}%`;
}

function makeSeeds(id, palette) {
  const seeds = [];
  const total = 44;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let index = 0; index < total; index += 1) {
    const radius = 8 + Math.sqrt(index / total) * 45;
    const angle = index * goldenAngle;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const size = 1.8 + (index % 4) * 0.35;
    seeds.push(`<ellipse class="center-grain" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${size.toFixed(1)}" ry="${(size * 1.35).toFixed(1)}" transform="rotate(${((angle * 180) / Math.PI).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`);
  }

  return `
    <g class="flower-center">
      <circle r="51" fill="url(#center-gradient-${id})"/>
      <circle r="48" fill="${palette.center}" opacity=".72"/>
      ${seeds.join("")}
      <circle r="49" fill="none" stroke="#f8d57e" stroke-opacity=".35" stroke-width="2"/>
    </g>`;
}

function makeStamens() {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = -70 + index * 28;
    return `<g transform="rotate(${angle})">
      <path class="stamen" d="M0 5 C2 -18 13 -38 17 -58"/>
      <ellipse class="anther" cx="17" cy="-60" rx="5" ry="8" transform="rotate(28 17 -60)"/>
    </g>`;
  }).join("");
}

function petalLayers(type) {
  switch (type.shape) {
    case "rose":
      return [
        { count: 10, scale: 1.03, offset: 0 },
        { count: 8, scale: 0.78, offset: 22 },
        { count: 6, scale: 0.56, offset: 0 },
        { count: 4, scale: 0.36, offset: 28 },
      ];
    case "tulip":
      return [
        { count: 6, scale: 1.04, offset: 0 },
        { count: 3, scale: 0.77, offset: 60 },
      ];
    case "sunflower":
      return [
        { count: 28, scale: 1, offset: 0 },
        { count: 20, scale: 0.8, offset: 6.4 },
      ];
    case "lily":
      return [
        { count: 6, scale: 1.05, offset: 0 },
        { count: 6, scale: 0.9, offset: 30 },
      ];
    case "orchid":
      return [
        { count: 5, scale: 1.04, offset: 0 },
        { count: 5, scale: 0.69, offset: 36 },
      ];
    default:
      return [
        { count: 24, scale: 1, offset: 0 },
        { count: 16, scale: 0.77, offset: 7.5 },
      ];
  }
}

function makePetals(type, id, firstIndex) {
  let petalIndex = firstIndex;
  const layers = petalLayers(type);
  const markup = layers.map((layer, layerIndex) => {
    const delayBase = 1.04 + layerIndex * 0.045;
    return Array.from({ length: layer.count }, (_, index) => {
      const angle = layer.offset + (index * 360) / layer.count;
      const delay = delayBase + index * 0.008;
      const scale = layer.scale * (1 + Math.sin(index * 2.4 + layerIndex) * 0.045);
      const markup = `
        <g transform="rotate(${angle.toFixed(1)})">
          <g class="petal" style="--delay:${delay.toFixed(3)}s;--scale:${scale.toFixed(3)}">
            <path class="petal-outline" d="${type.petals}" fill="url(#petal-gradient-${id})"/>
            <path class="petal-shade" d="${type.petals}" fill="url(#petal-shade-${id})"/>
            <path class="petal-vein" d="M0 -8 C-3 -38 2 -83 0 -124"/>
          </g>
        </g>`;
      petalIndex += 1;
      return markup;
    }).join("");
  }).join("");

  return { markup, count: petalIndex - firstIndex };
}

function createPlant(index) {
  const type = BLOOM_TYPES[index % BLOOM_TYPES.length];
  const palette = type.palettes[Math.floor(index / BLOOM_TYPES.length) % type.palettes.length];
  const id = `flower-${index}`;
  const petals = makePetals(type, id, 0);
  const isDiskFlower = type.name === "Sunflower" || type.name === "Daisy";
  const center = isDiskFlower
    ? makeSeeds(id, palette)
    : `<g class="flower-center">
        <circle r="17" fill="url(#center-gradient-${id})"/>
        ${type.name === "Lily" || type.name === "Orchid" ? makeStamens() : ""}
        ${type.throat ? `<path d="M-19 9 C-15 -7 15 -7 19 9 C14 27 -14 27 -19 9Z" fill="${type.throat}" opacity=".88"/>` : ""}
      </g>`;
  const svg = `
    <svg viewBox="0 0 600 1000" role="presentation" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="stem-gradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#183c26"/>
          <stop offset=".48" stop-color="#719154"/>
          <stop offset="1" stop-color="#294d2c"/>
        </linearGradient>
        <linearGradient id="leaf-gradient" x1="0" y1="0" x2=".8" y2="1">
          <stop offset="0" stop-color="#9bad60"/>
          <stop offset=".37" stop-color="#496d3d"/>
          <stop offset="1" stop-color="#183d29"/>
        </linearGradient>
        <linearGradient id="petal-gradient-${id}" x1="0" y1="0" x2=".24" y2="1">
          <stop offset="0" stop-color="${palette.dark}"/>
          <stop offset=".42" stop-color="${palette.mid}"/>
          <stop offset=".78" stop-color="${palette.light}"/>
          <stop offset="1" stop-color="${palette.mid}"/>
        </linearGradient>
        <linearGradient id="petal-shade-${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".38" stop-color="${palette.shade}" stop-opacity="0"/>
          <stop offset="1" stop-color="${palette.shade}" stop-opacity=".42"/>
        </linearGradient>
        <radialGradient id="center-gradient-${id}" cx=".42" cy=".35">
          <stop offset="0" stop-color="${palette.light}"/>
          <stop offset=".52" stop-color="${palette.center}"/>
          <stop offset="1" stop-color="${palette.dark}"/>
        </radialGradient>
      </defs>

      <g class="plant-roots">
        <path class="root" pathLength="500" d="M300 968 C280 980 253 984 224 996 M300 968 C320 981 350 987 380 997 M299 969 C293 983 292 991 292 1000 M301 969 C312 978 323 983 334 987 M296 970 C276 978 268 986 259 995"/>
      </g>

      <path class="stem" pathLength="1000" d="M300 970 C287 820 314 697 298 565 C285 457 312 414 300 383"/>
      <path class="stem-highlight" pathLength="1000" d="M298 942 C288 812 310 691 296 567 C287 478 305 431 299 395"/>

      <g transform="translate(299 817) rotate(-35) scale(.22)">
        <g class="leaf" style="--leaf-delay:.48s">
          <path class="leaf-shape" d="M0 0 C-38 -73 -112 -114 -169 -91 C-141 -31 -74 13 0 0Z"/>
          <path class="leaf-vein" d="M-3 -3 C-58 -41 -105 -68 -155 -83"/>
          <path class="leaf-vein-small" d="M-47 -33 L-67 -84 M-78 -50 L-104 -98 M-107 -66 L-132 -95"/>
        </g>
      </g>
      <g class="calyx" transform="translate(300 396)">
        <path d="M0 8 C-16 -23 -63 -50 -69 -84 C-34 -77 -10 -40 0 -8 C11 -43 34 -73 69 -83 C64 -48 17 -22 0 8Z" fill="url(#leaf-gradient)" stroke="#234728" stroke-width="3"/>
      </g>

      <g class="flower-head" transform="translate(300 350) scale(1)">
        ${petals.markup}
        ${center}
      </g>
    </svg>`;

  const plant = document.createElement("div");
  plant.className = "plant";
  plant.dataset.index = String(index);
  plant.setAttribute("aria-hidden", "true");
  plant.innerHTML = svg;
  layoutPlant(plant, index);
  stage.append(plant);
  typeElement.textContent = type.name;
  statusElement.textContent = `A ${type.name.toLowerCase()} takes root.`;
  return { plant, type };
}

function plantRandom(index, salt) {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function layoutPlant(plant, index) {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const columns = Math.max(8, Math.min(34, Math.floor(width / 44)));
  const rows = Math.ceil(TOTAL_FLOWERS / columns);
  const column = index % columns;
  const row = Math.floor(index / columns);
  const rowProgress = row / Math.max(1, rows - 1);
  const bloomY = height * (0.16 + rowProgress * 0.54)
    + (plantRandom(index, 1) - 0.5) * Math.min(8, height * 0.012);
  const rise = height - height * (0.01 + plantRandom(index, 2) * 0.035) - bloomY;
  const scale = 0.42 + plantRandom(index, 3) * 0.25;
  const plantHeight = rise / (0.62 * scale);
  const envelope = 1 - rowProgress * 0.24;
  const spread = Math.min(width * 0.86, 1280) * envelope;
  const columnPosition = columns === 1 ? 0.5 : column / (columns - 1);
  const bloomX = width / 2 + (columnPosition - 0.5) * spread
    + (plantRandom(index, 6) - 0.5) * Math.min(14, width * 0.012);
  const bottom = height * (0.01 + plantRandom(index, 4) * 0.035);
  const lean = (plantRandom(index, 5) - 0.5) * 12;
  const rootX = bloomX - Math.sin((lean * Math.PI) / 180) * rise;
  const flowerScale = Math.min(0.38, Math.max(0.15, 68 / rise))
    * Math.min(1, width / 900);

  if (index % 2 === 1) {
    plant.querySelector(".leaf").parentElement.setAttribute(
      "transform",
      "translate(301 704) scale(-1 1) rotate(-36) scale(.22)",
    );
  }
  plant.style.left = `${rootX}px`;
  plant.style.bottom = `${bottom}px`;
  plant.style.width = `${plantHeight * 0.6}px`;
  plant.style.height = `${plantHeight}px`;
  plant.style.transform = `translateX(-50%) rotate(${lean.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
  plant.style.zIndex = String(10 + row + Math.round(scale * 10));
  plant.querySelector(".flower-head").setAttribute("transform", `translate(300 350) scale(${flowerScale.toFixed(3)})`);
}

function finishGarden() {
  experience.classList.remove("experience--running");
  experience.classList.add("experience--complete");
  startButton.textContent = "GROW IT AGAIN";
  typeElement.textContent = "317 blooms";
  statusElement.textContent = "All 317 blooms, grown just for you.";
}

function growNext(index) {
  if (index >= TOTAL_FLOWERS) {
    finishGarden();
    return;
  }

  const { plant, type } = createPlant(index);
  schedule(() => {
    plant.classList.add("plant--bloomed");
    bloomedCount += 1;
    updateCounter();
    statusElement.textContent = `${type.name} in bloom`;
    if (bloomedCount === TOTAL_FLOWERS) {
      finishGarden();
    }
  }, reducedMotion ? 220 : BLOOM_COMPLETE_MS);

  if (index + 1 < TOTAL_FLOWERS) {
    schedule(() => growNext(index + 1), reducedMotion ? 55 : FLOWER_INTERVAL_MS);
  }
}

function startGarden() {
  for (const timer of bloomTimers) {
    window.clearTimeout(timer);
  }
  bloomTimers.clear();
  stage.replaceChildren();
  bloomedCount = 0;
  updateCounter();
  experience.classList.remove("experience--complete");
  experience.classList.add("experience--running");
  startButton.textContent = "GROW THE BOUQUET";
  growNext(0);
}

function createAmbience() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) {
    soundButton.disabled = true;
    soundLabel.textContent = "SOUND UNAVAILABLE";
    return;
  }

  audioContext = new AudioContext();
  const sampleCount = audioContext.sampleRate * 2;
  const noiseBuffer = audioContext.createBuffer(1, sampleCount, audioContext.sampleRate);
  const noise = noiseBuffer.getChannelData(0);
  for (let index = 0; index < sampleCount; index += 1) {
    noise[index] = (Math.random() * 2 - 1) * 0.32;
  }

  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  ambienceGain = audioContext.createGain();
  ambienceGain.gain.value = 0;
  ambienceSource = audioContext.createBufferSource();
  ambienceSource.buffer = noiseBuffer;
  ambienceSource.loop = true;
  ambienceSource.connect(filter);
  filter.connect(ambienceGain);
  ambienceGain.connect(audioContext.destination);
  ambienceSource.start();
}

async function toggleSound() {
  const enabled = soundButton.getAttribute("aria-pressed") !== "true";
  if (enabled && !audioContext) {
    createAmbience();
  }
  if (!audioContext || !ambienceGain) {
    return;
  }

  await audioContext.resume();
  soundButton.setAttribute("aria-pressed", String(enabled));
  soundLabel.textContent = enabled ? "SOUND ON" : "SOUND OFF";
  ambienceGain.gain.setTargetAtTime(enabled ? 0.025 : 0, audioContext.currentTime, 0.7);
}

startButton.addEventListener("click", startGarden);
soundButton.addEventListener("click", toggleSound);
window.addEventListener("resize", () => {
  for (const plant of stage.querySelectorAll(".plant")) {
    layoutPlant(plant, Number(plant.dataset.index));
  }
});

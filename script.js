import * as THREE from "three";

const canvas = document.querySelector("#flower-canvas");
const sceneElement = document.querySelector(".scene");
const startButton = document.querySelector("#start-bloom");
const scene = new THREE.Scene();
const bouquet = new THREE.Group();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  powerPreference: "high-performance",
});
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clock = new THREE.Clock();
const bloomAnimations = [];
const stemAnimations = [];
const STEM_GROW_DURATION = 2.8;
const BUD_PAUSE_DURATION = 0.9;
const PETAL_STAGGER = 0.28;
const PETAL_OPEN_DURATION = 1.72;
let animationStarted = false;
let bloomStartTime = 0;
let bloomFinished = false;

scene.add(bouquet);
camera.position.set(0, 0.1, 13);
camera.lookAt(0, 0, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xffc7e5, 0x08150e, 1.3));

const keyLight = new THREE.DirectionalLight(0xffd9ec, 2.4);
keyLight.position.set(-4, 7, 9);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -7;
keyLight.shadow.camera.right = 7;
keyLight.shadow.camera.top = 8;
keyLight.shadow.camera.bottom = -7;
keyLight.shadow.camera.near = 0.1;
keyLight.shadow.camera.far = 35;
keyLight.shadow.bias = -0.0002;
scene.add(keyLight);

const rimLight = new THREE.PointLight(0xff338c, 16, 12, 1.6);
rimLight.position.set(2.5, 2.8, 2.4);
scene.add(rimLight);

const leafLight = new THREE.PointLight(0x75ed91, 4.5, 10, 1.8);
leafLight.position.set(-3, -2.4, 3);
scene.add(leafLight);

const softLight = new THREE.PointLight(0xffa77e, 5.5, 10, 1.7);
softLight.position.set(0, 1, 5);
scene.add(softLight);

const pinkBase = new THREE.Color("#c52d66");
const pinkCenter = new THREE.Color("#f2a0b7");
const pinkEdge = new THREE.Color("#6d1838");
const pollenPink = new THREE.Color("#e6b874");
const petalParticleTextureCanvas = document.createElement("canvas");
petalParticleTextureCanvas.width = 32;
petalParticleTextureCanvas.height = 32;
const petalParticleContext = petalParticleTextureCanvas.getContext("2d");
const petalParticleGlow = petalParticleContext.createRadialGradient(16, 16, 0, 16, 16, 16);
petalParticleGlow.addColorStop(0, "rgba(255,255,255,1)");
petalParticleGlow.addColorStop(0.35, "rgba(255,255,255,.82)");
petalParticleGlow.addColorStop(1, "rgba(255,255,255,0)");
petalParticleContext.fillStyle = petalParticleGlow;
petalParticleContext.fillRect(0, 0, 32, 32);
const petalBumpCanvas = document.createElement("canvas");
petalBumpCanvas.width = 256;
petalBumpCanvas.height = 128;
const petalBumpContext = petalBumpCanvas.getContext("2d");
const petalBumpData = petalBumpContext.createImageData(256, 128);
let bumpSeed = 128;

for (let index = 0; index < petalBumpData.data.length; index += 4) {
  bumpSeed = (bumpSeed * 1664525 + 1013904223) >>> 0;
  const value = 205 + (bumpSeed / 4294967296) * 50;
  petalBumpData.data[index] = value;
  petalBumpData.data[index + 1] = value;
  petalBumpData.data[index + 2] = value;
  petalBumpData.data[index + 3] = 255;
}

petalBumpContext.putImageData(petalBumpData, 0, 0);
petalBumpContext.strokeStyle = "rgba(70, 18, 38, .11)";
petalBumpContext.lineWidth = 1;

for (let index = 0; index < 11; index += 1) {
  const offset = 12 + index * 10;
  petalBumpContext.beginPath();
  petalBumpContext.moveTo(0, 64);
  petalBumpContext.bezierCurveTo(80, offset, 176, 128 - offset, 256, offset);
  petalBumpContext.stroke();
}

const petalBumpTexture = new THREE.CanvasTexture(petalBumpCanvas);
const petalMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  vertexColors: true,
  roughness: 0.52,
  metalness: 0,
  sheen: 0.86,
  sheenColor: new THREE.Color("#ffb1cb"),
  sheenRoughness: 0.42,
  clearcoat: 0.1,
  clearcoatRoughness: 0.48,
  bumpMap: petalBumpTexture,
  bumpScale: 0.018,
  side: THREE.DoubleSide,
});
const petalParticleMaterial = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.024,
  map: new THREE.CanvasTexture(petalParticleTextureCanvas),
  transparent: true,
  opacity: 0.28,
  alphaTest: 0.02,
  depthWrite: false,
  vertexColors: true,
  blending: THREE.AdditiveBlending,
  sizeAttenuation: true,
});
const petalVeinMaterial = new THREE.LineBasicMaterial({
  color: "#ffe1eb",
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
});
const leafMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  vertexColors: true,
  roughness: 0.72,
  sheen: 0.24,
  sheenColor: new THREE.Color("#86a76a"),
  side: THREE.DoubleSide,
});
const antherGeometry = new THREE.SphereGeometry(0.066, 20, 14);
const antherMaterial = new THREE.MeshPhysicalMaterial({
  color: "#d99b44",
  roughness: 0.58,
  metalness: 0,
  emissive: "#5c3516",
  emissiveIntensity: 0.08,
  clearcoat: 0.08,
});
const stamenMaterial = new THREE.MeshStandardMaterial({
  color: "#8d9f43",
  roughness: 0.58,
  emissive: "#27351a",
  emissiveIntensity: 0.08,
});
const stemMaterial = new THREE.MeshStandardMaterial({
  color: "#315c3c",
  roughness: 0.74,
  emissive: "#0c1e12",
  emissiveIntensity: 0.08,
});
const leafVeinMaterial = new THREE.LineBasicMaterial({
  color: "#9ab278",
  transparent: true,
  opacity: 0.3,
});

function petalSurface(u, v, length, width, phase = 0, shape = "lily") {
  const isRose = shape === "rose";
  const isDaisy = shape === "daisy";
  const along = Math.max(0, Math.sin(Math.PI * Math.pow(u, isRose ? 0.72 : 0.86)));
  const taper = isRose ? 0.34 + u * 0.66 : isDaisy ? 0.38 + u * 0.62 : 0.18 + u * 0.82;
  const widthAt = width * Math.pow(along, isRose ? 0.68 : 0.76) * taper;
  const wave = isRose ? 0.045 : isDaisy ? 0.018 : 0.065;
  const rimWave = 1 + Math.sin(u * 19 + phase) * wave * Math.abs(v);
  const centerDrift = Math.sin(u * Math.PI) * Math.sin(phase) * 0.12;
  const x = v * widthAt * rimWave + centerDrift;
  const y = length * u + Math.sin(u * Math.PI) * 0.045
    - (isRose ? 0.23 : 0.16) * u * u * u + Math.sin(u * 19 + phase) * 0.045 * Math.abs(v);
  const cup = Math.sin(u * Math.PI);
  const cupDepth = isRose ? 0.38 : isDaisy ? 0.1 : 0.26;
  const z = cupDepth * cup * (1 - v * v) + 0.26 * u * u
    + (isRose ? 0.27 : 0.18) * Math.pow(Math.abs(v), 1.5) * cup
    + Math.sin(u * 16 + phase) * (isDaisy ? 0.018 : 0.055) * Math.abs(v) * cup;

  return new THREE.Vector3(x, y, z);
}

function createPetalGeometry(length, width, phase, palette, shape = "lily") {
  const alongSegments = 68;
  const acrossSegments = 32;
  const vertices = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const baseColor = new THREE.Color(palette?.base || "#c52d66");
  const centerColor = new THREE.Color(palette?.center || "#f2a0b7");
  const edgeColor = new THREE.Color(palette?.edge || "#6d1838");
  const rimColor = new THREE.Color(palette?.rim || "#ffe6eb");

  for (let row = 0; row <= alongSegments; row += 1) {
    const u = row / alongSegments;

    for (let column = 0; column <= acrossSegments; column += 1) {
      const v = (column / acrossSegments) * 2 - 1;
      const point = petalSurface(u, v, length, width, phase, shape);
      const bodyLight = 0.14 + Math.pow(Math.sin(Math.PI * u), 0.72) * 0.64;
      const edgeShade = Math.pow(Math.abs(v), 1.7) * (shape === "rose" ? 0.36 : 0.5);
      const color = edgeColor.clone().lerp(baseColor, bodyLight);

      color.lerp(edgeColor, edgeShade);
      const centerRidge = Math.exp(-Math.pow(v * 2.6, 2)) * (0.28 + 0.72 * Math.sin(Math.PI * u));
      color.lerp(centerColor, centerRidge * 0.34);
      color.lerp(rimColor, Math.pow(Math.abs(v), 5) * 0.12);
      color.multiplyScalar(0.98 + Math.sin(u * 21 + v * 13 + phase) * 0.018);

      vertices.push(point.x, point.y, point.z);
      colors.push(color.r, color.g, color.b);
      uvs.push(u, column / acrossSegments);

      if (row < alongSegments && column < acrossSegments) {
        const a = row * (acrossSegments + 1) + column;
        const b = a + acrossSegments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createPetalParticles(length, width, phase, seed) {
  const positions = [];
  const colors = [];
  let state = seed + 41;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const count = 420;

  for (let index = 0; index < count; index += 1) {
    const u = 0.035 + random() * 0.93;
    const v = random() * 2 - 1;
    const point = petalSurface(u, v, length, width, phase);
    const color = pinkEdge.clone().lerp(pinkBase, 0.28 + Math.pow(Math.sin(Math.PI * u), 0.72) * 0.58);
    const innerGlow = Math.max(0, 1 - Math.abs(v) * 2.1) * Math.sin(Math.PI * u);

    color.lerp(pinkCenter, innerGlow * 0.36);
    color.lerp(pollenPink, Math.max(0, 1 - u * 7) * (0.12 + random() * 0.18));
    color.multiplyScalar(0.62 + random() * 0.44);
    positions.push(point.x, point.y, point.z + 0.016 + random() * 0.008);
    colors.push(color.r, color.g, color.b);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function createPetalVeins(length, width, phase, shape = "lily") {
  const positions = [];
  const offsets = [-0.66, -0.34, 0, 0.34, 0.66];
  const segments = 32;

  offsets.forEach((offset) => {
    for (let step = 0; step < segments; step += 1) {
      const u1 = 0.08 + (step / segments) * 0.78;
      const u2 = 0.08 + ((step + 1) / segments) * 0.78;
      const first = petalSurface(u1, offset * Math.pow(u1, 0.7), length, width, phase, shape);
      const second = petalSurface(u2, offset * Math.pow(u2, 0.7), length, width, phase, shape);

      positions.push(
        first.x, first.y, first.z + 0.014,
        second.x, second.y, second.z + 0.014,
      );
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function createPetalSpots(length, width, phase, seed) {
  const positions = [];
  let state = seed + 313;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  for (let index = 0; index < 24; index += 1) {
    const u = 0.1 + random() * 0.42;
    const v = (random() * 2 - 1) * (0.28 + u * 0.92);
    const point = petalSurface(u, v, length, width, phase);
    positions.push(point.x, point.y, point.z + 0.023);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function createPetal(angle, bloomDelay, seed) {
  const length = 1.8 + Math.random() * 0.75;
  const width = 0.72 + Math.random() * 0.58;
  const phase = angle * 0.05 + seed * 0.41;
  const petal = new THREE.Group();
  const surface = new THREE.Mesh(createPetalGeometry(length, width, phase), petalMaterial);
  surface.castShadow = true;
  surface.receiveShadow = true;

  petal.rotation.z = angle + (Math.random() - 0.5) * 0.26;
  petal.rotation.x = (Math.random() - 0.5) * 0.3;
  petal.rotation.y = Math.sin(angle) * 0.28 + (Math.random() - 0.5) * 0.2;
  petal.scale.setScalar(0.025);
  petal.userData.openAt = bloomDelay;
  petal.userData.phase = phase;
  petal.userData.restTilt = petal.rotation.x;

  petal.add(surface);
  petal.add(new THREE.LineSegments(createPetalVeins(length, width, phase), petalVeinMaterial));
  petal.add(new THREE.Points(
    createPetalSpots(length, width, phase, seed),
    new THREE.PointsMaterial({
      color: "#70203e",
      size: 0.018,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      sizeAttenuation: true,
    }),
  ));
  petal.add(new THREE.Points(createPetalParticles(length, width, phase, seed), petalParticleMaterial));
  return petal;
}

function createBloomPetal(angle, bloomDelay, seed, spec, veinMaterial) {
  const phase = angle * 0.05 + seed * 0.41;
  const petal = new THREE.Group();
  const surface = new THREE.Mesh(
    createPetalGeometry(spec.length, spec.width, phase, spec.palette, spec.shape),
    petalMaterial,
  );
  surface.castShadow = true;
  surface.receiveShadow = true;

  petal.rotation.z = angle + (Math.random() - 0.5) * 0.1;
  petal.rotation.x = spec.tilt + (Math.random() - 0.5) * 0.08;
  petal.rotation.y = Math.sin(angle) * 0.12;
  petal.position.set(-Math.sin(angle) * spec.offset, Math.cos(angle) * spec.offset, spec.depth);
  petal.scale.setScalar(0.025);
  petal.userData.openAt = bloomDelay;
  petal.userData.phase = phase;
  petal.userData.restTilt = petal.rotation.x;
  petal.add(surface);
  petal.add(new THREE.LineSegments(
    createPetalVeins(spec.length, spec.width, phase, spec.shape),
    veinMaterial,
  ));
  return petal;
}

function addStamens(head, revealAt) {
  const center = new THREE.Group();
  const heart = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 20, 16),
    new THREE.MeshPhysicalMaterial({
      color: "#8e5a48",
      roughness: 0.62,
      emissive: "#301a17",
      emissiveIntensity: 0.08,
    }),
  );
  heart.scale.set(1, 0.78, 0.68);
  heart.position.set(0, 0.015, 0.12);
  center.add(heart);

  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2 + 0.16;
    const spread = 0.38 + (index % 2) * 0.08;
    const end = new THREE.Vector3(
      Math.cos(angle) * spread,
      0.25 + Math.sin(angle) * 0.22 + 0.38,
      0.17 + (index % 2) * 0.05,
    );
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, 0.16),
      new THREE.Vector3(end.x * 0.28, 0.2 + Math.sin(angle) * 0.08, 0.25),
      new THREE.Vector3(end.x * 0.78, end.y * 0.84, 0.21),
      end,
    ]);
    const filament = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.014, 7, false), stamenMaterial);
    const anther = new THREE.Mesh(antherGeometry, antherMaterial);

    anther.position.copy(end);
    anther.scale.set(0.68, 1.28, 0.62);
    anther.rotation.z = angle * 0.22;
    center.add(filament, anther);
  }

  const pistilCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.17),
    new THREE.Vector3(0.02, 0.3, 0.24),
    new THREE.Vector3(-0.02, 0.62, 0.27),
    new THREE.Vector3(0, 0.86, 0.25),
  ]);
  const pistil = new THREE.Mesh(
    new THREE.TubeGeometry(pistilCurve, 24, 0.018, 7, false),
    new THREE.MeshStandardMaterial({ color: "#a9a56a", roughness: 0.58 }),
  );
  const stigma = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 14, 10),
    new THREE.MeshPhysicalMaterial({ color: "#d0b26a", roughness: 0.52 }),
  );
  stigma.position.set(0, 0.86, 0.25);
  stigma.scale.set(1, 0.7, 0.82);
  center.add(pistil, stigma);
  center.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  center.position.z = 0.16;
  center.userData.revealAt = revealAt;
  center.visible = false;
  head.add(center);
  return center;
}

function addSimpleFlowerCenter(head, type, revealAt, palette) {
  const center = new THREE.Group();
  const isDaisy = type === "daisy";
  const radius = isDaisy ? 0.3 : 0.18;
  const heart = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 20),
    new THREE.MeshPhysicalMaterial({
      color: palette.core,
      roughness: isDaisy ? 0.72 : 0.44,
      clearcoat: isDaisy ? 0.04 : 0.28,
    }),
  );
  heart.scale.set(1, 1, 0.42);
  heart.position.z = 0.25;
  heart.castShadow = true;
  center.add(heart);

  if (isDaisy) {
    const seedPositions = [];

    for (let index = 0; index < 64; index += 1) {
      const radiusFromCenter = 0.055 + Math.sqrt(index / 64) * 0.2;
      const angle = index * 2.39996;
      seedPositions.push(
        Math.cos(angle) * radiusFromCenter,
        Math.sin(angle) * radiusFromCenter,
        0.39 + (index % 3) * 0.003,
      );
    }

    const seedGeometry = new THREE.BufferGeometry();
    seedGeometry.setAttribute("position", new THREE.Float32BufferAttribute(seedPositions, 3));
    center.add(new THREE.Points(
      seedGeometry,
      new THREE.PointsMaterial({
        color: "#80541f",
        size: 0.024,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.8,
      }),
    ));
  }

  center.position.z = 0.16;
  center.userData.revealAt = revealAt;
  center.visible = false;
  head.add(center);
  return center;
}

function createLeafGeometry(length, width) {
  const along = 28;
  const across = 10;
  const positions = [];
  const colors = [];
  const indices = [];
  const dark = new THREE.Color("#103c28");
  const light = new THREE.Color("#54794b");

  for (let row = 0; row <= along; row += 1) {
    const u = row / along;
    const halfWidth = width * Math.pow(Math.sin(Math.PI * u), 0.82) * (0.22 + u * 0.78);

    for (let column = 0; column <= across; column += 1) {
      const v = (column / across) * 2 - 1;
      const color = dark.clone().lerp(light, 0.13 + u * 0.56 + (1 - Math.abs(v)) * 0.17);
      positions.push(
        v * halfWidth,
        length * u,
        0.09 * Math.sin(u * Math.PI) * (1 - v * v) + 0.1 * u * u,
      );
      colors.push(color.r, color.g, color.b);

      if (row < along && column < across) {
        const a = row * (across + 1) + column;
        const b = a + across + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addClosedBud(head, palette) {
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.13, 0.06),
    new THREE.Vector2(0.23, 0.24),
    new THREE.Vector2(0.28, 0.5),
    new THREE.Vector2(0.23, 0.76),
    new THREE.Vector2(0.13, 0.96),
    new THREE.Vector2(0, 1.08),
  ];
  const geometry = new THREE.LatheGeometry(profile, 32);
  const positions = geometry.attributes.position;
  const colors = [];
  const green = new THREE.Color("#527a3d");
  const deepPink = new THREE.Color(palette.edge);
  const lightPink = new THREE.Color(palette.center);

  for (let index = 0; index < positions.count; index += 1) {
    const height = positions.getY(index) / 1.08;
    const color = green.clone().lerp(deepPink, THREE.MathUtils.smoothstep(height, 0.1, 0.55));
    color.lerp(lightPink, THREE.MathUtils.smoothstep(height, 0.48, 1) * 0.7);
    colors.push(color.r, color.g, color.b);
  }

  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const bud = new THREE.Group();
  const budBody = new THREE.Mesh(
    geometry,
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.48,
      sheen: 0.56,
      sheenColor: new THREE.Color(palette.center),
    }),
  );
  budBody.position.y = 0.08;
  budBody.castShadow = true;
  budBody.receiveShadow = true;
  bud.add(budBody);

  for (let index = 0; index < 3; index += 1) {
    const angle = (index / 3) * Math.PI * 2;
    const sepal = new THREE.Mesh(createLeafGeometry(0.55, 0.13), leafMaterial);
    sepal.castShadow = true;
    sepal.receiveShadow = true;
    sepal.position.set(Math.sin(angle) * 0.1, 0.04, Math.cos(angle) * 0.1);
    sepal.rotation.set(-0.2, angle, angle);
    bud.add(sepal);
  }

  head.add(bud);
  return bud;
}

function addLeaves(stemGroup, curve, seed, delay) {
  const leaves = [
    { t: 0.32, angle: -1.05, length: 1.72, width: 0.31 },
    { t: 0.49, angle: 1.1, length: 1.53, width: 0.28 },
    { t: 0.66, angle: -0.88, length: 1.2, width: 0.23 },
  ];

  leaves.forEach((config, index) => {
    const point = curve.getPointAt(config.t);
    const leaf = new THREE.Group();
    const blade = new THREE.Mesh(createLeafGeometry(config.length, config.width), leafMaterial);
    blade.castShadow = true;
    blade.receiveShadow = true;
    const veinPoints = [];

    for (let step = 2; step <= 25; step += 1) {
      const u = step / 28;
      veinPoints.push(new THREE.Vector3(0, config.length * u, 0.105 * Math.sin(u * Math.PI) + 0.018));
    }

    leaf.add(blade);
    leaf.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(veinPoints),
      leafVeinMaterial,
    ));
    leaf.position.copy(point);
    leaf.rotation.z = config.angle + (seed % 2 ? 0.08 : -0.08);
    leaf.rotation.x = -0.12 - index * 0.035;
    leaf.scale.setScalar(0.025);
    leaf.userData.openAt = delay + STEM_GROW_DURATION * config.t;
    stemGroup.add(leaf);
    bloomAnimations.push({ object: leaf, openAt: leaf.userData.openAt, duration: 0.78, leaf: true });
  });
}

function getFlowerPetals(type, palette) {
  if (type === "lily") {
    return [-150, -91, -32, 29, 90, 151].map((degrees, index) => ({
      angle: degrees * THREE.MathUtils.DEG2RAD,
      length: 1.95 + (index % 3) * 0.15,
      width: 0.83 + (index % 2) * 0.12,
      shape: "lily",
      offset: 0,
      depth: 0,
      tilt: 0.04,
      palette,
    }));
  }

  if (type === "rose") {
    const petals = [];
    const rings = [
      { count: 8, length: 1.08, width: 0.62, offset: 0.08, depth: 0, tilt: 0.08, phase: 0 },
      { count: 6, length: 0.76, width: 0.47, offset: 0.04, depth: 0.09, tilt: -0.22, phase: Math.PI / 8 },
    ];

    rings.forEach((ring) => {
      for (let index = 0; index < ring.count; index += 1) {
        petals.push({
          angle: (index / ring.count) * Math.PI * 2 + ring.phase,
          length: ring.length + (Math.random() - 0.5) * 0.13,
          width: ring.width + (Math.random() - 0.5) * 0.07,
          shape: "rose",
          offset: ring.offset,
          depth: ring.depth,
          tilt: ring.tilt,
          palette,
        });
      }
    });

    return petals;
  }

  return Array.from({ length: 14 }, (_, index) => ({
    angle: (index / 14) * Math.PI * 2,
    length: 1.22 + (index % 3) * 0.07,
    width: 0.2 + (index % 2) * 0.025,
    shape: "daisy",
    offset: 0.015,
    depth: 0,
    tilt: 0,
    palette,
  }));
}

function createFlower({ type, root, head, scale, delay, tilt, palette }, index) {
  const plant = new THREE.Group();
  const stemGroup = new THREE.Group();
  const points = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(head[0] * 0.08, head[1] * 0.3, head[2] * 0.04),
    new THREE.Vector3(head[0] * 0.28, head[1] * 0.62, head[2] * 0.22),
    new THREE.Vector3(head[0] * 0.77, head[1] * 0.84, head[2] * 0.64),
    new THREE.Vector3(head[0], head[1], head[2]),
  ];
  const stemCurve = new THREE.CatmullRomCurve3(points);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 75, 0.043, 9, false), stemMaterial);
  stem.castShadow = true;
  stem.receiveShadow = true;
  const headGroup = new THREE.Group();
  const petalSpecs = getFlowerPetals(type, palette);
  const petalStagger = type === "lily" ? PETAL_STAGGER : type === "rose" ? 0.11 : 0.075;
  const petalDuration = type === "lily" ? PETAL_OPEN_DURATION : type === "rose" ? 1.48 : 1.22;
  const petalGroups = [];
  const veinMaterial = new THREE.LineBasicMaterial({
    color: palette.vein,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });

  plant.position.set(...root);
  plant.scale.setScalar(scale);
  plant.visible = false;
  bouquet.add(plant);

  stemGroup.add(stem);
  addLeaves(stemGroup, stemCurve, index, delay);
  plant.add(stemGroup);
  stemGroup.scale.y = 0.015;
  stemAnimations.push({ object: stemGroup, openAt: delay, duration: STEM_GROW_DURATION });

  headGroup.position.set(0, 0, 0);
  headGroup.rotation.set(tilt[0], tilt[1], tilt[2]);
  headGroup.userData.restRotation = headGroup.rotation.clone();
  headGroup.userData.targetPosition = new THREE.Vector3(...head);
  plant.add(headGroup);
  const bud = addClosedBud(headGroup, palette);
  bud.visible = false;

  petalSpecs.forEach((spec, petalIndex) => {
    const openAt = delay + STEM_GROW_DURATION + BUD_PAUSE_DURATION + petalIndex * petalStagger;
    const petal = createBloomPetal(spec.angle, openAt, index * 31 + petalIndex, spec, veinMaterial);

    headGroup.add(petal);
    petalGroups.push(petal);
    petal.visible = false;
    bloomAnimations.push({ object: petal, openAt, duration: petalDuration });
  });

  const stamensRevealAt = delay + STEM_GROW_DURATION + BUD_PAUSE_DURATION
    + (petalSpecs.length - 1) * petalStagger + petalDuration * 0.76;
  const center = type === "lily"
    ? addStamens(headGroup, stamensRevealAt)
    : addSimpleFlowerCenter(headGroup, type, stamensRevealAt, palette);

  return {
    plant,
    headGroup,
    petalGroups,
    center,
    bud,
    delay,
    scale,
    root,
    petalCount: petalSpecs.length,
    petalStagger,
    petalDuration,
  };
}

function addBouquetGrasses() {
  const clumps = [
    { x: -2.35, z: -0.35, delay: 0.18 },
    { x: -1.75, z: 0.12, delay: 0.34 },
    { x: -1.05, z: -0.55, delay: 0.52 },
    { x: 0.95, z: -0.6, delay: 0.3 },
    { x: 1.7, z: 0.08, delay: 0.46 },
    { x: 2.35, z: -0.32, delay: 0.2 },
  ];

  clumps.forEach((clump, clumpIndex) => {
    [-1, 0, 1].forEach((side, bladeIndex) => {
      const length = 2.15 + ((clumpIndex + bladeIndex) % 4) * 0.34;
      const blade = new THREE.Group();
      const mesh = new THREE.Mesh(createLeafGeometry(length, 0.09 + (bladeIndex % 2) * 0.025), leafMaterial);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      blade.add(mesh);
      blade.position.set(clump.x + side * 0.1, -4.48, clump.z + bladeIndex * 0.08);
      blade.rotation.z = side * (0.24 + clumpIndex * 0.025);
      blade.rotation.x = -0.12 - bladeIndex * 0.05;
      blade.scale.setScalar(0.025);
      blade.visible = false;
      bouquet.add(blade);
      bloomAnimations.push({
        object: blade,
        openAt: clump.delay + bladeIndex * 0.12,
        duration: 1.65,
        leaf: true,
      });
    });
  });
}

function addBouquetWrap() {
  const wrap = new THREE.Group();
  const paper = new THREE.Mesh(
    new THREE.ConeGeometry(1.48, 2.35, 12, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: "#b9a092",
      roughness: 0.78,
      sheen: 0.18,
      side: THREE.DoubleSide,
    }),
  );
  paper.rotation.x = Math.PI;
  paper.position.y = -0.05;
  paper.castShadow = true;
  paper.receiveShadow = true;
  wrap.add(paper);

  const ribbon = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.05, 10, 64),
    new THREE.MeshPhysicalMaterial({
      color: "#9d3e61",
      roughness: 0.38,
      metalness: 0.08,
      clearcoat: 0.68,
    }),
  );
  ribbon.rotation.x = Math.PI / 2;
  ribbon.position.y = 0.3;
  ribbon.castShadow = true;
  wrap.add(ribbon);
  wrap.position.set(0, -3.08, 1.32);
  wrap.scale.setScalar(0.025);
  wrap.visible = false;
  bouquet.add(wrap);
  bloomAnimations.push({ object: wrap, openAt: 1.25, duration: 1.35, leaf: true });
}

const flowerConfigs = [
  {
    type: "lily",
    root: [-0.38, -4.45, -0.82],
    head: [-1.25, 6.95, -0.12],
    scale: 0.91,
    delay: 0,
    tilt: [-0.67, 0.2, -0.16],
    palette: {
      base: "#d83e79", center: "#ffc0d1", edge: "#751d43", rim: "#ffe6ee",
      core: "#8e5a48", vein: "#ffe1eb",
    },
  },
  {
    type: "lily",
    root: [0.4, -4.48, -0.92],
    head: [1.32, 6.7, -0.16],
    scale: 0.84,
    delay: 0.72,
    tilt: [-0.62, -0.2, 0.12],
    palette: {
      base: "#f0d9b6", center: "#fff2d6", edge: "#ad775c", rim: "#fff8e9",
      core: "#976b42", vein: "#fff1d9",
    },
  },
  {
    type: "rose",
    root: [-0.4, -4.52, 0.04],
    head: [-2.9, 7.25, 0.16],
    scale: 0.78,
    delay: 1.25,
    tilt: [-0.38, 0.1, -0.08],
    palette: {
      base: "#bd2c53", center: "#ff899d", edge: "#68142f", rim: "#ffd1d9",
      core: "#741d38", vein: "#ffd1d9",
    },
  },
  {
    type: "rose",
    root: [0.35, -4.5, 0.18],
    head: [2.78, 7.05, 0.22],
    scale: 0.75,
    delay: 1.78,
    tilt: [-0.4, -0.1, 0.08],
    palette: {
      base: "#e97878", center: "#ffd0ac", edge: "#963d47", rim: "#ffe6cb",
      core: "#873742", vein: "#ffe0cf",
    },
  },
  {
    type: "daisy",
    root: [-0.22, -4.52, 0.82],
    head: [-1.3, 7.15, 0.75],
    scale: 0.71,
    delay: 2.05,
    tilt: [-0.22, 0.02, -0.04],
    palette: {
      base: "#fff3d5", center: "#fff9e9", edge: "#d8bc88", rim: "#fffdf4",
      core: "#e6ac37", vein: "#fff4dc",
    },
  },
  {
    type: "daisy",
    root: [0.3, -4.55, 0.95],
    head: [1.12, 7.45, 0.82],
    scale: 0.67,
    delay: 2.58,
    tilt: [-0.24, -0.02, 0.05],
    palette: {
      base: "#f8f6e8", center: "#fffdf1", edge: "#b4b28e", rim: "#ffffff",
      core: "#d89928", vein: "#f9f2d8",
    },
  },
];

const flowerPlants = flowerConfigs.map(createFlower);
addBouquetGrasses();
addBouquetWrap();
const bloomDuration = Math.max(...flowerPlants.map(({ delay, petalCount, petalStagger, petalDuration }) =>
  delay + STEM_GROW_DURATION + BUD_PAUSE_DURATION
  + (petalCount - 1) * petalStagger + petalDuration + 0.75,
));

const dustPositions = [];
const dustColors = [];
const dustPhases = [];
const dustCount = reducedMotion ? 0 : 105;
const dustTextureCanvas = document.createElement("canvas");
const dustContext = dustTextureCanvas.getContext("2d");
dustTextureCanvas.width = 32;
dustTextureCanvas.height = 32;
const dustGradient = dustContext.createRadialGradient(16, 16, 0, 16, 16, 16);
dustGradient.addColorStop(0, "rgba(255,235,246,1)");
dustGradient.addColorStop(0.28, "rgba(255,155,204,.72)");
dustGradient.addColorStop(1, "rgba(255,90,160,0)");
dustContext.fillStyle = dustGradient;
dustContext.fillRect(0, 0, 32, 32);

for (let index = 0; index < dustCount; index += 1) {
  dustPositions.push((Math.random() - 0.5) * 8.6, (Math.random() - 0.5) * 8, -2.8 + Math.random() * 2.2);
  dustColors.push(1, 0.75 + Math.random() * 0.2, 0.88 + Math.random() * 0.12);
  dustPhases.push(Math.random() * Math.PI * 2);
}

const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute("position", new THREE.Float32BufferAttribute(dustPositions, 3));
dustGeometry.setAttribute("color", new THREE.Float32BufferAttribute(dustColors, 3));
const dustMaterial = new THREE.PointsMaterial({
  size: 0.105,
  map: new THREE.CanvasTexture(dustTextureCanvas),
  transparent: true,
  opacity: 0.58,
  depthWrite: false,
  vertexColors: true,
  blending: THREE.AdditiveBlending,
  sizeAttenuation: true,
});
const dust = new THREE.Points(dustGeometry, dustMaterial);
scene.add(dust);

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  bouquet.scale.x = width < 600 ? 0.76 : 1;
  camera.position.z = width < 600 ? 18 : 12.8;
  camera.fov = width < 600 ? 38 : 37;
  camera.updateProjectionMatrix();
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function animate() {
  const elapsed = animationStarted
    ? (reducedMotion ? bloomDuration + 1 : clock.getElapsedTime() - bloomStartTime)
    : 0;

  bloomAnimations.forEach(({ object, openAt, duration, leaf }) => {
    const progress = THREE.MathUtils.clamp((elapsed - openAt) / duration, 0, 1);
    const eased = easeOutCubic(progress);
    const scale = 0.025 + eased * 0.975;

    if (leaf) {
      object.visible = animationStarted && progress > 0;
      object.scale.setScalar(scale);
    } else {
      object.visible = animationStarted && elapsed >= openAt;
      object.scale.set(scale, scale, scale);
      object.rotation.x = object.userData.restTilt
        + (reducedMotion ? 0 : Math.sin(elapsed * 0.62 + openAt) * 0.018);
    }
  });

  stemAnimations.forEach(({ object, openAt, duration }) => {
    const progress = THREE.MathUtils.clamp((elapsed - openAt) / duration, 0, 1);
    object.scale.y = 0.015 + easeOutCubic(progress) * 0.985;
  });

  flowerPlants.forEach(({ plant, headGroup, center, bud, delay }, index) => {
    plant.visible = animationStarted;
    const stemProgress = THREE.MathUtils.clamp((elapsed - delay) / STEM_GROW_DURATION, 0, 1);
    headGroup.position.copy(headGroup.userData.targetPosition)
      .multiplyScalar(easeOutCubic(stemProgress));

    const budStart = delay + STEM_GROW_DURATION - 0.08;
    const firstPetalOpens = delay + STEM_GROW_DURATION + BUD_PAUSE_DURATION;
    const budProgress = THREE.MathUtils.clamp((elapsed - budStart) / 0.28, 0, 1);
    bud.visible = animationStarted && elapsed >= budStart && elapsed < firstPetalOpens;
    bud.scale.setScalar(0.025 + easeOutCubic(budProgress) * 0.975);

    const revealAt = center.userData.revealAt;
    const opened = THREE.MathUtils.clamp((elapsed - revealAt) / 0.7, 0, 1);
    center.visible = animationStarted && opened > 0;
    center.scale.setScalar(0.82 + opened * 0.18);
    if (!reducedMotion) {
      plant.rotation.z = Math.sin(elapsed * 0.43 + index * 1.6) * 0.018;
      headGroup.rotation.z = headGroup.userData.restRotation.z
        + Math.sin(elapsed * 0.75 + index) * 0.018;
      headGroup.rotation.x = headGroup.userData.restRotation.x
        + Math.sin(elapsed * 0.5 + index) * 0.014;
    }
  });

  if (dustCount > 0) {
    const positions = dustGeometry.attributes.position;
    for (let index = 0; index < dustCount; index += 1) {
      positions.setY(index, ((dustPositions[index * 3 + 1] + elapsed * (0.1 + (index % 5) * 0.014)) % 8) - 4);
      positions.setX(index, dustPositions[index * 3] + Math.sin(elapsed * 0.32 + dustPhases[index]) * 0.13);
    }
    positions.needsUpdate = true;
  }

  if (animationStarted && !bloomFinished && elapsed >= bloomDuration) {
    bloomFinished = true;
    sceneElement.classList.add("scene--bloomed");
    startButton.disabled = false;
    startButton.textContent = "BLOOM AGAIN";
  }

  renderer.render(scene, camera);
  if (!reducedMotion) {
    window.requestAnimationFrame(animate);
  }
}

function startBloom() {
  animationStarted = true;
  bloomFinished = false;
  bloomStartTime = clock.getElapsedTime();
  sceneElement.classList.add("scene--started");
  sceneElement.classList.remove("scene--bloomed");
  startButton.disabled = true;
  startButton.textContent = "GROWING...";

  if (reducedMotion) {
    animate();
  }
}

window.addEventListener("resize", resize, { passive: true });
startButton.addEventListener("click", startBloom);
resize();
animate();

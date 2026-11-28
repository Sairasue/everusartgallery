
/* =====================================================================
   museum.js — the EVERUS 3D museum (museum.html)

   The halls are BUILT FROM THE ARTWORK LISTS in data.js, so they grow by
   themselves: more paintings = longer walls, more sculptures = a longer hall.
   Approved uploads are added automatically (see config.js / supabase-setup.sql).

   Contents
     1. Imports, helpers and state      6. Sculpture Hall
     2. Procedural textures              7. Painting Hall
     3. Renderer, scene, camera          8. Lighting mode + music
     4. Image loader                     9. Moving around (walk, look, view)
     5. 3D model (.glb) loader queue    10. Interface, input and main loop
   ===================================================================== */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from './config.js';
import { loadArtworks, imageCandidates, metaOf, PAINT_WALLS } from './data.js';

/* ---------- 1. Helpers and state ---------- */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GOLD = 0xd4af37, EYE = 1.7;

/* State lives at the top because the builders below use it later */
let hallKey = 'sculpture';   // which hall is open
let items = [], pickables = [];
let mode = 'walk';           // 'walk' = standing and looking around | 'focus' = viewing one artwork
let current = -1;            // index of the artwork being viewed
let expanded = false;        // is the long description open?
let yaw = 0, pitch = 0;
let tween = null;            // the camera glide that is running
let started = false;         // has the visitor pressed ENTER?

$('startStatus').textContent = 'Loading the artworks…';

/* ---------- 2. Procedural textures (drawn with code, no files needed) ---------- */
function paintTexture(style, seed) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 400;
  const g = c.getContext('2d');
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  if (style === 'renaissance') {
    const gr = g.createRadialGradient(256, 170, 20, 256, 200, 330);
    gr.addColorStop(0, '#d9a35b'); gr.addColorStop(.35, '#6b3f1d'); gr.addColorStop(1, '#120a05');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 400);
    g.fillStyle = '#2a1810'; g.beginPath(); g.moveTo(120, 400); g.quadraticCurveTo(256, 190, 392, 400); g.fill();
    g.fillStyle = '#e8c08a'; g.beginPath(); g.ellipse(256, 150, 52, 68, 0, 0, 7); g.fill();
    g.fillStyle = '#1a0f08'; g.beginPath(); g.ellipse(256, 112, 60, 48, 0, Math.PI, 0); g.fill();
  } else if (style === 'impressionist') {
    g.fillStyle = '#9ec5d8'; g.fillRect(0, 0, 512, 400);
    for (let i = 0; i < 900; i++) {
      const y = rnd() * 400, hue = y < 190 ? 190 + rnd() * 40 : 60 + rnd() * 90;
      g.fillStyle = `hsla(${hue},55%,${45 + rnd() * 30}%,.7)`;
      g.beginPath(); g.ellipse(rnd() * 512, y, 10 + rnd() * 14, 4 + rnd() * 6, rnd() * .6, 0, 7); g.fill();
    }
  } else {
    g.fillStyle = ['#f1e9d8', '#1d1d22', '#b3392b'][seed % 3]; g.fillRect(0, 0, 512, 400);
    const cols = ['#d4af37', '#1f3a5f', '#b3392b', '#111', '#f1e9d8'];
    for (let i = 0; i < 7; i++) {
      g.fillStyle = cols[Math.floor(rnd() * 5)];
      const x = rnd() * 380, y = rnd() * 280, w = 40 + rnd() * 160, h = 40 + rnd() * 130;
      if (rnd() > .5) g.fillRect(x, y, w, h);
      else { g.beginPath(); g.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, 7); g.fill(); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function checkerTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#17130f'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#241d14'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
  g.strokeStyle = 'rgba(212,175,55,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* terracotta + cream diamond mosaic for the sculpture hall floor */
function mosaicTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#efe8d8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = i * 128, y = j * 128, cx = x + 64, cy = y + 64, alt = (i + j) % 2 === 0;
    g.fillStyle = alt ? '#a4513a' : '#cbbb9c';
    g.beginPath(); g.moveTo(cx, y + 6); g.lineTo(x + 122, cy); g.lineTo(cx, y + 122); g.lineTo(x + 6, cy); g.closePath(); g.fill();
    g.fillStyle = alt ? '#efe8d8' : '#a4513a';
    g.beginPath(); g.moveTo(cx, y + 34); g.lineTo(x + 94, cy); g.lineTo(cx, y + 94); g.lineTo(x + 34, cy); g.closePath(); g.fill();
  }
  g.strokeStyle = 'rgba(70,45,30,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* plaster ceiling with square recessed panels (coffers) */
function cofferTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ebe4d4'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#cfc6b2'; g.fillRect(14, 14, 100, 100);
  g.fillStyle = '#ddd5c2'; g.fillRect(22, 22, 84, 84);
  g.fillStyle = '#ebe4d4'; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill();
  g.strokeStyle = 'rgba(90,75,55,.35)'; g.lineWidth = 2; g.strokeRect(14, 14, 100, 100);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------- 3. Renderer, scene, camera ---------- */
const stage = $('museumScene');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
stage.prepend(renderer.domElement);
const dom = renderer.domElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfc7b8);
scene.fog = new THREE.Fog(0xcfc7b8, 70, 180);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 300);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, ...o });
const gold = mat(GOLD, { metalness: .8, roughness: .3 });
const marble = mat(0xe9e4d8, { roughness: .45 });
const invisible = () => new THREE.MeshBasicMaterial({ visible: false });

/* gold ring that shows where a floor tap will take you */
const marker = new THREE.Mesh(new THREE.RingGeometry(.26, .34, 40),
  new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .95, depthWrite: false }));
marker.rotation.x = -Math.PI / 2; marker.visible = false; marker.renderOrder = 5; scene.add(marker);

/* ---------- 4. Image loader (works with .jpg/.png/.webp, shrinks huge photos) ---------- */
function loadImg(url) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = url;
  });
}

/* Returns { texture, aspect } or null when no photo is found */
async function loadImageTexture(url, maxSize = 1280) {
  for (const candidate of imageCandidates(url)) {
    try {
      const im = await loadImg(candidate);
      const k = Math.min(1, maxSize / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.width * k));
      c.height = Math.max(1, Math.round(im.height * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      return { texture: t, aspect: im.width / im.height };
    } catch { /* try the next file name */ }
  }
  return null;
}

/* ---------- 5. 3D model (.glb) loader: two at a time so the page stays smooth ---------- */
const gltfLoader = new GLTFLoader();
const queue = []; let active = 0;
function enqueue(job) { queue.push(job); pump(); }
function pump() {
  while (active < 2 && queue.length) {
    active++;
    queue.shift()(() => { active--; pump(); });
  }
}
const statusEl = $('loadStatus');
let total = 0, attempted = 0, failed = 0;
function reportProgress() {
  if (attempted < total) statusEl.textContent = `LOADING SCULPTURES ${attempted} / ${total}`;
  else if (failed) {
    statusEl.textContent = `${failed} EMPTY SLOT${failed > 1 ? 'S' : ''} · ADD THE MISSING PHOTOS OR .GLB FILES`;
    setTimeout(() => { statusEl.textContent = ''; }, 9000);
  } else statusEl.textContent = '';
}

/* Dim mode: only the nearest spotlights are on (the number stays fixed, which keeps the
   museum fast even when hundreds of artworks have been added). */
const MAX_SPOTS = 12;
function refreshSpots(list, from) {
  if (list.length <= MAX_SPOTS) { list.forEach((s) => { s.light.visible = true; }); return; }
  list.map((s) => [s, s.pos.distanceToSquared(from)])
    .sort((a, b) => a[1] - b[1])
    .forEach(([s], i) => { s.light.visible = i < MAX_SPOTS; });
}

/* =====================================================================
   6. SCULPTURE HALL — one star statue at the far end, the rest in two rows.
      The hall gets longer by itself when more sculptures are added.
   ===================================================================== */
function buildSculptureHall(sculptures) {
  const n = sculptures.length;
  const nl = Math.ceil(Math.max(0, n - 1) / 2), nr = Math.floor(Math.max(0, n - 1) / 2);
  const rows = Math.max(nl, nr);
  const L = Math.max(64, 8 * rows + 8);                   // hall length: grows with the sculptures
  const W = 18, WH = 6.5, R = W / 2, SQ = 0.72, APEX = WH + R * SQ;
  const zAt = (k) => -L / 2 + 8 + 8 * k;                  // position of the k-th statue in a row

  const g = new THREE.Group(); scene.add(g);
  const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  const plaster = mat(0xe8e1d2, { roughness: .95 });
  const trim = mat(0xf3eee2, { roughness: .7 });
  const stone = mat(0xb9b2a2, { roughness: .6 });
  const pedMat = mat(0xf2eee4, { roughness: .5 });
  const recess = mat(0xcfc6b3, { roughness: .95 });

  /* full-light mode lights (a few ceiling lamps along the hall) */
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x6b5a45, 0.9); g.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d0, 0.7); sun.position.set(4, 14, 8); g.add(sun);
  const lampGap = Math.max(12, (L - 16) / 7);
  const lampCount = Math.floor((L - 16) / lampGap) + 1;
  const points = Array.from({ length: lampCount }, (_, i) => {
    const pl = new THREE.PointLight(0xffe9c4, 560, 0, 2);
    pl.position.set(0, WH + 4, -L / 2 + 8 + i * lampGap); g.add(pl); return pl;
  });
  const spotItems = [];

  /* floor */
  const ft = mosaicTexture(); ft.repeat.set(6, L / 3.2);
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(W, L),
    new THREE.MeshStandardMaterial({ map: ft, roughness: .3, metalness: .05 })), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;

  /* positions of the arched ribs / pilasters (between the statues) and the skylights */
  const ribs = []; for (let z = -L / 2 + 12; z <= L / 2 - 12 + 1e-6; z += 8) ribs.push(z);
  const skies = []; for (let z = -L / 2 + 16; z <= L / 2 - 16 + 1e-6; z += 16) skies.push(z);

  /* side walls, cornice, baseboard, pilasters */
  [-1, 1].forEach((s) => {
    add(new THREE.Mesh(new THREE.PlaneGeometry(L, WH), plaster), s * R, WH / 2, 0).rotation.y = -s * Math.PI / 2;
    add(new THREE.Mesh(new THREE.BoxGeometry(.5, .35, L), trim), s * (R - .25), WH - .17, 0);
    add(new THREE.Mesh(new THREE.BoxGeometry(.15, .45, L), stone), s * (R - .075), .22, 0);
    ribs.forEach((z) => {
      add(new THREE.Mesh(new THREE.BoxGeometry(.9, WH, .9), trim), s * (R - .45), WH / 2, z);
      add(new THREE.Mesh(new THREE.BoxGeometry(1.2, .3, 1.2), trim), s * (R - .6), WH - .15, z);
      add(new THREE.Mesh(new THREE.BoxGeometry(1.2, .35, 1.2), trim), s * (R - .6), .17, z);
    });
  });

  /* end walls with arch frames (the far end is the niche of the star statue) */
  [-1, 1].forEach((s) => {
    const z = s * L / 2, rot = s < 0 ? 0 : Math.PI, zi = z - s * .12;
    add(new THREE.Mesh(new THREE.PlaneGeometry(W, WH), plaster), 0, WH / 2, z).rotation.y = rot;
    const lun = add(new THREE.Mesh(new THREE.CircleGeometry(R, 48, 0, Math.PI), plaster), 0, WH, z);
    lun.rotation.y = rot; lun.scale.y = SQ;
    add(new THREE.Mesh(new THREE.TorusGeometry(3, .22, 12, 40, Math.PI), trim), 0, 4.4, zi);
    [-3, 3].forEach((x) => add(new THREE.Mesh(new THREE.BoxGeometry(.45, 4.4, .45), trim), x, 2.2, zi));
    add(new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), recess), 0, 2.2, z - s * .05).rotation.y = rot;
    add(new THREE.Mesh(new THREE.CircleGeometry(3, 40, 0, Math.PI), recess), 0, 4.4, z - s * .05).rotation.y = rot;
  });

  /* coffered barrel vault, arched ribs, skylights */
  const vt = cofferTexture(); vt.repeat.set(13, L / 1.9);
  const vault = add(new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, L, 80, 1, true, Math.PI / 2, Math.PI),
    new THREE.MeshStandardMaterial({ map: vt, roughness: .95, side: THREE.BackSide })), 0, WH, 0);
  vault.rotation.x = Math.PI / 2; vault.scale.set(1, 1, SQ);
  ribs.forEach((z) => {
    const rib = add(new THREE.Mesh(new THREE.TorusGeometry(R - .2, .38, 12, 64, Math.PI), trim), 0, WH, z);
    rib.scale.y = SQ;
  });
  const skyMat = new THREE.MeshBasicMaterial({ color: 0xfff1d0 });
  skies.forEach((z) => add(new THREE.Mesh(new THREE.BoxGeometry(3.2, .4, 6), skyMat), 0, APEX - .2, z));

  function pedestal(x, z, h, w) {
    add(new THREE.Mesh(new THREE.BoxGeometry(w + .3, .18, w + .3), pedMat), x, .09, z);
    add(new THREE.Mesh(new THREE.BoxGeometry(w, h - .3, w), pedMat), x, h / 2, z);
    add(new THREE.Mesh(new THREE.BoxGeometry(w + .2, .12, w + .2), pedMat), x, h - .06, z);
  }

  /* where each sculpture stands: slot 0 = far end, then the left row, then the right row */
  const SLOTS = [];
  if (n > 0) SLOTS.push({ x: 0, z: -L / 2 + 3, n: [0, 0, 1], big: true });
  for (let k = 0; k < nl; k++) SLOTS.push({ x: -5.6, z: zAt(k), n: [1, 0, 0] });
  for (let k = 0; k < nr; k++) SLOTS.push({ x: 5.6, z: zAt(k), n: [-1, 0, 0] });

  const sItems = [], sPick = [], sculptureItems = [], placeholders = [], obstacles = [];

  sculptures.forEach((a, i) => {
    const slot = SLOTS[i];
    const height = a.height ?? (slot.big ? 3.4 : 2.6);
    const pedH = a.pedestal ?? (slot.big ? 1.4 : 1.1);
    const pw = slot.big ? 2.3 : 1.6;
    const nrm = new THREE.Vector3(...slot.n);
    const baseRot = Math.atan2(nrm.x, nrm.z) + (a.rotY || 0);

    pedestal(slot.x, slot.z, pedH, pw);
    obstacles.push({ x: slot.x, z: slot.z, r: slot.big ? 1.9 : 1.5 });

    /* everything that belongs to this sculpture turns together */
    const wrapper = new THREE.Group();
    wrapper.position.set(slot.x, pedH, slot.z); wrapper.rotation.y = baseRot; g.add(wrapper);

    /* simple gold marker shown until the real sculpture has loaded */
    const ph = new THREE.Group();
    ph.add(new THREE.Mesh(new THREE.OctahedronGeometry(.3), mat(GOLD, { metalness: .8, roughness: .3, emissive: GOLD, emissiveIntensity: .35 })));
    ph.position.y = .9; wrapper.add(ph); placeholders.push(ph);

    /* invisible tap/drag areas: the sculpture itself and its pedestal */
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, height, 16), invisible());
    hit.position.set(slot.x, pedH + height / 2, slot.z); g.add(hit);
    const pedHit = new THREE.Mesh(new THREE.CylinderGeometry(pw * .65, pw * .65, pedH, 12), invisible());
    pedHit.position.set(slot.x, pedH / 2, slot.z); g.add(pedHit);

    /* spotlight for dim mode */
    const sl = new THREE.SpotLight(0xffe6c0, height > 3 ? 650 : 480, 0, .36, .55, 2);
    sl.position.set(slot.x + nrm.x * 2.8, WH + 5, slot.z + nrm.z * 2.8);
    sl.target.position.set(slot.x, pedH + height * .5, slot.z);
    sl.visible = false; g.add(sl, sl.target);
    spotItems.push({ light: sl, pos: sl.position.clone() });

    const item = {
      index: i, type: 'sculpture', state: 'loading',
      title: a.title, meta: metaOf(a).toUpperCase(), desc: a.desc || '', more: a.more || '',
      credit: a.credit || '', hall: 'SCULPTURE HALL',
      hint: [a.image, a.model].filter(Boolean).join(' or '),
      normal: nrm, object: wrapper, baseRot, hit,
      aim: new THREE.Vector3(slot.x, pedH + height / 2, slot.z),
      size: { w: 2.6, h: height + 1 }, minDist: 1.8 + height * .5,
    };
    hit.userData.index = i; pedHit.userData.index = i;
    sItems.push(item); sPick.push(hit, pedHit); sculptureItems.push(item);

    /* Load the 3D model; if there is none, show the photo standing on the pedestal */
    total++;
    enqueue((done) => {
      const finish = (state) => {
        item.state = state; attempted++; if (state === 'missing') failed++;
        reportProgress();
        if (current === item.index && hallKey === 'sculpture') updateUI();
        done();
      };

      const showPhoto = async () => {
        const r = a.image ? await loadImageTexture(a.image) : null;
        if (!r) { finish('missing'); return; }
        let h = Math.min(height, 2.4), w = h * r.aspect;
        if (w > 2.2) { w = 2.2; h = w / r.aspect; }
        const pm = new THREE.MeshStandardMaterial({ map: r.texture, roughness: .6, emissive: 0xffffff, emissiveMap: r.texture, emissiveIntensity: .12 });
        const stand = new THREE.Group();
        const frame = new THREE.Mesh(new THREE.BoxGeometry(w + .18, h + .18, .08), gold);
        const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); front.position.z = .045;
        const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); back.position.z = -.045; back.rotation.y = Math.PI;
        stand.add(frame, front, back); stand.position.y = h / 2 + .05;
        wrapper.add(stand);
        wrapper.remove(ph); ph.visible = false;
        hit.geometry.dispose();
        hit.geometry = new THREE.CylinderGeometry(Math.max(.5, w * .6), Math.max(.5, w * .6), h, 16);
        hit.position.y = pedH + h / 2;
        item.aim.y = pedH + h / 2;
        item.size = { w: Math.max(2.4, w + 1), h: h + 1 };
        finish('photo');
      };

      if (!a.model) { showPhoto().catch(() => finish('missing')); return; }
      gltfLoader.load(a.model, (gltf) => {
        try {
          const model = gltf.scene;
          model.rotation.x = a.tilt || 0;
          let box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const sc = height / size.y;
          model.scale.setScalar(sc);
          box = new THREE.Box3().setFromObject(model);
          const c = box.getCenter(new THREE.Vector3());
          model.position.set(-c.x, -box.min.y, -c.z);        // centred, feet on the pedestal
          wrapper.add(model);
          wrapper.remove(ph); ph.visible = false;
          const wd = Math.max(size.x, size.z) * sc;
          hit.geometry.dispose();
          hit.geometry = new THREE.CylinderGeometry(Math.max(.5, wd * .55), Math.max(.5, wd * .55), height, 16);
          item.size = { w: Math.max(2.4, wd + 1), h: height + 1 };
          finish('ready');
        } catch { showPhoto().catch(() => finish('missing')); }
      }, undefined, () => { showPhoto().catch(() => finish('missing')); });
    });
  });
  reportProgress();

  /* floating dust in the light */
  const N = Math.min(900, Math.round(L * 4.7)), dpos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { dpos[i * 3] = (Math.random() - .5) * W; dpos[i * 3 + 1] = Math.random() * (WH + 5); dpos[i * 3 + 2] = (Math.random() - .5) * L; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  g.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xfff0c8, size: .05, transparent: true, opacity: .45, depthWrite: false })));

  /* 'full' = bright hall | 'dim' = darker hall with a spotlight on the sculptures */
  function setLight(m) {
    const dim = m === 'dim';
    hemi.intensity = dim ? 0.32 : 0.9;
    sun.visible = !dim;
    points.forEach((p) => { p.visible = !dim; });
    if (dim) refreshSpots(spotItems, camera.position); else spotItems.forEach((s) => { s.light.visible = false; });
    skyMat.color.set(dim ? 0x4a4436 : 0xfff1d0);
  }

  /* "right" = next in this loop: down the left row, around the far-end statue, up the right row */
  const leftIdx = Array.from({ length: nl }, (_, k) => 1 + k).reverse();
  const rightIdx = Array.from({ length: nr }, (_, k) => 1 + nl + k);
  const order = n > 0 ? [...leftIdx, 0, ...rightIdx] : [];

  return {
    group: g, floor, items: sItems, pickables: sPick, sculptureItems, placeholders, obstacles, order, spotItems,
    bounds: { x: R - 1.2, z: L / 2 - 2 }, start: new THREE.Vector3(0, EYE, L / 2 - 10),
    dustGeo, dustN: N, dustMax: WH + 5, setLight,
  };
}

/* =====================================================================
   7. PAINTING HALL — four walls; each wall grows with its paintings.
   ===================================================================== */
function fitPainting(parts, aspect) {
  let w = 4.4, h = w / aspect;                 // fit the photo inside a 4.4 x 3.6 area
  if (h > 3.6) { h = 3.6; w = h * aspect; }
  parts.pic.scale.set(w / 4.1, h / 3.2, 1);
  parts.frame.scale.set((w + .4) / 4.5, (h + .4) / 3.6, 1);
  parts.plaque.position.y = -(h / 2 + .38);
  parts.wash.scale.set((w + 2.6) / 7, (h + 2.6) / 6, 1);
  return { w: w + .4, h: h + .4 + .45 };
}

function buildPaintingHall(paintings) {
  const S = 5.6, H = 8;                         // S = wall space taken by one painting
  const byWall = { 'painting-wall': [], impressionist: [], modern: [], classical: [] };
  paintings.forEach((p) => (byWall[p.category] || byWall['painting-wall']).push(p));
  const X = Math.max(30, S * Math.max(byWall['painting-wall'].length, byWall.modern.length) + 8);       // hall width
  const Z = Math.max(30, S * Math.max(byWall.impressionist.length, byWall.classical.length) + 8);       // hall depth

  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  const sItems = [], sPick = [], spotItems = [], obstacles = [];

  const hemi = new THREE.HemisphereLight(0xfff0d8, 0x201810, 0.8); g.add(hemi);

  const ft = checkerTexture(); ft.repeat.set(X / 2, Z / 2);
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(X, Z),
    new THREE.MeshStandardMaterial({ map: ft, roughness: .3, metalness: .15 })), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  add(new THREE.Mesh(new THREE.PlaneGeometry(X, Z), mat(0x120e0a)), 0, H, 0).rotation.x = Math.PI / 2;
  add(new THREE.Mesh(new THREE.RingGeometry(1.1, 1.3, 64), gold), 0, .01, 0).rotation.x = -Math.PI / 2;
  add(new THREE.Mesh(new THREE.RingGeometry(3.8, 3.9, 96), gold), 0, .01, 0).rotation.x = -Math.PI / 2;
  const domeMat = new THREE.MeshBasicMaterial({ color: 0xffe6b0 });
  add(new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), domeMat), 0, H - .02, 0).rotation.x = Math.PI / 2;
  add(new THREE.Mesh(new THREE.RingGeometry(3.2, 3.5, 64), new THREE.MeshBasicMaterial({ color: GOLD })), 0, H - .03, 0).rotation.x = Math.PI / 2;

  /* ceiling lamps in a grid (full-light mode) */
  const nx = Math.max(1, Math.round(X / 15)), nz = Math.max(1, Math.round(Z / 15));
  const lamps = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const pl = new THREE.PointLight(0xffe2b0, 170, 0, 2);
    pl.position.set(-X / 2 + (i + .5) * X / nx, H - 1, -Z / 2 + (j + .5) * Z / nz); g.add(pl); lamps.push(pl);
  }

  /* the four walls: n points into the room, c is the wall centre */
  const WALLS = {
    'painting-wall': { n: [0, 0, 1],  len: X, half: Z / 2, tint: 0x3b1d22 },
    impressionist:   { n: [-1, 0, 0], len: Z, half: X / 2, tint: 0x1f3a3a },
    modern:          { n: [0, 0, -1], len: X, half: Z / 2, tint: 0x23233a },
    classical:       { n: [1, 0, 0],  len: Z, half: X / 2, tint: 0x3a2a1d },
  };
  Object.entries(WALLS).forEach(([key, w]) => {
    w.n = new THREE.Vector3(...w.n);
    w.t = new THREE.Vector3(w.n.z, 0, -w.n.x);              // left-to-right along the wall
    w.c = w.n.clone().multiplyScalar(-w.half);
    w.rotY = Math.atan2(w.n.x, w.n.z);
    w.label = PAINT_WALLS[key];

    add(new THREE.Mesh(new THREE.PlaneGeometry(w.len, H), mat(w.tint, { roughness: .9 })), w.c.x, H / 2, w.c.z).rotation.y = w.rotY;
    [[.12, .25], [H - .6, .12]].forEach(([y, h]) => {
      add(new THREE.Mesh(new THREE.BoxGeometry(w.len, h, .1), gold), w.c.x + w.n.x * .05, y, w.c.z + w.n.z * .05).rotation.y = w.rotY;
    });
  });

  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
    const x = sx * (X / 2 - .8), z = sz * (Z / 2 - .8);
    add(new THREE.Mesh(new THREE.CylinderGeometry(.5, .55, H, 24), marble), x, H / 2, z);
    add(new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, .3, 24), gold), x, .15, z);
    add(new THREE.Mesh(new THREE.CylinderGeometry(.7, .6, .3, 24), gold), x, H - .15, z);
    obstacles.push({ x, z, r: 1.3 });
  }));

  /* the paintings, wall by wall, left to right */
  const glowTex = glowTexture();
  const styleOf = { 'painting-wall': 'renaissance', impressionist: 'impressionist', modern: 'modern', classical: 'renaissance' };
  let seed = 0;
  ['painting-wall', 'impressionist', 'modern', 'classical'].forEach((key) => {
    const w = WALLS[key], list = byWall[key];
    list.forEach((a, i) => {
      const off = (i - (list.length - 1) / 2) * S;
      const pg = new THREE.Group();
      pg.position.set(w.c.x + w.t.x * off + w.n.x * .08, 3.5, w.c.z + w.t.z * off + w.n.z * .08);
      pg.rotation.y = w.rotY;

      /* a generated painting shows first; your real photo replaces it as soon as it loads */
      const tex = paintTexture(styleOf[key], seed++);
      const picMat = new THREE.MeshStandardMaterial({ map: tex, roughness: .7, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .12 });
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 3.2), picMat); pic.position.z = .08;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.6, .14), gold);
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.2, .28, .04), gold); plaque.position.set(0, -2.1, .02);
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), new THREE.MeshBasicMaterial({
        map: glowTex, color: 0xffd9a0, transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false }));
      wash.position.z = -.02;
      pg.add(wash, frame, pic, plaque); g.add(pg);
      const parts = { pic, frame, plaque, wash };
      const fit = fitPainting(parts, 4.1 / 3.2);

      /* spotlight for dim mode: a picture light from above */
      const sl = new THREE.SpotLight(0xffe6c0, 150, 0, .4, .6, 2);
      sl.position.set(pg.position.x + w.n.x * 4.5, H - .6, pg.position.z + w.n.z * 4.5);
      sl.target.position.set(pg.position.x, 3.5, pg.position.z);
      sl.visible = false; g.add(sl, sl.target);
      spotItems.push({ light: sl, pos: sl.position.clone() });

      const item = {
        index: sItems.length, type: 'painting', title: a.title, meta: metaOf(a).toUpperCase(),
        desc: a.desc || '', more: a.more || '', credit: '', hall: w.label, normal: w.n, mat: picMat,
        aim: new THREE.Vector3(pg.position.x, pg.position.y - .6, pg.position.z),
        size: { w: fit.w + .6, h: fit.h + .4 }, minDist: 3.4,
      };
      pic.userData.index = item.index; sItems.push(item); sPick.push(pic);

      if (a.image) {
        loadImageTexture(a.image).then((r) => {
          if (!r) return;                                   // no photo yet: keep the generated painting
          picMat.map = r.texture; picMat.emissiveMap = r.texture; picMat.needsUpdate = true;
          const f = fitPainting(parts, r.aspect);
          item.size = { w: f.w + .6, h: f.h + .4 };
        });
      }
    });
  });

  /* 'full' = bright hall | 'dim' = darker hall with a spotlight on the paintings */
  function setLight(m) {
    const dim = m === 'dim';
    hemi.intensity = dim ? 0.2 : 0.8;
    lamps.forEach((p) => { p.visible = !dim; });
    if (dim) refreshSpots(spotItems, camera.position); else spotItems.forEach((s) => { s.light.visible = false; });
    domeMat.color.set(dim ? 0x6b5a3a : 0xffe6b0);
  }

  return {
    group: g, floor, items: sItems, pickables: sPick, obstacles, spotItems, setLight,
    order: sItems.map((_, i) => i),
    bounds: { x: X / 2 - 2.2, z: Z / 2 - 2.2 }, start: new THREE.Vector3(0, EYE, 0),
  };
}

/* =====================================================================
   Build both halls from the artwork lists (built-in + approved uploads)
   ===================================================================== */
const data = await loadArtworks();

const halls = {
  sculpture: { title: 'SCULPTURE HALL',
               hint: 'SWIPE OR DRAG TO LOOK AROUND · DRAG A STATUE TO ROTATE · TAP TO VIEW · TAP THE FLOOR TO WALK',
               bg: 0xcfc7b8, bgDim: 0x26211b, envFull: .35, envDim: .1, near: 70, far: 180,
               ...buildSculptureHall(data.sculptures) },
  paintings: { title: 'PAINTING HALL',
               hint: 'SWIPE OR DRAG TO LOOK AROUND · TAP A PAINTING TO VIEW · TAP THE FLOOR TO WALK',
               bg: 0x070605, bgDim: 0x040302, envFull: .3, envDim: .1, near: 20, far: 80,
               ...buildPaintingHall(data.paintings) },
};
const lightMode = { sculpture: 'full', paintings: 'full' };
const standPos = new THREE.Vector3();       // where you last walked to

const euler = new THREE.Euler(0, 0, 0, 'YXZ');
const lookM = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
const quatLook = (eye, target) => new THREE.Quaternion().setFromRotationMatrix(lookM.lookAt(eye, target, UP));
const lookQuat = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));

/* =====================================================================
   8. LIGHTING MODE (sun = full light, moon = dim + spotlights) + MUSIC
   ===================================================================== */
function applyLight(key) {
  const h = halls[key], dim = lightMode[key] === 'dim';
  h.setLight(lightMode[key]);
  const bg = dim ? h.bgDim : h.bg;
  scene.background.set(bg); scene.fog.color.set(bg);
  scene.fog.near = h.near; scene.fog.far = h.far;
  scene.environmentIntensity = dim ? h.envDim : h.envFull;
  $('lightFull').classList.toggle('active', !dim);
  $('lightDim').classList.toggle('active', dim);
}
function setLightMode(m) { lightMode[hallKey] = m; applyLight(hallKey); }
$('lightFull').addEventListener('click', () => setLightMode('full'));
$('lightDim').addEventListener('click', () => setLightMode('dim'));

/* Music starts when the visitor presses ENTER (browsers only allow sound after a click) */
const muteBtn = $('muteBtn');
const bgm = new Audio();
let musicReady = false;
if (CONFIG.musicFile) {
  bgm.loop = true; bgm.volume = CONFIG.musicVolume ?? 0.45; bgm.preload = 'auto';
  bgm.addEventListener('canplay', () => { musicReady = true; startMusic(); }, { once: true });
  bgm.addEventListener('error', () => {
    muteBtn.classList.add('unavailable');
    muteBtn.title = `No music yet: add your file at ${CONFIG.musicFile}`;
  });
  bgm.src = CONFIG.musicFile;
} else {
  muteBtn.classList.add('unavailable');
}
function startMusic() { if (started && musicReady && bgm.paused) bgm.play().catch(() => {}); }
function toggleMute() {
  bgm.muted = !bgm.muted;
  muteBtn.classList.toggle('muted', bgm.muted);
  muteBtn.setAttribute('aria-pressed', String(bgm.muted));
  startMusic();
}
muteBtn.addEventListener('click', toggleMute);

/* =====================================================================
   9. MOVING AROUND: walk to a spot, look around, view an artwork
   ===================================================================== */

/* keep the camera out of pedestals and columns */
function pushOut(v) {
  halls[hallKey].obstacles.forEach((o) => {
    const dx = v.x - o.x, dz = v.z - o.z, d = Math.hypot(dx, dz);
    if (d < o.r) {
      if (d > 1e-4) { v.x = o.x + dx / d * o.r; v.z = o.z + dz / d * o.r; } else v.x = o.x + o.r;
    }
  });
  return v;
}
function clampWalk(v) {
  const b = halls[hallKey].bounds;
  v.x = clamp(v.x, -b.x, b.x); v.z = clamp(v.z, -b.z, b.z); v.y = EYE;
  return pushOut(pushOut(v));
}

function flyTo(pos, quat, dur) {
  tween = { fp: camera.position.clone(), fq: camera.quaternion.clone(), tp: pos, tq: quat, t: 0, dur };
}

/* tap the floor: walk there, keep looking the same way, then look around freely */
function walkTo(point) {
  const dest = clampWalk(new THREE.Vector3(point.x, EYE, point.z));
  if (mode === 'focus') {
    euler.setFromQuaternion(camera.quaternion, 'YXZ');
    yaw = euler.y; pitch = clamp(euler.x, -.7, .7);
  }
  mode = 'walk'; current = -1; standPos.copy(dest);
  marker.position.set(dest.x, .03, dest.z); marker.visible = true;
  flyTo(dest, lookQuat(), clamp(camera.position.distanceTo(dest) / 9, .6, 2.4));
  updateUI();
}

/* On wide screens the artwork slides to the left and the description sits beside it */
let sideLayout = false;
function updateLayout() {
  sideLayout = innerWidth > 800 && innerWidth / innerHeight > 1.05;
  document.body.classList.toggle('side-layout', sideLayout);
}
updateLayout();

function focusDistance(it) {
  const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dh = (it.size.h / 2 * 1.15) / vt;
  const dw = (it.size.w / 2 * 1.15) / (vt * camera.aspect);
  return Math.max(dh, dw, it.minDist);
}

function focusItem(i) {
  current = i; mode = 'focus'; expanded = false; marker.visible = false;
  const it = items[i];
  const dist = focusDistance(it);
  const right = new THREE.Vector3().crossVectors(it.normal.clone().negate(), UP);
  const shift = sideLayout ? .36 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect : 0;
  const pos = it.aim.clone().addScaledVector(it.normal, dist).addScaledVector(right, shift); pos.y = it.aim.y;
  const target = it.aim.clone().addScaledVector(right, shift);
  flyTo(pos, quatLook(pos, target), 1.1);
  updateUI();
}

/* close the description and go back to where you were standing */
function leaveFocus() {
  const it = items[current];
  if (!it) return;
  const d = it.aim.clone().sub(standPos); yaw = Math.atan2(-d.x, -d.z); pitch = 0;
  current = -1; mode = 'walk';
  flyTo(standPos.clone(), lookQuat(), 1.0);
  updateUI();
}

/* right (+1) / left (-1), as you see it from where you stand */
function step(dir) {
  if (current < 0) return;
  const order = halls[hallKey].order, len = order.length;
  focusItem(order[(order.indexOf(current) + dir + len) % len]);
}

function enterHall(key) {
  hallKey = key;
  const h = halls[key];
  Object.entries(halls).forEach(([k, v]) => { v.group.visible = (k === key); });
  items = h.items; pickables = h.pickables;
  applyLight(key);
  setHover(-1); marker.visible = false;
  current = -1; mode = 'walk'; tween = null; yaw = 0; pitch = 0; expanded = false;
  standPos.copy(h.start); camera.position.copy(h.start);
  camera.quaternion.setFromEuler(euler.set(0, 0, 0, 'YXZ'));
  $('tabSculpture').classList.toggle('active', key === 'sculpture');
  $('tabPaintings').classList.toggle('active', key === 'paintings');
  updateUI();
}

function switchHall(key) {
  if (key === hallKey) return;
  $('fade').classList.add('on');
  setTimeout(() => { enterHall(key); $('fade').classList.remove('on'); }, 380);
}

/* =====================================================================
   10. INTERFACE, INPUT AND MAIN LOOP
   ===================================================================== */
function descOf(it) {
  if (it.type === 'sculpture' && it.state === 'missing') return `No photo or 3D model yet. Add ${it.hint}.`;
  return expanded && it.more ? it.more : it.desc;
}

function updateUI() {
  const it = items[current];
  $('infoCard').hidden = !it;
  $('previousArt').hidden = $('nextArt').hidden = !it;          // the arrows only appear while viewing an artwork
  if (it) {
    const missing = it.type === 'sculpture' && it.state === 'missing';
    $('infoHall').textContent = `${it.hall} · ${String(it.index + 1).padStart(2, '0')} / ${items.length}`;
    $('infoTitle').textContent = it.title;
    $('infoMeta').textContent = it.meta;
    $('infoDesc').textContent = descOf(it);
    $('moreBtn').hidden = missing || !it.more;
    $('moreBtn').textContent = expanded ? 'SHOW LESS ▴' : 'READ MORE ▾';
    $('infoCredit').textContent = it.state === 'ready' && it.credit ? `3D model: ${it.credit}` : '';
  }
  $('hint').textContent = !it ? halls[hallKey].hint
    : it.type === 'sculpture' ? 'DRAG TO ROTATE · ← → TO BROWSE · TAP THE FLOOR TO WALK'
    : '← → TO BROWSE · TAP THE FLOOR TO WALK';
}

$('previousArt').addEventListener('click', () => step(-1));
$('nextArt').addEventListener('click', () => step(1));
$('infoClose').addEventListener('click', leaveFocus);
$('moreBtn').addEventListener('click', () => { expanded = !expanded; updateUI(); });
$('tabSculpture').addEventListener('click', () => switchHall('sculpture'));
$('tabPaintings').addEventListener('click', () => switchHall('paintings'));

addEventListener('keydown', (e) => {
  if (!started) return;
  if (e.code === 'ArrowLeft') step(-1);
  if (e.code === 'ArrowRight') step(1);
  if (e.code === 'KeyL') setLightMode(lightMode[hallKey] === 'dim' ? 'full' : 'dim');
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'Escape') leaveFocus();
});

/* ---------- tap / swipe / hover ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function pickAt(e) {
  const h = halls[hallKey];
  const r = dom.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects([...h.pickables, h.floor], false)[0];
  if (!hit) return { item: -1, point: null };
  if (hit.object === h.floor) return { item: -1, point: hit.point };
  return { item: hit.object.userData.index, point: null };
}

let hover = -1;
function setHover(i) {
  if (i === hover) return;
  if (hover > -1 && items[hover] && items[hover].mat) items[hover].mat.emissiveIntensity = .12;
  hover = i;
  if (i > -1 && items[i] && items[i].mat) items[i].mat.emissiveIntensity = .4;
}
function hoverAt(e) {
  const h = pickAt(e);
  setHover(h.item);
  if (h.point) {
    const p = clampWalk(h.point.clone());
    marker.position.set(p.x, .03, p.z); marker.visible = true;
  } else marker.visible = false;
  dom.style.cursor = h.item > -1 || h.point ? 'pointer' : 'grab';
}

let down = null, dragItem = null, rotating = null;
dom.addEventListener('pointerdown', (e) => {
  dom.setPointerCapture(e.pointerId);
  down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false };
  marker.visible = false;
  /* while standing, dragging ON a sculpture spins it; dragging anywhere else looks around */
  const h = mode === 'walk' ? pickAt(e) : { item: -1 };
  dragItem = h.item > -1 && items[h.item].type === 'sculpture' ? items[h.item] : null;
});
dom.addEventListener('pointermove', (e) => {
  if (!down) { if (e.pointerType === 'mouse') hoverAt(e); return; }
  const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
  down.lx = e.clientX; down.ly = e.clientY;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
  if (!down.moved || tween) return;
  if (dragItem) {
    dragItem.object.rotation.y += dx * .012; rotating = dragItem;
  } else if (mode === 'walk') {
    /* swipe LEFT = look LEFT, swipe RIGHT = look RIGHT (and up / down the same way) */
    yaw -= dx * .0045;
    pitch = clamp(pitch - dy * .0045, -.7, .7);
  } else if (items[current] && items[current].type === 'sculpture') {
    items[current].object.rotation.y += dx * .012; rotating = items[current];
  }
});
function endPointer(e, cancelled) {
  if (!down) return;
  const tap = !cancelled && !down.moved && performance.now() - down.t < 500;
  down = null; dragItem = null; rotating = null;
  if (!tap) return;
  const h = pickAt(e);
  if (h.item > -1) { if (h.item !== current) focusItem(h.item); }
  else if (h.point) walkTo(h.point);
}
dom.addEventListener('pointerup', (e) => endPointer(e, false));
dom.addEventListener('pointercancel', (e) => endPointer(e, true));
dom.addEventListener('pointerleave', () => { setHover(-1); if (!tween) marker.visible = false; });

let resizeTimer = null;
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  updateLayout();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (mode === 'focus' && current > -1 && !tween) focusItem(current); }, 200);
});

/* ---------- main loop ---------- */
const clock = new THREE.Clock();
let spotTimer = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .1), t = clock.elapsedTime;

  if (tween) {
    tween.t += dt / tween.dur;
    const k = Math.min(tween.t, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    camera.position.lerpVectors(tween.fp, tween.tp, e);
    camera.quaternion.slerpQuaternions(tween.fq, tween.tq, e);
    pushOut(camera.position);                       // slide around pedestals instead of through them
    if (k >= 1) { tween = null; marker.visible = false; }
  } else if (mode === 'walk') {
    camera.quaternion.setFromEuler(euler.set(pitch, yaw, 0, 'YXZ'));
  }

  marker.scale.setScalar(1 + Math.sin(t * 5) * .12);

  /* in dim mode, keep the spotlights near the visitor switched on */
  spotTimer += dt;
  if (spotTimer > .3) {
    spotTimer = 0;
    if (lightMode[hallKey] === 'dim') refreshSpots(halls[hallKey].spotItems, camera.position);
  }

  if (hallKey === 'sculpture') {
    const sh = halls.sculpture;
    /* the sculpture you are viewing turns slowly by itself (drag to turn it yourself) */
    sh.sculptureItems.forEach((s) => {
      if (mode === 'focus' && current === s.index && rotating !== s) s.object.rotation.y += dt * .5;
    });
    sh.placeholders.forEach((p, i) => {
      if (p.parent) { p.children[0].rotation.y = t; p.position.y = .9 + Math.sin(t * 1.5 + i) * .06; }
    });
    const d = sh.dustGeo.attributes.position;
    for (let i = 0; i < sh.dustN; i++) { let y = d.getY(i) + dt * .05; if (y > sh.dustMax) y = 0; d.setY(i, y); }
    d.needsUpdate = true;
  }

  renderer.render(scene, camera);
});

/* ---------- start screen: open the right hall, then wait for ENTER ---------- */
enterHall(location.hash === '#paintings' ? 'paintings' : 'sculpture');

$('startStatus').textContent = `${data.paintings.length} paintings · ${data.sculptures.length} sculptures`;
const startBtn = $('startBtn');
startBtn.disabled = false;
startBtn.addEventListener('click', () => {
  started = true;
  $('startScreen').hidden = true;
  startMusic();                                     // the click lets the music start
});

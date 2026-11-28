/* =====================================================================
   app.js — behaviour of the main EVERUS website (index.html)

   1. Small helpers          5. Galleries + photo viewer (lightbox)
   2. Dark / light mode      6. Upload-artwork form (artists)
   3. Greeting               7. Book-a-tour form
   4. Tabs (routing) + menu  8. Contact form + start-up
   ===================================================================== */
import { CONFIG } from './config.js';
import {
  BASE_PAINTINGS, BASE_SCULPTURES, loadArtworks, imageCandidates, metaOf,
  supabaseReady, authHeaders,
} from './data.js';

/* ---------- 1. Small helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const pad = (n) => String(n).padStart(2, '0');
const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* localStorage can be blocked (private mode), so wrap it safely */
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* ignore */ } },
};

/* ---------- 2. Dark / light mode (the sun/moon button) ---------- */
const root = document.documentElement;

function setTheme(theme) {
  root.dataset.theme = theme;
  store.set('everus-theme', theme);
  $('#themeToggle').setAttribute('aria-pressed', String(theme === 'light'));
}
setTheme(store.get('everus-theme') === 'light' ? 'light' : 'dark');
$('#themeToggle').addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

/* ---------- 3. Greeting (changes with the time of day) ---------- */
(function greet() {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'MORNING' : hour < 18 ? 'AFTERNOON' : 'EVENING';
  $('#greeting').textContent = `GOOD ${part}, AND WELCOME TO THE ART GALLERY`;
})();

/* ---------- 4. Tabs (each "directory" is a view shown by the #hash) ---------- */
const PAGE_TITLES = {
  home: 'Home',
  exhibitions: 'Exhibitions',
  'paintings-hall': 'Paintings Hall',
  'sculptures-hall': 'Sculptures Hall',
  contact: 'Contact',
  artists: 'Upload Artwork',
  booking: 'Book a Tour',
};

const nav = $('#primaryNav');
const menuToggle = $('#menuToggle');

function closeMenu() {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});

function showPage() {
  if (location.hash === '#main') return;            // the "Skip to content" link: stay on the current tab
  let page = location.hash.replace('#', '');
  if (!PAGE_TITLES[page]) page = 'home';

  $$('.view').forEach((view) => { view.hidden = view.id !== `view-${page}`; });

  // the two gallery pages belong to the Exhibitions tab
  const tab = page.endsWith('-hall') ? 'exhibitions' : page;
  $$('[data-nav]').forEach((link) => {
    const active = link.dataset.nav === tab;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });

  document.title = `${PAGE_TITLES[page]} | EVERUS Art Gallery`;
  closeMenu();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', showPage);
showPage();

/* ---------- 5. Galleries + photo viewer ---------- */
const lightbox = $('#lightbox');

/* Build one photo card. If the photo file does not exist yet, a reserved
   place shows which file name to use. */
function makeCard(art, number) {
  const figure = document.createElement('figure');
  figure.className = 'art-card';

  const frame = document.createElement('button');
  frame.type = 'button';
  frame.className = 'art-frame';
  frame.setAttribute('aria-label', `View ${art.title}`);

  const showReserved = () => {
    frame.classList.add('is-empty');
    frame.innerHTML = `<span class="ph-num">${pad(number)}</span>
      <span class="ph-text">Photo reserved<small>${esc(art.image)}</small></span>`;
  };

  const tries = imageCandidates(art.image);
  const img = new Image();
  img.alt = art.title;
  img.loading = 'lazy';
  img.decoding = 'async';
  let attempt = 0;
  img.onerror = () => {
    attempt += 1;
    if (attempt < tries.length) img.src = tries[attempt];   // try .jpeg / .png / .webp
    else showReserved();
  };
  if (tries.length) { img.src = tries[0]; frame.append(img); } else showReserved();

  frame.addEventListener('click', () => {
    openLightbox(art, frame.classList.contains('is-empty') ? '' : (img.currentSrc || img.src));
  });

  const caption = document.createElement('figcaption');
  caption.innerHTML = `<strong>${esc(art.title)}</strong><span>${esc(metaOf(art))}</span>`;
  if (art.source === 'upload') caption.insertAdjacentHTML('beforeend', '<em class="new-badge">NEW</em>');

  figure.append(frame, caption);
  return figure;
}

function renderGrid(container, list) {
  container.replaceChildren(...list.map((art, i) => makeCard(art, i + 1)));
}

function renderAll(data) {
  renderGrid($('#paintingsGrid'), data.paintings);
  renderGrid($('#sculpturesGrid'), data.sculptures);
  $$('[data-count="paintings"]').forEach((el) => { el.textContent = data.paintings.length; });
  $$('[data-count="sculptures"]').forEach((el) => { el.textContent = data.sculptures.length; });
}

/* Photo viewer: short description first, "Read more" shows the long text */
let lightboxArt = null;
let lightboxExpanded = false;

function renderLightboxText() {
  const art = lightboxArt;
  $('#lightboxDesc').textContent = lightboxExpanded && art.more ? art.more : (art.desc || '');
  const more = $('#lightboxMore');
  more.hidden = !art.more;
  more.textContent = lightboxExpanded ? 'SHOW LESS ▴' : 'READ MORE ▾';
}
$('#lightboxMore').addEventListener('click', () => { lightboxExpanded = !lightboxExpanded; renderLightboxText(); });

function openLightbox(art, src) {
  const media = $('#lightboxMedia');
  if (src) {
    const big = new Image();
    big.src = src;
    big.alt = art.title;
    media.replaceChildren(big);
  } else {
    media.innerHTML = `<p class="ph-text">Photo reserved<small>${esc(art.image)}</small></p>`;
  }
  $('#lightboxTitle').textContent = art.title;
  $('#lightboxMeta').textContent = metaOf(art);
  lightboxArt = art;
  lightboxExpanded = false;
  renderLightboxText();
  $('#lightboxLink').href = art.type === 'sculpture' ? 'museum.html#sculptures' : 'museum.html#paintings';
  lightbox.hidden = false;
  $('#lightboxClose').focus();
}
function closeLightbox() { lightbox.hidden = true; }
$('#lightboxClose').addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

/* ---------- Form helpers ---------- */
function setStatus(el, message, kind = '') {
  el.textContent = message;
  el.className = `form-status ${kind}`.trim();
}

/* Check the required fields of a form; returns true when all are filled */
function validate(form, status) {
  let firstBad = null;
  $$('input, select, textarea', form).forEach((field) => {
    const bad = field.required && !field.disabled && !field.closest('[hidden]') &&
      (field.type === 'checkbox' ? !field.checked : !String(field.value).trim() ||
        (field.type === 'email' && !/^\S+@\S+\.\S+$/.test(field.value)));
    field.classList.toggle('invalid', Boolean(bad));
    if (bad && !firstBad) firstBad = field;
  });
  if (firstBad) {
    setStatus(status, 'Please fill in the highlighted fields.', 'error');
    firstBad.focus();
    return false;
  }
  return true;
}

/* Open the visitor's email app with the message already written (works anywhere) */
function openEmail(subject, lines) {
  const body = lines.join('\n');
  location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/* Send one row of data to the Supabase table */
async function insertRow(table, row) {
  const res = await fetch(`${CONFIG.supabaseUrl}/rest/v1/${table}`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
  });
  if (!res.ok) throw new Error(`the server said ${res.status}`);
}

/* Upload one file to the Supabase storage bucket and return its path */
async function uploadFile(file, folder) {
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const res = await fetch(`${CONFIG.supabaseUrl}/storage/v1/object/${CONFIG.bucket}/${path}`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' },
    body: file,
  });
  if (!res.ok) throw new Error(`the file upload failed (${res.status})`);
  return path;
}

/* ---------- 6. Upload-artwork form (for artists) ---------- */
const artForm = $('#artworkForm');
const artStatus = $('#artStatus');
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE = 10 * 1024 * 1024;   // 10 MB
const MAX_MODEL = 50 * 1024 * 1024;   // 50 MB

if (!supabaseReady()) $('#demoNotice').hidden = false;

/* Paintings choose a wall; sculptures may add a 3D model */
function toggleTypeFields() {
  const sculpture = $('#artType').value === 'sculpture';
  $('#categoryField').hidden = sculpture;
  $('#modelField').hidden = !sculpture;
}
$('#artType').addEventListener('change', toggleTypeFields);
toggleTypeFields();

/* Small preview of the chosen photo */
$('#artImage').addEventListener('change', (e) => {
  const file = e.target.files[0];
  const preview = $('#imagePreview');
  if (preview.src.startsWith('blob:')) URL.revokeObjectURL(preview.src);
  if (file && IMAGE_TYPES.includes(file.type)) { preview.src = URL.createObjectURL(file); preview.hidden = false; }
  else { preview.removeAttribute('src'); preview.hidden = true; }
});

artForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validate(artForm, artStatus)) return;

  const data = new FormData(artForm);
  if (data.get('website')) return;                       // spam bots fill the hidden field

  const image = $('#artImage').files[0];
  const model = $('#artModel').files[0];
  if (!IMAGE_TYPES.includes(image.type)) { setStatus(artStatus, 'Please choose a JPG, PNG or WebP photo.', 'error'); return; }
  if (image.size > MAX_IMAGE) { setStatus(artStatus, 'The photo is too big. Please keep it under 10 MB.', 'error'); return; }
  const sculpture = data.get('type') === 'sculpture';
  if (sculpture && model) {
    if (!/\.glb$/i.test(model.name)) { setStatus(artStatus, 'The 3D model must be a .glb file.', 'error'); return; }
    if (model.size > MAX_MODEL) { setStatus(artStatus, 'The 3D model is too big. Please keep it under 50 MB.', 'error'); return; }
  }

  if (!supabaseReady()) {
    setStatus(artStatus, 'Demo mode: uploads are not connected yet, so nothing was sent.', 'warn');
    return;
  }

  const button = $('#artSubmit');
  button.disabled = true;
  setStatus(artStatus, 'Uploading your artwork… please keep this page open.', 'busy');
  try {
    const imagePath = await uploadFile(image, 'images');
    const modelPath = sculpture && model ? await uploadFile(model, 'models') : null;
    await insertRow('artworks', {
      type: data.get('type'),
      category: sculpture ? null : data.get('category'),
      title: String(data.get('title')).trim(),
      artist: String(data.get('artist')).trim(),
      email: String(data.get('email')).trim(),
      year: String(data.get('year') || '').trim() || null,
      description: String(data.get('description') || '').trim() || null,
      image_path: imagePath,
      model_path: modelPath,
      status: 'pending',
    });
    artForm.reset();
    toggleTypeFields();
    $('#imagePreview').hidden = true;
    setStatus(artStatus, 'Thank you! Your artwork was received and is waiting for approval. Once approved it will appear in the gallery and the 3D museum.', 'ok');
  } catch (err) {
    setStatus(artStatus, `Sorry, the upload did not work (${err.message}). Please try again.`, 'error');
  } finally {
    button.disabled = false;
  }
});

/* ---------- 7. Book-a-tour form ---------- */
const bookingForm = $('#bookingForm');
const bookingStatus = $('#bookingStatus');

/* The earliest date you can pick is tomorrow */
(function setMinDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  $('#visitDate').min = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
})();

bookingForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validate(bookingForm, bookingStatus)) return;

  const f = new FormData(bookingForm);
  const booking = {
    name: String(f.get('name')).trim(),
    email: String(f.get('email')).trim(),
    phone: String(f.get('phone') || '').trim() || null,
    visit_date: f.get('date'),
    visit_time: f.get('time'),
    visitors: Number(f.get('visitors')) || 1,
    tour_type: f.get('tour'),
    notes: String(f.get('notes') || '').trim() || null,
    status: 'new',
  };

  if (!supabaseReady()) {
    // Demo mode: open an email to the museum with the booking already written
    openEmail(`Tour booking request: ${booking.visit_date} ${booking.visit_time}`, [
      `Name: ${booking.name}`, `Email: ${booking.email}`, `Phone: ${booking.phone || '-'}`,
      `Date: ${booking.visit_date}`, `Time: ${booking.visit_time}`, `Visitors: ${booking.visitors}`,
      `Tour: ${booking.tour_type}`, `Notes: ${booking.notes || '-'}`,
    ]);
    setStatus(bookingStatus, 'Your email app should open with your request. Press send to complete the booking.', 'ok');
    return;
  }

  setStatus(bookingStatus, 'Sending your request…', 'busy');
  try {
    await insertRow('bookings', booking);
    bookingForm.reset();
    setStatus(bookingStatus, 'Thank you! Your tour request was received. We will confirm it by email.', 'ok');
  } catch (err) {
    setStatus(bookingStatus, `Sorry, the request did not go through (${err.message}). Please try again.`, 'error');
  }
});

/* ---------- 8. Contact form + start-up ---------- */
const contactForm = $('#contactForm');
const contactStatus = $('#contactStatus');

contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validate(contactForm, contactStatus)) return;
  const f = new FormData(contactForm);
  openEmail(`Message from ${f.get('name')}`, [String(f.get('message')), '', `From: ${f.get('name')} (${f.get('email')})`]);
  setStatus(contactStatus, 'Your email app should open with your message. Press send to deliver it.', 'ok');
});

/* Show the built-in artworks straight away, then add approved uploads when they arrive */
renderAll({ paintings: BASE_PAINTINGS, sculptures: BASE_SCULPTURES });
loadArtworks().then((data) => { if (data.remote) renderAll(data); });

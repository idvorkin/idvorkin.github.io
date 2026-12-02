---
title: Smilebox
permalink: /smilebox
layout: post
# Other people's faces pass through this page: no Google Analytics here.
analytics: false
---

Way back in 2012 I had this idea to make a Smilebox. The tech wasn't good enough then. Hey, it's 2026 and now we can [build this at the speed of thought](/ai-optimism#ai-lets-you-create-at-the-speed-of-thought). In fact, [here is the transcript](https://github.com/idvorkin/idvorkin.github.io/pull/1179#issuecomment-7332404462).

Here's the original blog post: Nothing makes me happier than seeing someone smile. In fact, seeing others smile makes me smile. As a result, I’m creating a box that captures smiles, which I'm calling a smile box. If you look at the smile box, you’ll see the smiles that are already captured. If you smile at the box, it’ll capture your smile and add it to the box.

<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/materialize/0.100.2/css/materialize.css">

<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&display=swap">

<style>
/* Smilebox tokens: one ink for every Smilebox surface, one sun for actions. */
#smilebox-app {
  --sb-ink: #221d33;
  --sb-ink-2: #2f2946;
  --sb-line: rgba(246, 240, 228, 0.16);
  --sb-sun: #ffc83d;
  --sb-sun-deep: #e6a817;
  --sb-paper: #f6f0e4;
  --sb-mute: rgba(246, 240, 228, 0.68);
  --sb-alarm: #ef6a5b;
  --sb-round: 'Fredoka', ui-rounded, 'SF Pro Rounded', system-ui, sans-serif;
  max-width: 640px;
  margin: 0 auto;
}

#smilebox-app button {
  font-family: var(--sb-round);
  font-weight: 500;
  letter-spacing: 0.01em;
}

#smilebox-app button:focus-visible,
#smilebox-app input:focus-visible,
#smilebox-app select:focus-visible {
  outline: 3px solid var(--sb-sun);
  outline-offset: 2px;
}

/* The box: most of the screen, looping through the smiles inside it. */
#smile-box {
  position: relative;
  height: 82vh;
  height: 82svh;
  background: var(--sb-ink);
  border-radius: 22px;
  overflow: hidden;
}

#smile-box img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 0;
  transition: opacity 0.8s ease;
}

#smile-box img.active {
  opacity: 1;
}

#smile-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
  color: var(--sb-paper);
  font-family: var(--sb-round);
  font-size: 1.5rem;
}

.sb-pill {
  position: absolute;
  top: 12px;
  padding: 3px 12px;
  border-radius: 999px;
  background: rgba(20, 16, 32, 0.66);
  color: var(--sb-paper);
  font-family: var(--sb-round);
  font-size: 0.9rem;
  line-height: 1.5;
}

#smile-tag {
  left: 12px;
}

#smilebox-app[data-mode='shared'] #smile-tag {
  background: var(--sb-sun);
  color: var(--sb-ink);
}

#smile-count {
  right: 12px;
}

#smile-flash {
  position: absolute;
  inset: 0;
  background: #fff;
  opacity: 0;
  pointer-events: none;
}

#smile-box.flash #smile-flash {
  animation: smile-flash 0.6s ease-out;
}

@keyframes smile-flash {
  from { opacity: 0.85; }
  to { opacity: 0; }
}

#smile-countdown,
#smile-toast {
  position: absolute;
  left: 50%;
  z-index: 3;
  transform: translate(-50%, -50%);
  border-radius: 18px;
  background: rgba(20, 16, 32, 0.72);
  color: var(--sb-paper);
  font-family: var(--sb-round);
  text-align: center;
  pointer-events: none;
}

#smile-countdown {
  top: 38%;
  padding: 10px 24px;
  font-size: 2.4rem;
  font-weight: 600;
  white-space: nowrap;
}

#smile-toast {
  top: 18%;
  width: min(86%, 420px);
  padding: 10px 16px;
  font-size: 1.05rem;
  line-height: 1.35;
}

#smile-countdown:empty,
#smile-toast:empty {
  display: none;
}

#capture-btn {
  position: absolute;
  left: 12px;
  bottom: 14px;
  z-index: 2;
  padding: 12px 22px;
  border: none;
  border-radius: 999px;
  background: var(--sb-sun);
  color: var(--sb-ink);
  font-size: 1.2rem;
  font-weight: 600 !important;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
  cursor: pointer;
  white-space: nowrap;
}

#capture-btn:focus {
  background: var(--sb-sun);
}

/* The camera: a small picture-in-picture in the box's bottom-right corner,
   with its face box and badge on top. */
#camera-wrap {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 2;
  width: 30%;
  border: 2px solid var(--sb-sun);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
  line-height: 0;
  background: var(--sb-ink-2);
}

#inputVideo {
  display: block;
  width: 100%;
  height: auto;
  min-height: 60px;
}

#overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

#smile-banner {
  position: absolute;
  top: 4px;
  right: 4px;
  padding: 1px 6px;
  border-radius: 8px;
  background: rgba(20, 16, 32, 0.6);
  color: white;
  font-family: var(--sb-round);
  font-size: 0.75rem;
  line-height: 1.4;
  pointer-events: none;
}

#smile-banner:empty {
  display: none;
}

/* The about card: what someone sees first when they open a box's link. */
#smile-about {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding: 28px 26px;
  background: var(--sb-ink);
  color: var(--sb-paper);
}

#smile-about[hidden] {
  display: none;
}

#smile-about .sb-arc {
  width: 132px;
  height: 66px;
  margin-bottom: 6px;
}

#smile-about .sb-about-title {
  margin: 0;
  font-family: var(--sb-round);
  font-size: 2.3rem;
  font-weight: 600;
  line-height: 1.1;
  color: var(--sb-paper);
}

#smile-about p {
  margin: 0;
  max-width: 32ch;
  font-size: 1.1rem;
  line-height: 1.5;
  color: var(--sb-mute);
}

#smile-about .sb-consent {
  padding-left: 12px;
  border-left: 3px solid var(--sb-sun);
  color: var(--sb-paper);
}

#join-btn {
  align-self: stretch;
  margin-top: 10px;
  padding: 16px 20px;
  border: none;
  border-radius: 999px;
  background: var(--sb-sun);
  color: var(--sb-ink);
  font-size: 1.4rem;
  font-weight: 600 !important;
  cursor: pointer;
}

#about-skip {
  align-self: center;
  padding: 6px 12px;
  border: none;
  background: transparent;
  color: var(--sb-mute);
  font-size: 1rem;
  text-decoration: underline;
  cursor: pointer;
}

#smilebox-app[data-mode='about'] #camera-wrap,
#smilebox-app[data-mode='about'] #capture-btn,
#smilebox-app[data-mode='about'] #smile-controls,
#smilebox-app[data-mode='about'] #smile-note {
  display: none;
}

#smilebox-app[data-mode='shared'] .sb-local-only {
  display: none !important;
}

#smile-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: center;
  margin-top: 12px;
}

#smile-controls label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: inherit;
  font-size: 0.95rem;
}

#smile-controls input[type='range'] {
  width: 140px;
  margin: 0;
  border: none;
  accent-color: var(--sb-sun-deep);
}

#smile-controls button {
  padding: 7px 16px;
  border: 1.5px solid currentColor;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-size: 0.95rem;
  cursor: pointer;
}

#smile-controls button.sb-primary {
  border-color: var(--sb-sun);
  background: var(--sb-sun);
  color: var(--sb-ink);
  font-weight: 600 !important;
}

#smile-controls button:disabled {
  opacity: 0.45;
  cursor: default;
}

#auto-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  border: none !important;
  padding: 6px 4px !important;
}

#auto-btn .switch-track {
  position: relative;
  width: 40px;
  height: 22px;
  border-radius: 11px;
  background: #9a96a6;
  transition: background 0.2s;
}

#auto-btn .switch-track::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  transition: left 0.2s;
}

#auto-btn[aria-checked='true'] .switch-track {
  background: var(--sb-sun-deep);
}

#auto-btn[aria-checked='true'] .switch-track::after {
  left: 21px;
}

#smile-note {
  margin: 8px auto 0;
  max-width: 46ch;
  text-align: center;
  font-size: 0.92rem;
  opacity: 0.78;
}

/* The share card and the owner's admin view sit on the same ink as the box. */
.sb-panel {
  margin-top: 14px;
  padding: 18px;
  border-radius: 22px;
  background: var(--sb-ink);
  color: var(--sb-paper);
}

#smilebox-app .sb-panel[hidden] {
  display: none;
}

.sb-panel-title {
  margin: 0;
  font-family: var(--sb-round);
  font-size: 1.35rem;
  font-weight: 600;
  line-height: 1.2;
  color: var(--sb-paper);
}

.sb-panel p {
  margin: 0;
  color: var(--sb-mute);
  font-size: 0.95rem;
  line-height: 1.45;
}

.sb-panel button {
  padding: 8px 16px;
  border: 1.5px solid var(--sb-line);
  border-radius: 999px;
  background: transparent;
  color: var(--sb-paper);
  font-size: 0.95rem;
  cursor: pointer;
}

.sb-panel button.sb-primary {
  border-color: var(--sb-sun);
  background: var(--sb-sun);
  color: var(--sb-ink);
  font-weight: 600 !important;
}

.sb-panel button.sb-danger {
  border-color: var(--sb-alarm);
  color: var(--sb-alarm);
}

#smile-share {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
}

#share-qr {
  width: 132px;
  height: 132px;
  padding: 8px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 0 0 4px var(--sb-sun);
}

#share-qr svg {
  display: block;
  width: 100%;
  height: 100%;
}

#share-qr:empty {
  background: var(--sb-ink-2);
  box-shadow: none;
}

#share-text {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

#share-link {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.85rem !important;
  opacity: 0.8;
}

#share-text .sb-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sb-admin-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

#admin-count {
  font-family: var(--sb-round);
  font-size: 1.35rem;
  font-weight: 600;
  color: var(--sb-sun);
  font-variant-numeric: tabular-nums;
}

.sb-admin-settings {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  margin: 14px 0;
}

.sb-admin-settings label {
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--sb-paper);
  font-size: 0.95rem;
}

.sb-admin-settings input,
.sb-admin-settings select {
  height: auto !important;
  margin: 0 !important;
  padding: 5px 8px !important;
  border: 1.5px solid var(--sb-line) !important;
  border-radius: 10px !important;
  background: var(--sb-ink-2) !important;
  color: var(--sb-paper) !important;
  font-size: 0.95rem !important;
  box-shadow: none !important;
}

.sb-admin-settings input {
  width: 4.5em !important;
  text-align: center;
}

#admin-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 8px;
}

.sb-tile {
  position: relative;
  aspect-ratio: 1;
  border-radius: 12px;
  overflow: hidden;
  background: var(--sb-ink-2);
}

.sb-tile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sb-tile button.sb-x {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 30px;
  height: 30px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(20, 16, 32, 0.78);
  color: #fff;
  font-size: 1.15rem;
  line-height: 30px;
  text-align: center;
}

.sb-tile.sb-going {
  opacity: 0.3;
}

#admin-empty {
  padding: 18px 0;
  text-align: center;
}

.sb-admin-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--sb-line);
}

.sb-admin-actions .sb-danger {
  margin-left: auto;
}

#smile-admin .sb-hint {
  margin-top: 10px;
  font-size: 0.85rem;
}

@media (max-width: 420px) {
  #smile-share {
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    text-align: center;
  }
  #share-qr {
    width: 180px;
    height: 180px;
  }
  #share-text {
    align-items: center;
    width: 100%;
  }
  #share-text .sb-row {
    justify-content: center;
  }
  #smile-about .sb-about-title {
    font-size: 2rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  #smile-box img,
  #auto-btn .switch-track,
  #auto-btn .switch-track::after {
    transition: none;
  }
  #smile-box.flash #smile-flash {
    animation: none;
  }
}

/* iOS Safari hides the default marker, so draw a chevron that turns when open. */
#smile-debug-panel summary {
  display: list-item;
  list-style: none;
  cursor: pointer;
}

#smile-debug-panel summary::-webkit-details-marker {
  display: none;
}

#smile-debug-panel summary::before {
  content: '›';
  display: inline-block;
  width: 1em;
  font-size: 1.4em;
  line-height: 1;
  text-align: center;
  font-weight: bold;
  transition: transform 0.2s ease;
}

#smile-debug-panel[open] summary::before {
  transform: rotate(90deg);
}
</style>

<div id="smilebox-app" data-mode="local">
  <div id="smile-box" data-count="0">
    <img id="smile-img-a" alt="A smile in the box">
    <img id="smile-img-b" alt="A smile in the box">
    <div id="smile-empty">No smiles yet. Smile at the box!</div>
    <div id="smile-tag" class="sb-pill" hidden>Sample</div>
    <div id="smile-count" class="sb-pill" hidden></div>
    <div id="smile-flash"></div>
    <div id="smile-countdown" aria-live="polite"></div>
    <div id="smile-toast" role="status" aria-live="polite"></div>
    <div id="camera-wrap">
      <video id="inputVideo" autoplay muted playsinline></video>
      <canvas id="overlay"></canvas>
      <div id="smile-banner"></div>
    </div>
    <button id="capture-btn" type="button" hidden>📸 Capture smile</button>
    <!-- ABOUT CARD: what people see when they scan a box's QR code. Edit the words freely. -->
    <div id="smile-about" hidden>
      <svg class="sb-arc" viewBox="0 0 132 66" aria-hidden="true"><path d="M8 8 Q66 92 124 8" fill="none" stroke="#ffc83d" stroke-width="12" stroke-linecap="round"/></svg>
      <div class="sb-about-title" role="heading" aria-level="2">This is a smilebox.</div>
      <p>Igor dreamed it up in 2012: look at the box to see the smiles inside, and smile at it to add yours.</p>
      <p class="sb-consent">Your smile will be shared with everyone who has this box's link.</p>
      <button id="join-btn" type="button">Join the box</button>
      <button id="about-skip" type="button">Not now</button>
    </div>
    <!-- END ABOUT CARD -->
  </div>
  <div id="smile-controls">
    <label for="samples-range" class="sb-local-only"><span id="samples-label">Sample smiles: 4</span> <input id="samples-range" type="range" min="0" max="12" step="1" value="4"></label>
    <button id="auto-btn" type="button" role="switch" aria-checked="false"><span class="switch-track"></span> Auto capture</button>
    <button id="clear-btn" type="button" class="sb-local-only">Clear my smiles</button>
    <button id="make-box-btn" type="button" class="sb-local-only sb-primary" hidden>Make a shared box</button>
    <button id="my-box-btn" type="button" class="sb-local-only" hidden>Open my shared box</button>
    <button id="leave-btn" type="button" hidden>Leave this box</button>
  </div>
  <p id="smile-note">Your smiles stay on this device. Nothing is uploaded.</p>
  <section id="smile-share" class="sb-panel" hidden aria-label="Share this box">
    <div id="share-qr"></div>
    <div id="share-text">
      <div class="sb-panel-title">Scan to join this box</div>
      <p id="share-link"></p>
      <div class="sb-row">
        <button id="share-copy" type="button" class="sb-primary">Copy link</button>
      </div>
    </div>
  </section>
  <section id="smile-admin" class="sb-panel" hidden aria-label="Manage this box">
    <div class="sb-admin-head">
      <div class="sb-panel-title">Manage this box</div>
      <span id="admin-count">0 / 100</span>
    </div>
    <div class="sb-admin-settings">
      <label>Holds <input id="admin-max" class="browser-default" type="number" min="1" max="500" inputmode="numeric"> smiles</label>
      <label>When full, <select id="admin-full" class="browser-default"><option value="reject">refuse new smiles</option><option value="drop_oldest">let the oldest go</option></select></label>
    </div>
    <div id="admin-grid"></div>
    <p id="admin-empty">No smiles in this box yet.</p>
    <div class="sb-admin-actions">
      <button id="admin-rotate" type="button">New join link</button>
      <button id="admin-owner-link" type="button">Copy owner link</button>
      <button id="admin-delete-box" type="button" class="sb-danger">Delete this box</button>
    </div>
    <p class="sb-hint">The owner link opens this view on another device. Keep it to yourself. A new join link stops the old link and QR code from working, for everyone.</p>
  </section>
</div>

<label for="fps">Estimated Fps:</label> <input disabled value="-" id="fps" type="text" class="bold">

<details id="smile-debug-panel">
<summary>Debug</summary>
<pre id="smile-debug" style="font-size:13px;white-space:pre-wrap">starting…</pre>
</details>

<script>
const VISION_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3'
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

// Generated faces (not real people) so a first visit sees a box with smiles in it.
const SAMPLE_BASE = 'https://github.com/idvorkin/blob/raw/master/blog/smilebox'
const SAMPLE_COUNT = 12
const MAX_SMILES = 50
const LOOP_MS = 2000

// ---- Shared boxes (server: github.com/idvorkin-ai-tools/smilebox-box) ----
// A box link is /smilebox?box=<id>#k=<join key>; the owner link adds &owner=<owner key>;
// #creator=<key> unlocks "Make a shared box" on this device. Keys ride in the fragment so
// they never reach a server log or a referrer, and they move to localStorage right away.
const SMILEBOX_API = 'https://idvorkin--smilebox.us-east.modal.run'
const QR_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'
const POLL_MS = 8000
const BOX_ID_RE = /^[A-Za-z0-9_-]{16}$/

function loadJson(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v === null ? fallback : JSON.parse(v)
  } catch (e) {
    return fallback
  }
}
function saveJson(key, value) {
  try {
    if (value === undefined) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {}
}

const boxKeys = loadJson('smilebox.boxes', {}) // { [boxId]: { join, owner, joined } }
let creatorKey = loadJson('smilebox.creator', '')
// Keys a link brought for a box this device already holds keys for. Box ids aren't secret, so a
// link must not overwrite a working key: these replace the stored ones only once the server takes them.
let linkKeys = null

// Returns the box id this link opens, 'missing' for a box link without a usable key, or null.
function readBoxLink() {
  const params = new URLSearchParams(location.search)
  const hash = new URLSearchParams(location.hash.slice(1))
  if (hash.get('creator')) {
    creatorKey = hash.get('creator')
    saveJson('smilebox.creator', creatorKey)
  }
  const id = params.get('box')
  const offered = { join: hash.get('k') || '', owner: hash.get('owner') || '' }
  if (id && BOX_ID_RE.test(id) && (offered.join || offered.owner)) {
    const entry = boxKeys[id]
    if (!entry) {
      boxKeys[id] = offered
      saveJson('smilebox.boxes', boxKeys)
    } else if ((offered.join && offered.join !== entry.join) || (offered.owner && offered.owner !== entry.owner)) {
      linkKeys = { id, ...offered }
    }
  }
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  if (!id) return null
  const entry = BOX_ID_RE.test(id) && boxKeys[id]
  return entry && (entry.join || entry.owner) ? id : 'missing'
}
const linkedBox = readBoxLink()
// Pasting a box or creator link into a tab already on this page changes only the fragment: start over.
window.addEventListener('hashchange', () => {
  if (/(^|[#&])(k|owner|creator)=/.test(location.hash)) location.reload()
})
let share = null // the open shared box: { id, key, owner, join, role, settings, smiles }

// Hold a smile on screen for a second after it fades. This was 10 frames
// under face-api (about a second at its frame rate); MediaPipe runs much
// faster, so the hold is in milliseconds now.
class HappySmoother {
  constructor() {
    this.holdMs = 1000
    this.until = 0
    this.lastValue = 0
  }
  smooth(value, now) {
    if (value > 0.5) {
      this.until = now + this.holdMs
      this.lastValue = value
    }
    return now < this.until ? this.lastValue : 0
  }
}

// face-api's "happy" was a softmax probability: ~0 for a neutral face, ~1 for
// a clear smile. The average mouthSmile blendshape measured ~0.01 on a neutral
// face, ~0.54 on a closed-mouth smirk and ~0.86 on a grin, so stretch
// SMILE_LO..SMILE_HI onto 0..1 and the old thresholds (hold above 0.5, show
// above 0.4) keep their meaning.
const SMILE_LO = 0.1
const SMILE_HI = 0.6
function happyFromBlendshapes(categories) {
  const score = name => categories.find(c => c.categoryName === name)?.score ?? 0
  const smile = (score('mouthSmileLeft') + score('mouthSmileRight')) / 2
  const frown = (score('mouthFrownLeft') + score('mouthFrownRight')) / 2
  const happy = (smile - frown / 2 - SMILE_LO) / (SMILE_HI - SMILE_LO)
  debug.smile = smile
  debug.frown = frown
  return Math.min(1, Math.max(0, happy))
}

const happySmoother = new HappySmoother()
let forwardTimes = []
let withBoxes = true
let faceLandmarker = null
let delegate = null
let lastHappy = 0
let lastVideoTime = -1
let faceBox = null // last face box, in video pixels
let autoCapture = false
try {
  autoCapture = localStorage.getItem('smilebox.autoCapture') === 'on'
} catch (e) {}
const debug = { status: 'starting', camera: '-', model: '-', face: '-', smile: 0, frown: 0, happy: 0, shown: 0 }

// Igor 2026-12-01: "All I see is FPS ... give me some more debug info."
function showDebug() {
  const d = debug
  document.getElementById('smile-debug').textContent =
    `status: ${d.status}\ncamera: ${d.camera}\nmodel: ${d.model}\nface: ${d.face}\n` +
    `smile (raw 0-1): ${d.smile.toFixed(2)}   frown: ${d.frown.toFixed(2)}\n` +
    `happy (mapped): ${d.happy.toFixed(2)}   shown (held): ${d.shown.toFixed(2)}   label appears above 0.40\n` +
    (share
      ? `shared box ${share.id} as ${share.role || '…'}: ${share.smiles.length} smiles, cap ${share.settings ? share.settings.max : '?'}`
      : `smiles in the box: ${mine.length} yours, ${shownSamples().length} samples, storage: ${db ? 'IndexedDB' : 'memory only'}`)
}

// ---- The box: captured smiles live in IndexedDB on this device only. ----

let db = null
let mine = [] // { id, url }, newest first
const samples = Array.from({ length: SAMPLE_COUNT }, (_, i) => ({
  key: `sample-${i + 1}`,
  url: `${SAMPLE_BASE}/smile-${String(i + 1).padStart(2, '0')}.jpg`,
  sample: true,
  broken: false,
}))
const DEFAULT_SAMPLES = 4
let sampleCount = DEFAULT_SAMPLES
try {
  const saved = localStorage.getItem('smilebox.sampleCount')
  if (saved !== null) sampleCount = Math.min(SAMPLE_COUNT, Math.max(0, parseInt(saved, 10) || 0))
} catch (e) {}

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('smilebox', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('smiles', { keyPath: 'id', autoIncrement: true })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function dbRequest(mode, work) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('smiles', mode)
    let result
    work(tx.objectStore('smiles'), r => (result = r))
    tx.oncomplete = () => resolve(result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

// Rebuild the in-memory list from the rows, reusing object URLs we already made.
function setMine(rows) {
  const old = new Map(mine.map(m => [m.id, m.url]))
  mine = rows
    .sort((a, b) => b.id - a.id)
    .map(r => {
      const url = old.get(r.id) || URL.createObjectURL(r.blob)
      old.delete(r.id)
      return { key: `mine-${r.id}`, id: r.id, url, blob: r.blob, sample: false }
    })
  old.forEach(url => URL.revokeObjectURL(url))
}

async function loadMine() {
  if (!db) return
  const rows = await dbRequest('readonly', (store, done) => {
    store.getAll().onsuccess = e => done(e.target.result)
  })
  setMine(rows || [])
}

async function addSmile(blob) {
  if (!db) {
    // ponytail: no IndexedDB (private window, blocked storage), so the box
    // forgets on reload. Fine for a toy page.
    const id = (mine[0]?.id || 0) + 1
    setMine([{ id, blob }, ...mine.slice(0, MAX_SMILES - 1)])
    return
  }
  await dbRequest('readwrite', store => {
    store.add({ blob, t: Date.now() })
    // Oldest out first: keys only grow, so the lowest keys are the oldest.
    store.getAllKeys().onsuccess = e => {
      const keys = e.target.result
      keys.slice(0, Math.max(0, keys.length - MAX_SMILES)).forEach(k => store.delete(k))
    }
  })
  await loadMine()
}

async function clearMine() {
  if (db) await dbRequest('readwrite', store => store.clear())
  setMine([])
}

function shownSamples() {
  return samples.slice(0, sampleCount).filter(s => !s.broken)
}

function playlist() {
  if (share) return share.smiles.filter(s => !s.broken)
  return [...mine, ...shownSamples()]
}

const imgs = [document.getElementById('smile-img-a'), document.getElementById('smile-img-b')]
let activeImg = 0
let shownKey = null
let loopPos = 0
let loopTimer = null

function showItem(item) {
  const box = document.getElementById('smile-box')
  document.getElementById('smile-empty').hidden = !!item
  if (!item) {
    imgs.forEach(img => {
      img.onload = img.onerror = null
      img.classList.remove('active')
    })
    document.getElementById('smile-tag').hidden = true
    shownKey = null
    return
  }
  if (item.key === shownKey) return
  if (!item.url) {
    // A shared smile: fetch it (with the box key) first, then come back.
    smileUrl(item).then(renderBox, () => renderBox())
    return
  }
  const next = imgs[1 - activeImg]
  next.onload = () => {
    imgs[activeImg].classList.remove('active')
    next.classList.add('active')
    activeImg = 1 - activeImg
    shownKey = item.key
    box.dataset.shown = item.key
    document.getElementById('smile-tag').hidden = !(item.sample || share)
  }
  next.onerror = () => {
    // A sample (or a shared smile) that won't load drops out of the loop instead of showing a broken image.
    if (item.sample || share) item.broken = true
    renderBox()
  }
  next.src = item.url
}

function renderBox() {
  const list = playlist()
  const box = document.getElementById('smile-box')
  box.dataset.count = list.length
  box.dataset.mine = mine.length
  const count = document.getElementById('smile-count')
  count.hidden = list.length === 0
  count.textContent = `${loopPos % Math.max(list.length, 1) + 1} / ${list.length}`
  document.getElementById('samples-range').value = sampleCount
  document.getElementById('samples-label').textContent = `Sample smiles: ${sampleCount}`
  document.getElementById('clear-btn').disabled = mine.length === 0
  document.getElementById('smile-tag').textContent = share ? 'Shared box' : 'Sample'
  document.getElementById('smile-empty').textContent = share
    ? 'No smiles in this box yet. Smile to add the first one!'
    : 'No smiles yet. Smile at the box!'
  showItem(list.length ? list[loopPos % list.length] : null)
  // Fetch the next shared smile while this one shows, so the loop doesn't stall.
  const upNext = list.length > 1 && list[(loopPos + 1) % list.length]
  if (share && upNext && !upNext.url) smileUrl(upNext).catch(() => {})
}

function restartLoop() {
  clearInterval(loopTimer)
  loopTimer = setInterval(() => {
    loopPos++
    renderBox()
  }, LOOP_MS)
}

function grabSmile() {
  const video = document.getElementById('inputVideo')
  const vw = video.videoWidth
  const vh = video.videoHeight
  // A square around the face with room for hair and chin, or the whole frame.
  let sx = 0
  let sy = 0
  let sw = vw
  let sh = vh
  if (faceBox) {
    const side = Math.min(vw, vh, Math.max(faceBox.right - faceBox.left, faceBox.bottom - faceBox.top) * 1.6)
    const cx = (faceBox.left + faceBox.right) / 2
    const cy = (faceBox.top + faceBox.bottom) / 2
    sx = Math.min(Math.max(0, cx - side / 2), vw - side)
    sy = Math.min(Math.max(0, cy - side / 2), vh - side)
    sw = sh = side
  }
  const scale = Math.min(1, 480 / Math.max(sw, sh))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(sw * scale)
  canvas.height = Math.round(sh * scale)
  canvas.getContext('2d').drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
}

async function captureSmile() {
  const blob = await grabSmile()
  if (!blob) return
  if (share) {
    if (!(await uploadSmile(blob))) return
  } else {
    await addSmile(blob)
  }
  loopPos = 0 // the newest smile is first in the loop
  const box = document.getElementById('smile-box')
  box.classList.remove('flash')
  void box.offsetWidth // restart the flash animation
  box.classList.add('flash')
  renderBox()
  restartLoop()
}

function setCaptureVisible(visible) {
  const btn = document.getElementById('capture-btn')
  if (btn.hidden === visible) btn.hidden = !visible
}

// Auto capture: hold a smile through "3, 2, 1" and it goes in the box.
const COUNTDOWN_MS = 3000
const COOLDOWN_MS = 5000
let countdownStart = null
let cooldownUntil = 0
let capturedUntil = 0

function setCountdown(text) {
  const el = document.getElementById('smile-countdown')
  if (el.textContent !== text) el.textContent = text
}

function updateAutoCapture(smiling, now) {
  if (now < capturedUntil) return // still showing "Captured!"
  if (!autoCapture || !smiling || now < cooldownUntil) {
    countdownStart = null // the smile dropped: reset quietly
    setCountdown('')
    return
  }
  if (countdownStart === null) countdownStart = now
  const left = COUNTDOWN_MS - (now - countdownStart)
  if (left > 0) {
    const n = Math.ceil(left / 1000)
    setCountdown(n === 3 ? 'Keep smiling… 3' : String(n))
    return
  }
  countdownStart = null
  cooldownUntil = now + COOLDOWN_MS
  capturedUntil = now + 1200
  setCountdown('Captured! 😊')
  captureSmile().catch(e => console.warn('Smilebox: auto capture failed', e))
}

function renderAutoSwitch() {
  document.getElementById('auto-btn').setAttribute('aria-checked', String(autoCapture))
}

document.getElementById('auto-btn').addEventListener('click', () => {
  autoCapture = !autoCapture
  try {
    localStorage.setItem('smilebox.autoCapture', autoCapture ? 'on' : 'off')
  } catch (e) {}
  renderAutoSwitch()
})
renderAutoSwitch()

document.getElementById('capture-btn').addEventListener('click', () => {
  captureSmile().catch(e => console.warn('Smilebox: capture failed', e))
})

document.getElementById('samples-range').addEventListener('input', e => {
  sampleCount = parseInt(e.target.value, 10)
  try {
    localStorage.setItem('smilebox.sampleCount', String(sampleCount))
  } catch (e) {}
  renderBox()
})

document.getElementById('clear-btn').addEventListener('click', async () => {
  if (!confirm(`Remove your ${mine.length} smile(s) from this device? The samples stay.`)) return
  await clearMine()
  loopPos = 0
  renderBox()
})

async function startBox() {
  try {
    db = await openDb()
    await loadMine()
  } catch (e) {
    console.warn('Smilebox: no IndexedDB, smiles will not survive a reload', e)
    db = null
  }
  renderBox()
  restartLoop()
}

// ---- Shared mode: the loop, uploads and the owner's admin view talk to the box server. ----

const app = document.getElementById('smilebox-app')
let pollTimer = null
let toastTimer = null

function toast(text, ms = 4000) {
  const el = document.getElementById('smile-toast')
  el.textContent = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.textContent = ''), ms)
}

function setNote(text) {
  document.getElementById('smile-note').textContent = text
}

async function boxApi(path, { method = 'GET', body, headers = {}, key = share && share.key } = {}) {
  const res = await fetch(SMILEBOX_API + path, {
    method,
    body,
    headers: { ...(key ? { 'X-Box-Key': key } : {}), ...headers },
  })
  if (!res.ok) {
    let message = res.statusText
    try {
      message = (await res.json()).error || message
    } catch (e) {}
    const err = new Error(message)
    err.status = res.status
    throw err
  }
  return res
}

// Shared smiles need the box key, which an <img src> can't send: fetch, then show a blob URL.
function smileUrl(item) {
  if (item.url) return Promise.resolve(item.url)
  if (!item.loading) {
    const boxId = share.id
    item.loading = boxApi(`/boxes/${boxId}/smiles/${item.id}`)
      .then(r => r.blob())
      .then(blob => (item.url = URL.createObjectURL(blob)))
      .catch(e => {
        item.broken = true
        throw e
      })
      .finally(() => (item.loading = null))
  }
  return item.loading
}

async function refreshShared() {
  const current = share
  const data = await (await boxApi(`/boxes/${current.id}/smiles`)).json()
  if (share !== current) return // left or deleted the box while this was in flight
  share.role = data.role
  share.settings = { max: data.max_smiles, hardMax: data.hard_max_smiles, whenFull: data.when_full }
  const old = new Map(share.smiles.map(s => [s.id, s]))
  share.smiles = data.smiles.map(s => old.get(s.id) || { key: `box-${s.id}`, id: s.id, url: null, sample: false })
  const kept = new Set(share.smiles.map(s => s.id))
  old.forEach((s, id) => {
    if (!kept.has(id) && s.url) URL.revokeObjectURL(s.url)
  })
  renderBox()
  renderAdmin()
  showDebug()
}

function onShareError(e) {
  if (!share) return // an answer about a box we already left
  if (e.status === 403) {
    boxGone()
  } else if (e.status !== 429) {
    console.warn('Smilebox: box server', e)
  }
}

// 403 on a box we held a key for: the owner deleted it, it expired, or the join link was replaced.
function boxGone() {
  const owner = !!share.owner
  delete boxKeys[share.id]
  saveJson('smilebox.boxes', boxKeys)
  exitShared()
  setNote(
    owner
      ? 'That shared box is gone. It was deleted, or it sat unused for 30 days.'
      : "This box's link has changed, or the box is gone. Ask whoever shared it for a new link."
  )
}

// Try a link's new keys; keep them if the server accepts them, else keep what this device had.
async function adoptLinkKeys(id) {
  const offered = linkKeys
  linkKeys = null
  try {
    await boxApi(`/boxes/${id}/smiles`, { key: offered.owner || offered.join })
  } catch (e) {
    if (e.status !== 403) throw e
    toast("That link's key didn't open this box, so this device kept the key it already had.")
    return
  }
  const entry = boxKeys[id]
  if (offered.join) entry.join = offered.join
  if (offered.owner) entry.owner = offered.owner
  saveJson('smilebox.boxes', boxKeys)
}

async function enterShared(id) {
  if (linkKeys && linkKeys.id === id) await adoptLinkKeys(id)
  const entry = boxKeys[id]
  share = { id, key: entry.owner || entry.join, owner: entry.owner || '', join: entry.join || '', role: null, settings: null, smiles: [] }
  app.dataset.mode = 'shared'
  loopPos = 0
  setNote("Smiles you capture go into this shared box. Everyone with the box's link can see them.")
  renderControls()
  await refreshShared()
  renderShare()
  restartLoop()
  clearInterval(pollTimer)
  pollTimer = setInterval(() => {
    if (share && !document.hidden) refreshShared().catch(onShareError)
  }, POLL_MS)
}

function exitShared() {
  if (share) share.smiles.forEach(s => s.url && URL.revokeObjectURL(s.url))
  share = null
  clearInterval(pollTimer)
  app.dataset.mode = 'local'
  history.replaceState(null, '', location.pathname)
  setNote('Your smiles stay on this device. Nothing is uploaded.')
  document.getElementById('smile-share').hidden = true
  document.getElementById('smile-admin').hidden = true
  loopPos = 0
  renderControls()
  renderBox()
}

async function uploadSmile(blob) {
  try {
    await boxApi(`/boxes/${share.id}/smiles`, { method: 'POST', body: blob, headers: { 'Content-Type': 'image/jpeg' } })
  } catch (e) {
    if (e.status === 409) toast(`This box is full. It holds ${share.settings ? share.settings.max : 'its limit of'} smiles.`)
    else if (e.status === 403) boxGone()
    else if (e.status === 429) toast('Too many smiles at once. Wait a minute, then try again.')
    else toast("Your smile didn't reach the box. Check your connection and try again.")
    return false
  }
  await refreshShared().catch(onShareError)
  return true
}

function ownedBoxIds() {
  return Object.keys(boxKeys).filter(id => boxKeys[id].owner)
}

function renderControls() {
  const owned = ownedBoxIds()
  document.getElementById('make-box-btn').hidden = !creatorKey || !!share
  document.getElementById('my-box-btn').hidden = !!share || owned.length === 0
  const leave = document.getElementById('leave-btn')
  leave.hidden = !share
  leave.textContent = share && share.owner ? 'Back to my own smiles' : 'Leave this box'
}

// ---- Links and the QR code ----

const pageUrl = () => location.origin + location.pathname
const joinLink = () => `${pageUrl()}?box=${share.id}#k=${share.join}`
const ownerLink = () => `${pageUrl()}?box=${share.id}#k=${share.join}&owner=${share.owner}`

let qrLib = null
function loadQr() {
  if (!qrLib) {
    qrLib = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = QR_LIB
      s.onload = () => resolve(window.qrcode)
      s.onerror = reject
      document.head.appendChild(s)
    })
  }
  return qrLib
}

async function renderShare() {
  const card = document.getElementById('smile-share')
  if (!share || !share.join) {
    // An owner who opened the owner link without a join key makes a new join link to share.
    card.hidden = true
    return
  }
  card.hidden = false
  const link = joinLink()
  document.getElementById('share-link').textContent = link.replace(/#.*/, '#…')
  const qrBox = document.getElementById('share-qr')
  qrBox.textContent = ''
  try {
    const qrcode = await loadQr()
    const qr = qrcode(0, 'M')
    qr.addData(link)
    qr.make()
    qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })
    qrBox.setAttribute('role', 'img')
    qrBox.setAttribute('aria-label', 'QR code that joins this box')
  } catch (e) {
    console.warn('Smilebox: QR library failed to load', e)
  }
}

async function copyText(text, button) {
  const label = button.textContent
  try {
    await navigator.clipboard.writeText(text)
    button.textContent = 'Copied'
    setTimeout(() => (button.textContent = label), 1500)
  } catch (e) {
    prompt('Copy this link:', text)
  }
}

// ---- The owner's admin view ----

const tiles = new Map() // smile id -> tile element

function renderAdmin() {
  const panel = document.getElementById('smile-admin')
  if (!share || share.role !== 'owner') {
    panel.hidden = true
    return
  }
  panel.hidden = false
  const { max, hardMax, whenFull } = share.settings
  document.getElementById('admin-count').textContent = `${share.smiles.length} / ${max}`
  const maxInput = document.getElementById('admin-max')
  maxInput.max = hardMax
  if (document.activeElement !== maxInput) maxInput.value = max
  document.getElementById('admin-full').value = whenFull
  document.getElementById('admin-empty').hidden = share.smiles.length > 0
  document.getElementById('admin-rotate').textContent = share.join ? 'New join link' : 'Make a join link'

  const grid = document.getElementById('admin-grid')
  const ids = new Set(share.smiles.map(s => s.id))
  tiles.forEach((tile, id) => {
    if (!ids.has(id)) {
      tile.remove()
      tiles.delete(id)
    }
  })
  share.smiles.forEach((item, i) => {
    let tile = tiles.get(item.id)
    if (!tile) {
      tile = document.createElement('div')
      tile.className = 'sb-tile'
      tile.dataset.id = item.id
      const img = document.createElement('img')
      img.alt = 'A smile in this box'
      const x = document.createElement('button')
      x.type = 'button'
      x.className = 'sb-x'
      x.textContent = '×'
      x.setAttribute('aria-label', 'Delete this smile')
      x.addEventListener('click', () => deleteSmile(item.id, tile))
      tile.append(img, x)
      tiles.set(item.id, tile)
      smileUrl(item).then(url => (img.src = url), () => {})
    }
    if (grid.children[i] !== tile) grid.insertBefore(tile, grid.children[i] || null)
  })
}

async function deleteSmile(id, tile) {
  tile.classList.add('sb-going')
  try {
    await boxApi(`/boxes/${share.id}/smiles/${id}`, { method: 'DELETE' })
  } catch (e) {
    tile.classList.remove('sb-going')
    if (e.status !== 404) {
      toast("That smile wasn't deleted. Try again.")
      return
    }
  }
  await refreshShared().catch(onShareError)
}

async function updateSettings(change) {
  try {
    const res = await boxApi(`/boxes/${share.id}`, {
      method: 'PATCH',
      body: JSON.stringify(change),
      headers: { 'Content-Type': 'application/json' },
    })
    const s = await res.json()
    share.settings = { max: s.max_smiles, hardMax: s.hard_max_smiles, whenFull: s.when_full }
    toast('Box settings saved.', 2000)
  } catch (e) {
    toast(e.status === 400 ? `A box holds 1 to ${share.settings.hardMax} smiles.` : "Settings weren't saved. Try again.")
  }
  renderAdmin()
}

document.getElementById('admin-max').addEventListener('change', e => {
  updateSettings({ max_smiles: parseInt(e.target.value, 10) })
})

document.getElementById('admin-full').addEventListener('change', e => {
  updateSettings({ when_full: e.target.value })
})

document.getElementById('admin-rotate').addEventListener('click', async () => {
  if (share.join && !confirm('Make a new join link? The old link and QR code stop working, for everyone who has them.')) return
  try {
    const { join_key } = await (await boxApi(`/boxes/${share.id}/join-key`, { method: 'POST' })).json()
    share.join = join_key
    boxKeys[share.id].join = join_key
    saveJson('smilebox.boxes', boxKeys)
    renderShare()
    renderAdmin()
    toast('New join link made. The old one no longer works.')
  } catch (e) {
    toast("The join link wasn't changed. Try again.")
  }
})

document.getElementById('admin-owner-link').addEventListener('click', e => copyText(ownerLink(), e.currentTarget))

document.getElementById('admin-delete-box').addEventListener('click', async () => {
  if (!confirm(`Delete this box and all ${share.smiles.length} smiles in it? This can't be undone.`)) return
  try {
    await boxApi(`/boxes/${share.id}`, { method: 'DELETE' })
  } catch (e) {
    if (e.status !== 403) {
      toast("The box wasn't deleted. Try again.")
      return
    }
  }
  delete boxKeys[share.id]
  saveJson('smilebox.boxes', boxKeys)
  exitShared()
  setNote('Box deleted, with every smile in it.')
})

document.getElementById('share-copy').addEventListener('click', e => copyText(joinLink(), e.currentTarget))

document.getElementById('leave-btn').addEventListener('click', () => {
  // A member forgets the box; an owner keeps the keys so "Open my shared box" brings it back.
  if (!share.owner) {
    delete boxKeys[share.id]
    saveJson('smilebox.boxes', boxKeys)
  }
  exitShared()
})

document.getElementById('my-box-btn').addEventListener('click', () => {
  const id = ownedBoxIds().pop()
  history.replaceState(null, '', `${location.pathname}?box=${id}`)
  enterShared(id).catch(onShareError)
})

document.getElementById('make-box-btn').addEventListener('click', async e => {
  const button = e.currentTarget
  button.disabled = true
  try {
    const res = await boxApi('/boxes', { method: 'POST', key: '', headers: { 'X-Creator-Key': creatorKey } })
    const box = await res.json()
    boxKeys[box.box_id] = { join: box.join_key, owner: box.owner_key, joined: true }
    saveJson('smilebox.boxes', boxKeys)
    history.replaceState(null, '', `${location.pathname}?box=${box.box_id}`)
    await enterShared(box.box_id)
    document.getElementById('smile-share').scrollIntoView({ behavior: 'smooth', block: 'center' })
  } catch (err) {
    if (err.status === 403) {
      creatorKey = ''
      saveJson('smilebox.creator', undefined)
      setNote("This device can't make boxes: its creator link is wrong or out of date.")
    } else {
      toast("The box wasn't made. Check your connection and try again.")
    }
  } finally {
    button.disabled = false
    renderControls()
  }
})

// ---- The about card: a box link opens here, and the camera waits for "Join the box". ----

function showAbout(id) {
  app.dataset.mode = 'about'
  document.getElementById('smile-about').hidden = false
  // Someone who scanned the QR lands on a long post: bring the box to them.
  document.getElementById('smile-box').scrollIntoView({ block: 'center' })
  document.getElementById('join-btn').onclick = () => {
    boxKeys[id].joined = true
    saveJson('smilebox.boxes', boxKeys)
    document.getElementById('smile-about').hidden = true
    enterShared(id).catch(onShareError)
    startCamera()
  }
  document.getElementById('about-skip').onclick = () => {
    document.getElementById('smile-about').hidden = true
    exitShared()
    startCamera()
  }
}

let cameraStarted = false
function startCamera() {
  if (cameraStarted) return
  cameraStarted = true
  run().catch(e => {
    debug.status = `error: ${e && e.name ? e.name + ': ' : ''}${e && e.message ? e.message : e}`
    showDebug()
  })
}

// ---- The camera: find the face, measure the smile. ----

async function useDelegate(d) {
  const { FaceLandmarker, FilesetResolver } = await import(`${VISION_URL}/vision_bundle.mjs`)
  const vision = await FilesetResolver.forVisionTasks(`${VISION_URL}/wasm`)
  faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate: d },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFaceBlendshapes: true,
  })
  delegate = d
}

function drawResult(canvas, landmarks, happy) {
  const ctx = canvas.getContext('2d')
  const xs = landmarks.map(p => p.x * canvas.width)
  const ys = landmarks.map(p => p.y * canvas.height)
  const left = Math.min(...xs)
  const top = Math.min(...ys)
  const right = Math.max(...xs)
  const bottom = Math.max(...ys)
  faceBox = { left, top, right, bottom }

  if (withBoxes) {
    ctx.strokeStyle = 'rgba(0, 0, 255, 1)'
    ctx.lineWidth = Math.max(2, canvas.width / 200)
    ctx.strokeRect(left, top, right - left, bottom - top)
  }

  const smoothedHappy = happySmoother.smooth(happy, performance.now())
  debug.happy = happy
  debug.shown = smoothedHappy
  const smiling = smoothedHappy > 0.4
  document.getElementById('smile-banner').textContent = smiling ? '😊 Smiling!' : ''
  setCaptureVisible(smiling)
  updateAutoCapture(smiling, performance.now())
  if (smiling) {
    // The canvas is the camera's size (often 720+ px wide) shrunk to the
    // screen, so a fixed 14px label ended up ~7px on a phone. Scale it.
    const fontPx = Math.round(canvas.width / 20)
    const text = `happy:${smoothedHappy.toFixed(2)}`
    ctx.font = `${fontPx}px Georgia`
    const padding = fontPx / 4
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(left, bottom, ctx.measureText(text).width + 2 * padding, fontPx + 2 * padding)
    ctx.fillStyle = 'white'
    ctx.fillText(text, left + padding, bottom + padding + fontPx * 0.85)
  }
}

function onFrame() {
  const videoEl = document.getElementById('inputVideo')
  if (videoEl.readyState >= 2 && videoEl.currentTime !== lastVideoTime) {
    lastVideoTime = videoEl.currentTime
    const ts = performance.now()
    const result = faceLandmarker.detectForVideo(videoEl, ts)
    updateTimeStats(performance.now() - ts)

    const canvas = document.getElementById('overlay')
    // Setting the size also clears last frame's drawing.
    canvas.width = videoEl.videoWidth
    canvas.height = videoEl.videoHeight
    if (result.faceLandmarks.length > 0) {
      debug.face = 'yes'
      lastHappy = happyFromBlendshapes(result.faceBlendshapes[0].categories)
      drawResult(canvas, result.faceLandmarks[0], lastHappy)
    } else {
      debug.face = 'none in view'
      debug.smile = debug.frown = debug.happy = debug.shown = 0
      faceBox = null
      document.getElementById('smile-banner').textContent = ''
      setCaptureVisible(false)
      updateAutoCapture(false, performance.now())
    }
    debug.status = 'running'
    showDebug()
  }
  requestAnimationFrame(onFrame)
}

function updateTimeStats(timeInMs) {
  forwardTimes = [timeInMs].concat(forwardTimes).slice(0, 30)
  const avgTimeInMs = forwardTimes.reduce((total, t) => total + t) / forwardTimes.length
  document.getElementById('fps').value = `${Math.round(1000 / Math.max(avgTimeInMs, 1))}`
}

async function run() {
  // try to access users webcam and stream the images to the video element
  debug.status = 'asking for the camera'
  showDebug()
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
  const videoEl = document.getElementById('inputVideo')
  videoEl.srcObject = stream
  videoEl.onloadedmetadata = () => {
    debug.camera = `${videoEl.videoWidth}x${videoEl.videoHeight}`
    showDebug()
  }
  debug.camera = 'granted'
  debug.status = 'loading model'
  showDebug()
  try {
    await useDelegate('GPU')
  } catch (e) {
    console.warn('Smilebox: GPU delegate failed, using CPU', e)
    await useDelegate('CPU')
  }
  debug.model = `face landmarker, ${delegate}`
  showDebug()
  requestAnimationFrame(onFrame)
}

// Start: a box link opens the about card (or goes straight in for an owner or a returning member);
// anything else is the local box, exactly as before shared boxes existed.
startBox().then(() => {
  renderControls()
  if (linkedBox === 'missing') {
    history.replaceState(null, '', location.pathname)
    setNote('This box link is missing its key. Ask whoever shared it for the whole link.')
  } else if (linkedBox && !boxKeys[linkedBox].owner && !boxKeys[linkedBox].joined) {
    showAbout(linkedBox)
    return
  } else if (linkedBox) {
    enterShared(linkedBox).catch(onShareError)
  }
  startCamera()
})
</script>

See the rest of the post (and what it turned into) in [The Story of Smile](/smile#2012-12-30--what-is-a-smilebox).

My original journal entry

{%include blob_image_float_right.html src="blog/firstsmilebox.jpg" %}

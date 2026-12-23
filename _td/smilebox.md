---
title: Smilebox
permalink: /smilebox
layout: post
---

Way back in 2012 I had this idea to make a Smilebox. Here's the original blog post: Nothing makes me happier than seeing someone smile. In fact, seeing others smile makes me smile. As a result, I’m creating a box that captures smiles, which I'm calling a smile box. If you look at the smile box, you’ll see the smiles that are already captured. If you smile at the box, it’ll capture your smile and add it to the box.

<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/materialize/0.100.2/css/materialize.css" integrity="sha384-V5uBnzqKGJp3bMXHeNBDzH9cJmVhMoDbC1gouCDaVVZOq1cznn8mzuwGh/a7PSQq" crossorigin="anonymous">

<style>
#smilebox-app {
  max-width: 640px;
  margin: 0 auto;
}

/* The box: most of the screen, looping through the smiles inside it. */
#smile-box {
  position: relative;
  height: 82vh;
  height: 82svh;
  background: #1b1b1f;
  border-radius: 14px;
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
  color: #eee;
  font-size: 1.5rem;
}

#smile-tag {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 2px 10px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.85rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

#smile-count {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 2px 10px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.85rem;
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

#smile-countdown {
  position: absolute;
  top: 38%;
  left: 50%;
  z-index: 3;
  transform: translate(-50%, -50%);
  padding: 10px 24px;
  border-radius: 16px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 2.4rem;
  font-weight: bold;
  text-align: center;
  white-space: nowrap;
  pointer-events: none;
}

#smile-countdown:empty {
  display: none;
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
  background: #999;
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
  background: #26a69a;
}

#auto-btn[aria-checked='true'] .switch-track::after {
  left: 21px;
}

#capture-btn {
  position: absolute;
  left: 12px;
  bottom: 14px;
  z-index: 2;
  padding: 12px 20px;
  border: none;
  border-radius: 999px;
  background: #ffc83d;
  color: #222;
  font-size: 1.2rem;
  font-weight: bold;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
  cursor: pointer;
  white-space: nowrap;
}

#capture-btn:focus {
  background: #ffc83d;
}

/* The camera: a small picture-in-picture in the box's bottom-right corner,
   with its face box and badge on top. */
#camera-wrap {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 2;
  width: 30%;
  border: 2px solid rgba(255, 255, 255, 0.85);
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
  line-height: 0;
}

#inputVideo {
  display: block;
  width: 100%;
  height: auto;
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
  background: rgba(0, 0, 0, 0.55);
  color: white;
  font-size: 0.75rem;
  line-height: 1.4;
  font-weight: bold;
  pointer-events: none;
}

#smile-banner:empty {
  display: none;
}

#smile-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: center;
  margin-top: 10px;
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
}

#smile-controls button {
  padding: 6px 14px;
  border: 1px solid #999;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-size: 0.95rem;
  cursor: pointer;
}

#smile-note {
  margin: 6px 0 0;
  text-align: center;
  font-size: 0.9rem;
  opacity: 0.75;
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

/* Materialize strips list bullets; put them back for the History list. */
#history + ul {
  padding-left: 1.5em;
}

#history + ul li {
  list-style-type: disc;
}

#history + ul strong {
  font-weight: bold;
}
</style>

<div id="smilebox-app">
  <div id="smile-box" data-count="0">
    <img id="smile-img-a" alt="A smile in the box">
    <img id="smile-img-b" alt="A smile in the box">
    <div id="smile-empty">No smiles yet. Smile at the box!</div>
    <div id="smile-tag" hidden>sample</div>
    <div id="smile-count" hidden></div>
    <div id="smile-flash"></div>
    <div id="smile-countdown" aria-live="polite"></div>
    <div id="camera-wrap">
      <video id="inputVideo" autoplay muted playsinline></video>
      <canvas id="overlay"></canvas>
      <div id="smile-banner"></div>
    </div>
    <button id="capture-btn" type="button" hidden>📸 Capture smile</button>
  </div>
  <div id="smile-controls">
    <label for="samples-range"><span id="samples-label">Sample smiles: 4</span> <input id="samples-range" type="range" min="0" max="12" step="1" value="4"></label>
    <button id="auto-btn" type="button" role="switch" aria-checked="false"><span class="switch-track"></span> Auto capture</button>
    <button id="clear-btn" type="button">Clear my smiles</button>
  </div>
  <p id="smile-note">Your smiles stay on this device. Nothing is uploaded.</p>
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
    `smiles in the box: ${mine.length} yours, ${shownSamples().length} samples, storage: ${db ? 'IndexedDB' : 'memory only'}`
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
  const next = imgs[1 - activeImg]
  next.onload = () => {
    imgs[activeImg].classList.remove('active')
    next.classList.add('active')
    activeImg = 1 - activeImg
    shownKey = item.key
    box.dataset.shown = item.key
    document.getElementById('smile-tag').hidden = !item.sample
  }
  next.onerror = () => {
    // A sample that won't load drops out of the loop instead of showing a broken image.
    if (item.sample) item.broken = true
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
  showItem(list.length ? list[loopPos % list.length] : null)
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
  await addSmile(blob)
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

startBox()
run().catch(e => {
  debug.status = `error: ${e && e.name ? e.name + ': ' : ''}${e && e.message ? e.message : e}`
  showDebug()
})
</script>

## History

- **2012:** I drew the first sketch in my journal (below) and wrote [the original post](/smile#2012-12-30--what-is-a-smilebox). [The Story of Smile](/smile) has what it turned into.
- **2013, then 2020:** I played with it on and off. The tech wasn't good enough yet.
- **2023:** I [wired in a face model](https://github.com/idvorkin/idvorkin.github.io/blob/ab9e9781af21be41859adcbd6d5151ebb8a0aecf/_td/smilebox.md) that could tell when you smiled. It kind of worked.
- **Mid-November 2026:** I saw [Joy Machines](https://joymachin.es/), wooden boxes in public spaces with arcade buttons and a receipt printer that hand out compliments and secret missions to anyone who presses. I emailed its maker, but I was out of town for a week. When I got back we went for a walk, and I came home inspired and started building.
- **December 2026:** With a few prompts I had the whole thing built. You can [build this at the speed of thought](/ai-optimism#ai-lets-you-create-at-the-speed-of-thought) now ([here is the transcript](https://github.com/idvorkin/idvorkin.github.io/pull/1179#issuecomment-7332404462)). That's the box above, and a couple more prompts built [the shared Smilebox, which anyone can open and add a smile to](https://idvorkin-ai-tools.github.io/smilebox-box/).
- **What's left:** the physical installation.

My original journal entry

{%include blob_image_float_right.html src="blog/firstsmilebox.jpg" %}

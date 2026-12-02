---
title: Smilebox
permalink: /smilebox
layout: post
---

Way back in 2012 I had this idea to make a Smilebox. The tech wasn't good enough then, but by 2023 it was ready. Here's the original blog post: Nothing makes me happier than seeing someone smile. In fact, seeing others smile makes me smile. As a result, I’m creating a box that captures smiles, which I'm calling a smile box. If you look at the smile box, you’ll see the smiles that are already captured. If you smile at the box, it’ll capture your smile and add it to the box.

<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/materialize/0.100.2/css/materialize.css">

<!--

Trick to make children on top of each other

https://stackoverflow.com/questions/50083512/placing-two-divs-on-top-of-each-other-without-using-positionabsolute

-->

<style>
.parent-for-overlay {
  display: grid;
  grid-template-columns: 1fr;
}

.parent-for-overlay .overlay {
 grid-row-start: 1;
 grid-column-start: 1;
 max-width: 100%;
}

#smile-banner {
  align-self: start;
  justify-self: end;
  z-index: 1;
  margin: 8px;
  padding: 2px 10px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.55);
  color: white;
  font-size: 1.6rem;
  font-weight: bold;
  pointer-events: none;
}

#smile-banner:empty {
  display: none;
}
</style>

<div class="parent-for-overlay">
  <video class="overlay" id="inputVideo" autoplay muted playsinline></video>
  <canvas class="overlay" id="overlay"></canvas>
  <div class="overlay" id="smile-banner"></div>
</div>

<label for="fps">Estimated Fps:</label> <input disabled value="-" id="fps" type="text" class="bold">

<details>
<summary>Debug</summary>
<pre id="smile-debug" style="font-size:13px;white-space:pre-wrap">starting…</pre>
</details>

<script>
const VISION_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3'
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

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
const debug = { status: 'starting', camera: '-', model: '-', face: '-', smile: 0, frown: 0, happy: 0, shown: 0 }

// Igor 2026-12-01: "All I see is FPS ... give me some more debug info."
function showDebug() {
  const d = debug
  document.getElementById('smile-debug').textContent =
    `status: ${d.status}\ncamera: ${d.camera}\nmodel: ${d.model}\nface: ${d.face}\n` +
    `smile (raw 0-1): ${d.smile.toFixed(2)}   frown: ${d.frown.toFixed(2)}\n` +
    `happy (mapped): ${d.happy.toFixed(2)}   shown (held): ${d.shown.toFixed(2)}   label appears above 0.40`
}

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
      document.getElementById('smile-banner').textContent = ''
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

run().catch(e => {
  debug.status = `error: ${e && e.name ? e.name + ': ' : ''}${e && e.message ? e.message : e}`
  showDebug()
})
</script>

See the rest of the post (and what it turned into) here: <https://igsmilebox.blogspot.com/2012/12/what-is-smilebox.html>

My original journal entry

{%include blob_image_float_right.html src="blog/firstsmilebox.jpg" %}

Using this wonderful library: @ <https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker> (it started on <https://github.com/justadudewhohacks/face-api.js/>)

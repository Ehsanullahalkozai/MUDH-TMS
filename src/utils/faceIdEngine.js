// Self-contained Computer & Laptop Webcam Face ID Engine (Zero external CDN dependencies)
// Uses native FaceDetector (when available) + guided center-oval extraction + ZNCC & Sobel edge descriptors

const GRID_SIZE = 16;
const ANALYSIS_SIZE = 64;

export function isCameraSupported() {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function')
  );
}

function l2Normalize(vec) {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    sumSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sumSq) || 1;
  return vec.map((v) => v / norm);
}

/**
 * Analyze a live HTMLVideoElement frame:
 * - Detects face box via window.FaceDetector if supported, else guided central face oval
 * - Validates lighting, contrast, and structural edge density (rejects blank wall / covered lens)
 * - Extracts a normalized 512-dim descriptor (16x16 zero-mean luminance + 16x16 Sobel gradient)
 */
export async function analyzeVideoFrame(videoEl) {
  if (!videoEl || videoEl.readyState < 2 || !videoEl.videoWidth || !videoEl.videoHeight) {
    return { ok: false, reason: 'not_ready' };
  }

  const vw = videoEl.videoWidth;
  const vh = videoEl.videoHeight;

  // Draw full mirrored video frame to temp canvas for optional native FaceDetector
  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = vw;
  frameCanvas.height = vh;
  const fCtx = frameCanvas.getContext('2d', { willReadFrequently: true });
  fCtx.save();
  fCtx.translate(vw, 0);
  fCtx.scale(-1, 1);
  fCtx.drawImage(videoEl, 0, 0, vw, vh);
  fCtx.restore();

  // Default guided central oval crop (covers face cleanly at standard laptop/desktop seating distance)
  const side = Math.min(vw, vh) * 0.56;
  let cropX = (vw - side) / 2;
  let cropY = (vh - side) / 2 - vh * 0.03;
  let cropW = side;
  let cropH = side;
  let nativeFaceDetected = false;

  if (typeof window !== 'undefined' && 'FaceDetector' in window) {
    try {
      const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      const faces = await detector.detect(frameCanvas);
      if (faces && faces.length > 0) {
        const box = faces[0].boundingBox;
        cropX = Math.max(0, box.x - box.width * 0.08);
        cropY = Math.max(0, box.y - box.height * 0.1);
        cropW = Math.min(vw - cropX, box.width * 1.16);
        cropH = Math.min(vh - cropY, box.height * 1.2);
        nativeFaceDetected = true;
      } else {
        return { ok: false, reason: 'no_face' };
      }
    } catch {
      // Fallback gracefully to guided oval crop if FaceDetector throws on this platform
    }
  }

  cropX = Math.max(0, cropX);
  cropY = Math.max(0, cropY);

  // Downsample face region to 64x64 grayscale
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = ANALYSIS_SIZE;
  cropCanvas.height = ANALYSIS_SIZE;
  const cCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
  cCtx.drawImage(frameCanvas, cropX, cropY, cropW, cropH, 0, 0, ANALYSIS_SIZE, ANALYSIS_SIZE);

  const imgData = cCtx.getImageData(0, 0, ANALYSIS_SIZE, ANALYSIS_SIZE).data;
  const gray = new Float32Array(ANALYSIS_SIZE * ANALYSIS_SIZE);

  let sum = 0;
  let skinPixels = 0;
  for (let i = 0; i < gray.length; i++) {
    const r = imgData[i * 4];
    const g = imgData[i * 4 + 1];
    const b = imgData[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = lum;
    sum += lum;

    // Broad illumination-tolerant skin-tone heuristic inside central face area (handles varied skin tones)
    if (r > 45 && g > 30 && b > 20 && r > b && Math.abs(r - g) < 85 && lum > 35 && lum < 235) {
      skinPixels++;
    }
  }

  const meanLum = sum / gray.length;
  let varSum = 0;
  for (let i = 0; i < gray.length; i++) {
    const diff = gray[i] - meanLum;
    varSum += diff * diff;
  }
  const stdDev = Math.sqrt(varSum / gray.length);
  const skinRatio = skinPixels / gray.length;

  // Lighting & covered camera checks
  if (meanLum < 26) return { ok: false, reason: 'too_dark', meanLum, stdDev };
  if (meanLum > 242) return { ok: false, reason: 'too_bright', meanLum, stdDev };
  if (stdDev < 13) return { ok: false, reason: 'no_detail', meanLum, stdDev };
  if (!nativeFaceDetected && skinRatio < 0.14) {
    return { ok: false, reason: 'no_face', meanLum, stdDev, skinRatio };
  }

  // Build 16x16 block luminance & 16x16 Sobel edge magnitude descriptor
  const blockSize = ANALYSIS_SIZE / GRID_SIZE; // 4x4 pixels per cell
  const lumGrid = new Array(GRID_SIZE * GRID_SIZE).fill(0);
  const edgeGrid = new Array(GRID_SIZE * GRID_SIZE).fill(0);

  let edgeTotal = 0;
  for (let gy = 0; gy < GRID_SIZE; gy++) {
    for (let gx = 0; gx < GRID_SIZE; gx++) {
      let cellLum = 0;
      let cellEdge = 0;
      let count = 0;

      for (let py = gy * blockSize; py < (gy + 1) * blockSize; py++) {
        for (let px = gx * blockSize; px < (gx + 1) * blockSize; px++) {
          const idx = py * ANALYSIS_SIZE + px;
          cellLum += gray[idx];

          if (px > 0 && px < ANALYSIS_SIZE - 1 && py > 0 && py < ANALYSIS_SIZE - 1) {
            const tl = gray[(py - 1) * ANALYSIS_SIZE + (px - 1)];
            const tc = gray[(py - 1) * ANALYSIS_SIZE + px];
            const tr = gray[(py - 1) * ANALYSIS_SIZE + (px + 1)];
            const ml = gray[py * ANALYSIS_SIZE + (px - 1)];
            const mr = gray[py * ANALYSIS_SIZE + (px + 1)];
            const bl = gray[(py + 1) * ANALYSIS_SIZE + (px - 1)];
            const bc = gray[(py + 1) * ANALYSIS_SIZE + px];
            const br = gray[(py + 1) * ANALYSIS_SIZE + (px + 1)];

            const gxSobel = -tl - 2 * ml - bl + tr + 2 * mr + br;
            const gySobel = -tl - 2 * tc - tr + bl + 2 * bc + br;
            const mag = Math.sqrt(gxSobel * gxSobel + gySobel * gySobel);
            cellEdge += mag;
            edgeTotal += mag;
          }
          count++;
        }
      }

      const cellIdx = gy * GRID_SIZE + gx;
      lumGrid[cellIdx] = cellLum / count;
      edgeGrid[cellIdx] = cellEdge / count;
    }
  }

  const avgEdge = edgeTotal / gray.length;
  if (avgEdge < 14) {
    return { ok: false, reason: 'no_face', meanLum, stdDev, avgEdge };
  }

  // Zero-mean normalize luminance grid & L2 normalize both halves independently, then fuse
  const lumMean = lumGrid.reduce((a, b) => a + b, 0) / lumGrid.length;
  const zeroMeanLum = l2Normalize(lumGrid.map((v) => v - lumMean));
  const normEdge = l2Normalize(edgeGrid);

  const combined = [
    ...zeroMeanLum.map((v) => Number((v * 0.45).toFixed(4))),
    ...normEdge.map((v) => Number((v * 0.55).toFixed(4))),
  ];

  // Compact 16x16 downsampled grayscale frame for liveness motion check
  return {
    ok: true,
    descriptor: l2Normalize(combined).map((v) => Number(v.toFixed(4))),
    motionFrame: lumGrid,
    nativeFaceDetected,
    meanLum,
    stdDev,
  };
}

export function computeMotionDelta(frameA, frameB) {
  if (!frameA || !frameB || frameA.length !== frameB.length) return 0;
  let total = 0;
  for (let i = 0; i < frameA.length; i++) {
    total += Math.abs(frameA[i] - frameB[i]);
  }
  return total / frameA.length;
}

export function averageDescriptors(descriptors) {
  if (!descriptors || descriptors.length === 0) return null;
  const len = descriptors[0].length;
  const sum = new Array(len).fill(0);
  for (const desc of descriptors) {
    if (!desc || desc.length !== len) continue;
    for (let i = 0; i < len; i++) {
      sum[i] += desc[i];
    }
  }
  return l2Normalize(sum).map((v) => Number(v.toFixed(4)));
}

export function compareFaceDescriptors(storedJsonOrArray, liveDescriptor) {
  if (!storedJsonOrArray || !liveDescriptor) return 0;
  let stored = storedJsonOrArray;
  if (typeof storedJsonOrArray === 'string') {
    try {
      stored = JSON.parse(storedJsonOrArray);
    } catch {
      return 0;
    }
  }
  if (!Array.isArray(stored) || stored.length !== liveDescriptor.length) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < stored.length; i++) {
    const a = Number(stored[i]) || 0;
    const b = Number(liveDescriptor[i]) || 0;
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

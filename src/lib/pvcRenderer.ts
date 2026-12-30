/**
 * PVC Card Studio & High-Res A4 Compositor Engine
 * Standard CR80 PVC: 85.6mm x 53.98mm = 1011px x 638px at 300 DPI
 * Master A4 Canvas: 210mm x 297mm = 2480px x 3508px at 300 DPI
 */

export const CR80_WIDTH = 1011
export const CR80_HEIGHT = 638
export const CR80_CORNER_RADIUS = 28

export const A4_WIDTH = 2480
export const A4_HEIGHT = 3508

export interface CropRegion {
  x: number // 0.0 - 1.0 (normalized)
  y: number
  w: number
  h: number
}

export interface DefaultCropRegions {
  frontCard: CropRegion
  backCard: CropRegion
  photo: CropRegion
  frontDetails: CropRegion
  backAddress: CropRegion
  qrCode: CropRegion
  cardNumber: CropRegion
}

export type AadhaarPresetId = 'standard' | 'legacy'

export const AADHAAR_CROP_PRESETS: Record<
  AadhaarPresetId,
  { label: string; regions: DefaultCropRegions }
> = {
  standard: {
    label: 'Standard e-Aadhaar (Latest)',
    regions: {
      frontCard: { x: 0.074, y: 0.718, w: 0.414, h: 0.184 },
      backCard: { x: 0.512, y: 0.718, w: 0.414, h: 0.184 },
      photo: { x: 0.117, y: 0.768, w: 0.087, h: 0.080 },
      frontDetails: { x: 0.213, y: 0.760, w: 0.220, h: 0.060 },
      backAddress: { x: 0.520, y: 0.760, w: 0.236, h: 0.113 },
      qrCode: { x: 0.754, y: 0.760, w: 0.160, h: 0.121 },
      cardNumber: { x: 0.140, y: 0.860, w: 0.210, h: 0.023 },
    },
  },
  legacy: {
    label: 'Legacy e-Aadhaar',
    regions: {
      frontCard: { x: 0.078, y: 0.696, w: 0.408, h: 0.184 },
      backCard: { x: 0.514, y: 0.696, w: 0.408, h: 0.184 },
      photo: { x: 0.120, y: 0.746, w: 0.086, h: 0.080 },
      frontDetails: { x: 0.214, y: 0.738, w: 0.220, h: 0.060 },
      backAddress: { x: 0.522, y: 0.738, w: 0.234, h: 0.112 },
      qrCode: { x: 0.752, y: 0.740, w: 0.158, h: 0.120 },
      cardNumber: { x: 0.142, y: 0.838, w: 0.210, h: 0.023 },
    },
  },
}

// Default calibrated coordinates for Standard e-Aadhaar (Latest)
export const DEFAULT_AADHAAR_REGIONS: DefaultCropRegions =
  AADHAAR_CROP_PRESETS.standard.regions

export interface PhotoEnhancements {
  brightness: number // 50 - 150, default 105
  contrast: number   // 50 - 150, default 110
  scale: number      // 80 - 140, default 100
  offsetY: number    // -50 to 50, default 0
  enableGhost: boolean
  enhancePaper?: boolean
}

export interface ManualCardDetails {
  title: string
  name: string
  fatherName: string
  dob: string
  gender: string
  idNumber: string
  address: string
  qrDataUrl?: string | null
}

export interface QueuedCard {
  id: string
  cardId: string
  docType: string
  shortLabel: string
  customerName?: string
  frontDataUrl: string
  backDataUrl: string
  addedAt: string
  enhancements: PhotoEnhancements
  slicedFrontCardDataUrl?: string | null
  slicedBackCardDataUrl?: string | null
  slicedPhotoDataUrl?: string | null
  cropRegions?: DefaultCropRegions
  customFrontDataUrl?: string | null
  customBackDataUrl?: string | null
  manualDetails?: ManualCardDetails
  fileName?: string | null
}

export type SlotItem = QueuedCard

export const DEFAULT_ENHANCEMENTS: PhotoEnhancements = {
  brightness: 105,
  contrast: 110,
  scale: 100,
  offsetY: 0,
  enableGhost: false,
  enhancePaper: false,
}

export interface AadhaarExtractedData {
  aadhaarNumber?: string
  issueDate?: string
  printDate?: string
}

/**
 * Slices a normalized region from a source PDF canvas and optionally removes near-white background
 */
export function slicePdfRegion(
  sourceCanvas: HTMLCanvasElement,
  region: CropRegion,
  removeWhiteBg: boolean = false
): HTMLCanvasElement {
  const sW = sourceCanvas.width
  const sH = sourceCanvas.height

  const sx = Math.max(0, Math.floor(region.x * sW))
  const sy = Math.max(0, Math.floor(region.y * sH))
  const sw = Math.min(sW - sx, Math.max(1, Math.floor(region.w * sW)))
  const sh = Math.min(sH - sy, Math.max(1, Math.floor(region.h * sH)))

  const outputCanvas = document.createElement('canvas')
  outputCanvas.width = sw
  outputCanvas.height = sh
  const outCtx = outputCanvas.getContext('2d')
  if (!outCtx) return outputCanvas

  outCtx.imageSmoothingEnabled = true
  outCtx.imageSmoothingQuality = 'high'
  outCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh)

  if (removeWhiteBg) {
    const imgData = outCtx.getImageData(0, 0, sw, sh)
    const data = imgData.data
    const len = data.length
    for (let i = 0; i < len; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      // Near-white pixel threshold
      if (r > 230 && g > 230 && b > 230) {
        data[i + 3] = 0 // transparent
      }
    }
    outCtx.putImageData(imgData, 0, 0)
  }

  return outputCanvas
}

/**
 * Draws rounded rectangle path on canvas
 */
export function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

/**
 * Draws security guilloche wave pattern
 */
export function drawGuillochePattern(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string = 'rgba(20, 130, 80, 0.05)'
) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.2
  const step = 26
  for (let y = -40; y < h + 60; y += step) {
    ctx.beginPath()
    ctx.moveTo(-20, y)
    for (let x = -20; x <= w + 40; x += 40) {
      const cp1x = x + 15
      const cp1y = y + Math.sin(x * 0.02) * 16
      const cp2x = x + 30
      const cp2y = y - Math.cos(x * 0.02) * 16
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x + 40, y)
    }
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Detects subtle vertical shift in e-Aadhaar PDF layout using the horizontal red divider line
 * so official Front/Back card bounds snap cleanly even when page margins vary slightly.
 */
export function detectAadhaarCropRegions(
  sourceCanvas: HTMLCanvasElement,
  presetBase: DefaultCropRegions = DEFAULT_AADHAAR_REGIONS
): DefaultCropRegions {
  const base = presetBase
  const ctx = sourceCanvas.getContext('2d')
  if (!ctx) return base

  const w = sourceCanvas.width
  const h = sourceCanvas.height
  const startY = Math.floor(h * 0.80)
  const endY = Math.floor(h * 0.94)
  const startX = Math.floor(w * 0.12)
  const endX = Math.floor(w * 0.44)
  const sampleW = endX - startX
  const sampleH = endY - startY

  if (sampleW <= 0 || sampleH <= 0) return base

  try {
    const imgData = ctx.getImageData(startX, startY, sampleW, sampleH).data
    let bestRow = -1
    let bestCount = 0

    for (let row = 0; row < sampleH; row++) {
      let redPixels = 0
      for (let col = 0; col < sampleW; col += 2) {
        const idx = (row * sampleW + col) * 4
        const r = imgData[idx]
        const g = imgData[idx + 1]
        const b = imgData[idx + 2]
        if (r > 165 && g < 75 && b < 75) {
          redPixels++
        }
      }
      if (redPixels > bestCount) {
        bestCount = redPixels
        bestRow = row
      }
    }

    // Require strong horizontal red line across at least 35% of sampled span
    if (bestRow !== -1 && bestCount > (sampleW / 2) * 0.35) {
      const detectedRedY = (startY + bestRow) / h
      const expectedRedY = base.frontCard.y + base.frontCard.h * 0.892
      const dy = detectedRedY - expectedRedY
      if (Math.abs(dy) <= 0.045) {
        const shift = (reg: CropRegion): CropRegion => ({
          ...reg,
          y: Math.max(0, Math.min(1 - reg.h, Number((reg.y + dy).toFixed(4)))),
        })
        return {
          frontCard: shift(base.frontCard),
          backCard: shift(base.backCard),
          photo: shift(base.photo),
          frontDetails: shift(base.frontDetails),
          backAddress: shift(base.backAddress),
          qrCode: shift(base.qrCode),
          cardNumber: shift(base.cardNumber),
        }
      }
    }
  } catch {
    // Fallback cleanly to preset defaults
  }

  return base
}

/**
 * Draws compact semi-transparent grayscale ghost photo with soft feathered edges
 */
function drawFeatheredGhostPhoto(
  ctx: CanvasRenderingContext2D,
  slicedPhoto: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const ghostCanvas = document.createElement('canvas')
  ghostCanvas.width = w
  ghostCanvas.height = h
  const gCtx = ghostCanvas.getContext('2d')
  if (!gCtx) return

  gCtx.save()
  gCtx.filter = 'grayscale(100%) contrast(125%) brightness(106%)'
  gCtx.drawImage(slicedPhoto, 0, 0, w, h)
  gCtx.restore()

  gCtx.save()
  gCtx.globalCompositeOperation = 'destination-in'
  const radGrad = gCtx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.24,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.6
  )
  radGrad.addColorStop(0, 'rgba(0,0,0,1)')
  radGrad.addColorStop(0.72, 'rgba(0,0,0,0.85)')
  radGrad.addColorStop(1, 'rgba(0,0,0,0)')
  gCtx.fillStyle = radGrad
  gCtx.fillRect(0, 0, w, h)
  gCtx.restore()

  ctx.save()
  ctx.globalAlpha = 0.34
  ctx.drawImage(ghostCanvas, x, y, w, h)
  ctx.restore()
}

/**
 * HIGH-DPI OFFICIAL e-AADHAAR EXACT CUTOUT RENDERER (1011 x 638 px at 300 DPI)
 * - Uses 400 DPI cutouts of the official bottom Front & Back cards (no garbled text rebuild,
 *   no procedural logos/pills, and no separate over-cropped QR overlay on Back).
 * - Applies Brightness, Contrast, Zoom, and Vertical Offset strictly to the Portrait Photo
 *   bounding box on the Front card.
 */
export function renderAadhaarPvc(
  frontCanvas: HTMLCanvasElement,
  backCanvas: HTMLCanvasElement,
  slicedFrontCard: HTMLCanvasElement | null,
  slicedBackCard: HTMLCanvasElement | null,
  slicedPhoto: HTMLCanvasElement | null,
  enhancements: PhotoEnhancements,
  cropRegions?: DefaultCropRegions
) {
  const regions = cropRegions || DEFAULT_AADHAAR_REGIONS
  const enhancePaper = Boolean(enhancements.enhancePaper)

  const relBox = (inner: CropRegion, outer: CropRegion) => ({
    x: ((inner.x - outer.x) / outer.w) * CR80_WIDTH,
    y: ((inner.y - outer.y) / outer.h) * CR80_HEIGHT,
    w: (inner.w / outer.w) * CR80_WIDTH,
    h: (inner.h / outer.h) * CR80_HEIGHT,
  })

  const drawSubtlePaperTint = (ctx: CanvasRenderingContext2D) => {
    const grad = ctx.createLinearGradient(0, 0, 0, CR80_HEIGHT)
    grad.addColorStop(0, 'rgba(252, 231, 210, 0.30)')
    grad.addColorStop(0.45, '#FFFFFF')
    grad.addColorStop(1, 'rgba(211, 239, 218, 0.32)')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  }

  // ==========================================
  // --- FRONT SIDE (1011 x 638 px) ---
  // ==========================================
  frontCanvas.width = CR80_WIDTH
  frontCanvas.height = CR80_HEIGHT
  const fCtx = frontCanvas.getContext('2d')
  if (!fCtx) return

  fCtx.clearRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  fCtx.save()
  roundedRect(fCtx, 0, 0, CR80_WIDTH, CR80_HEIGHT, CR80_CORNER_RADIUS)
  fCtx.clip()

  if (enhancePaper) {
    drawSubtlePaperTint(fCtx)
  } else {
    fCtx.fillStyle = '#FFFFFF'
    fCtx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  }

  if (slicedFrontCard) {
    // Cleanly trim outer ~4px PDF cut border so no dashed margin bleeds in
    const srcPadX = Math.max(2, Math.floor(slicedFrontCard.width * 0.004))
    const srcPadY = Math.max(2, Math.floor(slicedFrontCard.height * 0.005))

    fCtx.save()
    fCtx.imageSmoothingEnabled = true
    fCtx.imageSmoothingQuality = 'high'
    if (enhancePaper) {
      fCtx.globalCompositeOperation = 'multiply'
      fCtx.filter = 'contrast(104%) brightness(102%)'
    }
    fCtx.drawImage(
      slicedFrontCard,
      srcPadX,
      srcPadY,
      slicedFrontCard.width - srcPadX * 2,
      slicedFrontCard.height - srcPadY * 2,
      0,
      0,
      CR80_WIDTH,
      CR80_HEIGHT
    )
    fCtx.globalCompositeOperation = 'source-over'
    fCtx.restore()

    // Photo-Only Tuning Mask: apply Brightness, Contrast, Zoom, Vertical Offset
    // strictly inside the portrait photo bounding box
    if (slicedPhoto) {
      const pBox = relBox(regions.photo, regions.frontCard)
      fCtx.save()
      fCtx.fillStyle = '#FFFFFF'
      roundedRect(fCtx, pBox.x, pBox.y, pBox.w, pBox.h, 4)
      fCtx.fill()

      roundedRect(fCtx, pBox.x, pBox.y, pBox.w, pBox.h, 4)
      fCtx.clip()

      fCtx.filter = `brightness(${enhancements.brightness}%) contrast(${enhancements.contrast}%)`
      const scaleFactor = enhancements.scale / 100
      const scaledW = pBox.w * scaleFactor
      const scaledH = pBox.h * scaleFactor
      const offX = pBox.x + (pBox.w - scaledW) / 2
      const offY = pBox.y + (pBox.h - scaledH) / 2 + enhancements.offsetY

      fCtx.drawImage(slicedPhoto, offX, offY, scaledW, scaledH)
      fCtx.restore()

      // Subtle feathered grayscale mini-ghost portrait in open right area (when toggled)
      if (enhancements.enableGhost) {
        drawFeatheredGhostPhoto(fCtx, slicedPhoto, 842, 175, 78, 96)
      }
    }
  }

  fCtx.strokeStyle = '#CBD5E1'
  fCtx.lineWidth = 1.5
  roundedRect(fCtx, 1, 1, CR80_WIDTH - 2, CR80_HEIGHT - 2, CR80_CORNER_RADIUS)
  fCtx.stroke()
  fCtx.restore()

  // ==========================================
  // --- BACK SIDE (1011 x 638 px) ---
  // ==========================================
  backCanvas.width = CR80_WIDTH
  backCanvas.height = CR80_HEIGHT
  const bCtx = backCanvas.getContext('2d')
  if (!bCtx) return

  bCtx.clearRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  bCtx.save()
  roundedRect(bCtx, 0, 0, CR80_WIDTH, CR80_HEIGHT, CR80_CORNER_RADIUS)
  bCtx.clip()

  if (enhancePaper) {
    drawSubtlePaperTint(bCtx)
  } else {
    bCtx.fillStyle = '#FFFFFF'
    bCtx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  }

  if (slicedBackCard) {
    // Clean exact high-DPI cutout with zero separate over-cropped QR overlay
    const srcPadX = Math.max(2, Math.floor(slicedBackCard.width * 0.004))
    const srcPadY = Math.max(2, Math.floor(slicedBackCard.height * 0.005))

    bCtx.save()
    bCtx.imageSmoothingEnabled = true
    bCtx.imageSmoothingQuality = 'high'
    if (enhancePaper) {
      bCtx.globalCompositeOperation = 'multiply'
      bCtx.filter = 'contrast(104%) brightness(102%)'
    }
    bCtx.drawImage(
      slicedBackCard,
      srcPadX,
      srcPadY,
      slicedBackCard.width - srcPadX * 2,
      slicedBackCard.height - srcPadY * 2,
      0,
      0,
      CR80_WIDTH,
      CR80_HEIGHT
    )
    bCtx.globalCompositeOperation = 'source-over'
    bCtx.restore()
  }

  bCtx.strokeStyle = '#CBD5E1'
  bCtx.lineWidth = 1.5
  roundedRect(bCtx, 1, 1, CR80_WIDTH - 2, CR80_HEIGHT - 2, CR80_CORNER_RADIUS)
  bCtx.stroke()
  bCtx.restore()
}

/**
 * Renders PAN Card Template
 */
export function renderPanPvc(
  frontCanvas: HTMLCanvasElement,
  backCanvas: HTMLCanvasElement,
  photoCanvas: HTMLCanvasElement | null,
  enhancements: PhotoEnhancements,
  details: { name: string; fatherName: string; dob: string; panNumber: string; qrDataUrl?: string }
) {
  frontCanvas.width = CR80_WIDTH
  frontCanvas.height = CR80_HEIGHT
  const ctx = frontCanvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  ctx.save()

  // Background
  const grad = ctx.createLinearGradient(0, 0, CR80_WIDTH, CR80_HEIGHT)
  grad.addColorStop(0, '#f0f9ff')
  grad.addColorStop(0.5, '#ffffff')
  grad.addColorStop(1, '#fef2f2')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)

  drawGuillochePattern(ctx, CR80_WIDTH, CR80_HEIGHT, 'rgba(2, 132, 199, 0.05)')

  // Top Header Banner
  ctx.fillStyle = '#0284c7'
  ctx.fillRect(0, 0, CR80_WIDTH, 68)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 20px "Noto Sans Devanagari", sans-serif'
  ctx.fillText('आयकर विभाग / INCOME TAX DEPARTMENT', 45, 33)
  ctx.font = 'bold 16px sans-serif'
  ctx.fillText('भारत सरकार / GOVT. OF INDIA', 45, 56)

  // Photo
  const px = 55
  const py = 110
  const pw = 200
  const ph = 260
  ctx.fillStyle = '#e2e8f0'
  ctx.fillRect(px, py, pw, ph)

  if (photoCanvas) {
    ctx.save()
    roundedRect(ctx, px, py, pw, ph, 6)
    ctx.clip()
    ctx.filter = `brightness(${enhancements.brightness}%) contrast(${enhancements.contrast}%)`
    const scaleFactor = enhancements.scale / 100
    const scaledW = pw * scaleFactor
    const scaledH = ph * scaleFactor
    const offX = px + (pw - scaledW) / 2
    const offY = py + (ph - scaledH) / 2 + enhancements.offsetY
    ctx.drawImage(photoCanvas, offX, offY, scaledW, scaledH)
    ctx.restore()
  }

  // Signature box
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 1.5
  ctx.fillRect(px, py + ph + 25, pw + 40, 80)
  ctx.strokeRect(px, py + ph + 25, pw + 40, 80)
  ctx.fillStyle = '#64748b'
  ctx.font = 'italic 13px sans-serif'
  ctx.fillText('Signature / हस्ताक्षर', px + 40, py + ph + 70)

  // Details
  ctx.fillStyle = '#1e293b'
  ctx.font = 'bold 14px sans-serif'
  ctx.fillText('Permanent Account Number Card / स्थायी लेखा संख्या कार्ड', 310, 115)

  ctx.fillStyle = '#0284c7'
  ctx.font = 'extrabold 32px monospace'
  ctx.fillText(details.panNumber || 'ABCDE1234F', 310, 165)

  ctx.fillStyle = '#475569'
  ctx.font = 'bold 13px sans-serif'
  ctx.fillText('Name / नाम:', 310, 210)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 20px sans-serif'
  ctx.fillText((details.name || 'FULL NAME').toUpperCase(), 310, 235)

  ctx.fillStyle = '#475569'
  ctx.font = 'bold 13px sans-serif'
  ctx.fillText("Father's Name / पिता का नाम:", 310, 280)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 19px sans-serif'
  ctx.fillText((details.fatherName || "FATHER'S NAME").toUpperCase(), 310, 305)

  ctx.fillStyle = '#475569'
  ctx.font = 'bold 13px sans-serif'
  ctx.fillText('Date of Birth / जन्म तिथि:', 310, 350)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 19px sans-serif'
  ctx.fillText(details.dob || '01/01/1990', 310, 375)

  // QR Code on right
  if (details.qrDataUrl) {
    const qrImg = new Image()
    qrImg.onload = () => {
      const qrCtx = frontCanvas.getContext('2d')
      qrCtx?.drawImage(qrImg, CR80_WIDTH - 240, 320, 180, 180)
    }
    qrImg.src = details.qrDataUrl
  }

  // Outer border
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 2
  roundedRect(ctx, 1, 1, CR80_WIDTH - 2, CR80_HEIGHT - 2, CR80_CORNER_RADIUS)
  ctx.stroke()
  ctx.restore()

  // Back side simple
  backCanvas.width = CR80_WIDTH
  backCanvas.height = CR80_HEIGHT
  const bCtx = backCanvas.getContext('2d')
  if (!bCtx) return
  bCtx.fillStyle = '#f8fafc'
  bCtx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  drawGuillochePattern(bCtx, CR80_WIDTH, CR80_HEIGHT, 'rgba(2, 132, 199, 0.05)')
  bCtx.fillStyle = '#334155'
  bCtx.font = '15px sans-serif'
  bCtx.fillText('This card is personal and not transferable.', 60, 120)
  bCtx.fillText('If found, please return to: Income Tax Department.', 60, 150)
}

/**
 * Renders Driving License or ABHA or Generic Manual Template
 */
export function renderGenericPvc(
  frontCanvas: HTMLCanvasElement,
  backCanvas: HTMLCanvasElement,
  photoCanvas: HTMLCanvasElement | null,
  enhancements: PhotoEnhancements,
  docType: string,
  details: {
    title: string
    name: string
    dob: string
    gender: string
    idNumber: string
    address: string
    qrDataUrl?: string
  }
) {
  frontCanvas.width = CR80_WIDTH
  frontCanvas.height = CR80_HEIGHT
  const fCtx = frontCanvas.getContext('2d')
  if (!fCtx) return

  fCtx.clearRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  fCtx.save()

  const isDL = docType === 'Driving License'
  const isAbha = docType === 'ABHA Card'

  const headerColor = isDL ? '#eab308' : isAbha ? '#0d9488' : '#10b981'
  const headerText = isDL
    ? 'UNION OF INDIA / DRIVING LICENCE'
    : isAbha
    ? 'National Health Authority / आयुष्मान भारत (ABHA)'
    : (details.title || 'IDENTITY CARD').toUpperCase()

  const fGrad = fCtx.createLinearGradient(0, 0, 0, CR80_HEIGHT)
  fGrad.addColorStop(0, '#ffffff')
  fGrad.addColorStop(1, '#f8fafc')
  fCtx.fillStyle = fGrad
  fCtx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)

  drawGuillochePattern(fCtx, CR80_WIDTH, CR80_HEIGHT, 'rgba(16, 185, 129, 0.05)')

  // Header Banner
  fCtx.fillStyle = headerColor
  fCtx.fillRect(0, 0, CR80_WIDTH, 70)

  fCtx.fillStyle = isDL ? '#713f12' : '#ffffff'
  fCtx.font = 'bold 22px sans-serif'
  fCtx.fillText(headerText, 45, 45)

  // Photo
  const px = 55
  const py = 120
  const pw = 220
  const ph = 280
  fCtx.fillStyle = '#f1f5f9'
  fCtx.strokeStyle = '#cbd5e1'
  fCtx.lineWidth = 2
  roundedRect(fCtx, px, py, pw, ph, 10)
  fCtx.fill()
  fCtx.stroke()

  if (photoCanvas) {
    fCtx.save()
    roundedRect(fCtx, px + 2, py + 2, pw - 4, ph - 4, 8)
    fCtx.clip()
    fCtx.filter = `brightness(${enhancements.brightness}%) contrast(${enhancements.contrast}%)`
    const scaleFactor = enhancements.scale / 100
    const scaledW = pw * scaleFactor
    const scaledH = ph * scaleFactor
    const offX = px + (pw - scaledW) / 2
    const offY = py + (ph - scaledH) / 2 + enhancements.offsetY
    fCtx.drawImage(photoCanvas, offX, offY, scaledW, scaledH)
    fCtx.restore()
  }

  // Front Details
  fCtx.fillStyle = '#64748b'
  fCtx.font = 'bold 14px sans-serif'
  fCtx.fillText('ID / CARD NUMBER:', 310, 135)
  fCtx.fillStyle = '#0f172a'
  fCtx.font = 'extrabold 28px monospace'
  fCtx.fillText(details.idNumber || 'XXXXXXXXXXXX', 310, 175)

  fCtx.fillStyle = '#64748b'
  fCtx.font = 'bold 14px sans-serif'
  fCtx.fillText('FULL NAME:', 310, 220)
  fCtx.fillStyle = '#0f172a'
  fCtx.font = 'bold 22px sans-serif'
  fCtx.fillText(details.name || 'Cardholder Name', 310, 250)

  fCtx.fillStyle = '#64748b'
  fCtx.font = 'bold 14px sans-serif'
  fCtx.fillText('DOB / जन्म तारीख:', 310, 300)
  fCtx.fillStyle = '#0f172a'
  fCtx.font = 'bold 18px sans-serif'
  fCtx.fillText(details.dob || '01/01/1995', 310, 330)

  fCtx.fillStyle = '#64748b'
  fCtx.font = 'bold 14px sans-serif'
  fCtx.fillText('GENDER / लिंग:', 580, 300)
  fCtx.fillStyle = '#0f172a'
  fCtx.font = 'bold 18px sans-serif'
  fCtx.fillText(details.gender || 'MALE / FEMALE', 580, 330)

  if (photoCanvas && enhancements.enableGhost) {
    fCtx.save()
    fCtx.globalAlpha = 0.35
    fCtx.filter = 'grayscale(100%) contrast(140%)'
    fCtx.drawImage(photoCanvas, CR80_WIDTH - 165, CR80_HEIGHT - 210, 115, 145)
    fCtx.restore()
  }

  fCtx.fillStyle = '#0f172a'
  fCtx.fillRect(0, CR80_HEIGHT - 50, CR80_WIDTH, 50)
  fCtx.fillStyle = '#ffffff'
  fCtx.font = 'bold 16px sans-serif'
  fCtx.textAlign = 'center'
  fCtx.fillText('OFFICIAL DIGITAL PVC CARD FORMAT', CR80_WIDTH / 2, CR80_HEIGHT - 18)
  fCtx.textAlign = 'left'

  fCtx.strokeStyle = '#cbd5e1'
  fCtx.lineWidth = 2
  roundedRect(fCtx, 1, 1, CR80_WIDTH - 2, CR80_HEIGHT - 2, CR80_CORNER_RADIUS)
  fCtx.stroke()
  fCtx.restore()

  // Back side
  backCanvas.width = CR80_WIDTH
  backCanvas.height = CR80_HEIGHT
  const bCtx = backCanvas.getContext('2d')
  if (!bCtx) return

  bCtx.clearRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  bCtx.save()
  bCtx.fillStyle = '#ffffff'
  bCtx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  drawGuillochePattern(bCtx, CR80_WIDTH, CR80_HEIGHT, 'rgba(16, 185, 129, 0.05)')

  bCtx.fillStyle = headerColor
  bCtx.fillRect(0, 0, CR80_WIDTH, 20)

  bCtx.fillStyle = '#475569'
  bCtx.font = 'bold 16px sans-serif'
  bCtx.fillText('PERMANENT ADDRESS / संपूर्ण पत्ता:', 50, 80)

  bCtx.fillStyle = '#0f172a'
  bCtx.font = 'bold 18px sans-serif'
  const lines = (details.address || 'Address line 1, Area, City, District, State - Pincode').split('\n')
  lines.forEach((line, i) => {
    bCtx.fillText(line, 50, 115 + i * 28)
  })

  if (details.qrDataUrl) {
    const qrImg = new Image()
    qrImg.onload = () => {
      const qrCtx = backCanvas.getContext('2d')
      qrCtx?.drawImage(qrImg, CR80_WIDTH - 320, 90, 270, 270)
    }
    qrImg.src = details.qrDataUrl
  }

  bCtx.strokeStyle = '#cbd5e1'
  bCtx.lineWidth = 2
  roundedRect(bCtx, 1, 1, CR80_WIDTH - 2, CR80_HEIGHT - 2, CR80_CORNER_RADIUS)
  bCtx.stroke()
  bCtx.restore()
}

/**
 * Renders Direct Front/Back Image Upload onto CR80 Canvases
 */
export function renderImagePvc(
  frontCanvas: HTMLCanvasElement,
  backCanvas: HTMLCanvasElement,
  frontImgCanvas: HTMLCanvasElement | null,
  backImgCanvas: HTMLCanvasElement | null,
  enhancements: PhotoEnhancements,
  label: string = 'CUSTOM PVC CARD'
) {
  const drawSide = (
    targetCanvas: HTMLCanvasElement,
    sourceCanvas: HTMLCanvasElement | null,
    sideLabel: string,
    applyTransform: boolean
  ) => {
    targetCanvas.width = CR80_WIDTH
    targetCanvas.height = CR80_HEIGHT
    const ctx = targetCanvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
    ctx.save()

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)

    if (sourceCanvas) {
      ctx.save()
      roundedRect(ctx, 0, 0, CR80_WIDTH, CR80_HEIGHT, CR80_CORNER_RADIUS)
      ctx.clip()
      ctx.filter = `brightness(${enhancements.brightness}%) contrast(${enhancements.contrast}%)`

      if (applyTransform) {
        const scaleFactor = enhancements.scale / 100
        const scaledW = CR80_WIDTH * scaleFactor
        const scaledH = CR80_HEIGHT * scaleFactor
        const offX = (CR80_WIDTH - scaledW) / 2
        const offY = (CR80_HEIGHT - scaledH) / 2 + enhancements.offsetY
        ctx.drawImage(sourceCanvas, offX, offY, scaledW, scaledH)
      } else {
        ctx.drawImage(sourceCanvas, 0, 0, CR80_WIDTH, CR80_HEIGHT)
      }
      ctx.restore()
    } else {
      ctx.fillStyle = '#f8fafc'
      ctx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
      ctx.fillStyle = '#64748b'
      ctx.font = 'bold 24px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`${label} — ${sideLabel}`, CR80_WIDTH / 2, CR80_HEIGHT / 2 - 12)
      ctx.font = '16px sans-serif'
      ctx.fillStyle = '#94a3b8'
      ctx.fillText(`Upload ${sideLabel.toLowerCase()} image`, CR80_WIDTH / 2, CR80_HEIGHT / 2 + 24)
      ctx.textAlign = 'left'
    }

    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 2
    roundedRect(ctx, 1, 1, CR80_WIDTH - 2, CR80_HEIGHT - 2, CR80_CORNER_RADIUS)
    ctx.stroke()
    ctx.restore()
  }

  drawSide(frontCanvas, frontImgCanvas, 'FRONT SIDE', true)
  drawSide(backCanvas, backImgCanvas, 'BACK SIDE', false)
}

/**
 * High-Resolution Master A4 Compositor (2480 x 3508 px at 300 DPI)
 * Fits 5 horizontal slots (10 sides total: 5 Front on left, 5 Back on right).
 * Empty slots are kept strictly blank white so UI placeholders/labels never appear in print or PDF output.
 */
export async function composeA4Sheet(
  a4Canvas: HTMLCanvasElement,
  queuedCards: (QueuedCard | null)[]
): Promise<void> {
  a4Canvas.width = A4_WIDTH
  a4Canvas.height = A4_HEIGHT
  const ctx = a4Canvas.getContext('2d')
  if (!ctx) return

  // 1. Clean pure white A4 background
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, A4_WIDTH, A4_HEIGHT)

  const ROW_START_Y = 140
  const ROW_GAP = 30
  const FRONT_X = 180
  const BACK_X = 1289
  const CARD_W = CR80_WIDTH   // 1011
  const CARD_H = CR80_HEIGHT  // 638

  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  }

  // 2. Render 5 fixed row slots (only filled slots are drawn; empty slots stay clean white)
  for (let i = 0; i < 5; i++) {
    const rowY = ROW_START_Y + i * (CARD_H + ROW_GAP)
    const card = queuedCards[i]

    if (card) {
      // Draw Front Card
      try {
        const frontImg = await loadImage(card.frontDataUrl)
        ctx.drawImage(frontImg, FRONT_X, rowY, CARD_W, CARD_H)
      } catch (err) {
        console.error('Failed to draw front card', err)
      }

      // Draw Back Card
      try {
        const backImg = await loadImage(card.backDataUrl)
        ctx.drawImage(backImg, BACK_X, rowY, CARD_W, CARD_H)
      } catch (err) {
        console.error('Failed to draw back card', err)
      }

      // Center Fold Line (Dashed between Front and Back)
      ctx.save()
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 1.5
      ctx.setLineDash([8, 8])
      const foldX = 1240
      ctx.beginPath()
      ctx.moveTo(foldX, rowY - 12)
      ctx.lineTo(foldX, rowY + CARD_H + 12)
      ctx.stroke()
      ctx.restore()

      // Cutting Guide Borders & Corner Crop Marks
      ctx.save()
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 1
      ctx.strokeRect(FRONT_X, rowY, CARD_W, CARD_H)
      ctx.strokeRect(BACK_X, rowY, CARD_W, CARD_H)

      drawCornerMarks(ctx, FRONT_X, rowY, CARD_W, CARD_H)
      drawCornerMarks(ctx, BACK_X, rowY, CARD_W, CARD_H)
      ctx.restore()
    }
  }
}

/**
 * Draws sharp corner crop marks for cutting precision
 */
function drawCornerMarks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number = 20
) {
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x - len, y); ctx.lineTo(x, y); ctx.lineTo(x, y - len)
  ctx.moveTo(x + w + len, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y - len)
  ctx.moveTo(x - len, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h + len)
  ctx.moveTo(x + w + len, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h + len)
  ctx.stroke()
}

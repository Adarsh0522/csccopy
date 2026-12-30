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

// Exact tested normalized crop coordinates for UIDAI Standard e-Aadhaar PDF
export const DEFAULT_AADHAAR_REGIONS: DefaultCropRegions = {
  frontCard: { x: 0.071, y: 0.716, w: 0.418, h: 0.187 },
  backCard: { x: 0.511, y: 0.716, w: 0.418, h: 0.187 },
  photo: { x: 0.117, y: 0.768, w: 0.087, h: 0.080 },
  frontDetails: { x: 0.213, y: 0.760, w: 0.220, h: 0.060 },
  backAddress: { x: 0.520, y: 0.760, w: 0.236, h: 0.113 },
  qrCode: { x: 0.754, y: 0.760, w: 0.160, h: 0.121 },
  cardNumber: { x: 0.140, y: 0.860, w: 0.210, h: 0.023 },
}

export interface PhotoEnhancements {
  brightness: number // 50 - 150, default 105
  contrast: number   // 50 - 150, default 110
  scale: number      // 80 - 140, default 100
  offsetY: number    // -50 to 50, default 0
  enableGhost: boolean
  enablePvcBg?: boolean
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
  slicedFrontTextDataUrl?: string | null
  slicedBackAddressDataUrl?: string | null
  slicedQrCodeDataUrl?: string | null
  slicedCardNumberDataUrl?: string | null
  extractedData?: AadhaarExtractedData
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
  enableGhost: true,
  enablePvcBg: true,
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
 * Draws Detailed Satyamev Jayate (Lion Capital Emblem) in Black Vector Paths
 */
export function drawSatyamevEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number = 55,
  h: number = 75
) {
  ctx.save()
  ctx.translate(x, y)
  const scaleX = w / 55
  const scaleY = h / 75
  ctx.scale(scaleX, scaleY)

  ctx.fillStyle = '#111827'
  ctx.strokeStyle = '#111827'

  // Center Lion Head & Mane
  ctx.beginPath()
  ctx.moveTo(27.5, 0)
  ctx.lineTo(33, 4); ctx.lineTo(34, 11); ctx.lineTo(38, 13); ctx.lineTo(34, 17); ctx.lineTo(35, 25); ctx.lineTo(31, 30); ctx.lineTo(27.5, 32)
  ctx.lineTo(24, 30); ctx.lineTo(20, 25); ctx.lineTo(21, 17); ctx.lineTo(17, 13); ctx.lineTo(21, 11); ctx.lineTo(22, 4)
  ctx.closePath()
  ctx.fill()

  // Left Lion Profile
  ctx.beginPath()
  ctx.moveTo(18, 9); ctx.lineTo(10, 7); ctx.lineTo(7, 12); ctx.lineTo(12, 15); ctx.lineTo(10, 23); ctx.lineTo(16, 28); ctx.lineTo(20, 23)
  ctx.closePath()
  ctx.fill()

  // Right Lion Profile
  ctx.beginPath()
  ctx.moveTo(37, 9); ctx.lineTo(45, 7); ctx.lineTo(48, 12); ctx.lineTo(43, 15); ctx.lineTo(45, 23); ctx.lineTo(39, 28); ctx.lineTo(35, 23)
  ctx.closePath()
  ctx.fill()

  // Abacus Drum (Horizontal platform)
  ctx.fillRect(8, 35, 39, 9)

  // Center Ashoka Chakra wheel on drum
  ctx.save()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(27.5, 39.5, 3.8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#111827'
  ctx.beginPath()
  ctx.arc(27.5, 39.5, 1.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Lower Bell / Lotus Base
  ctx.beginPath()
  ctx.moveTo(12, 44)
  ctx.quadraticCurveTo(8, 54, 6, 57)
  ctx.lineTo(49, 57)
  ctx.quadraticCurveTo(47, 54, 43, 44)
  ctx.closePath()
  ctx.fill()

  // Bottom pedestal step
  ctx.fillRect(4, 58, 47, 4)

  // Motto: "सत्यमेव जयते"
  ctx.font = 'bold 11px "Noto Sans Devanagari", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('सत्यमेव जयते', 27.5, 74)

  ctx.restore()
}

/**
 * Draws Official Aadhaar Sun/Fingerprint Logo with "आधार" / "AADHAAR" text
 */
export function drawAadhaarLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number = 115,
  _h: number = 80,
  isBack: boolean = false
) {
  ctx.save()
  ctx.translate(x, y)
  const scale = w / 115
  ctx.scale(scale, scale)

  const cx = 57.5
  const cy = 34

  // Sunburst Rays / Fingerprint Concentric Arcs
  const numRays = 18
  for (let i = 0; i < numRays; i++) {
    const angle = Math.PI + (i / (numRays - 1)) * Math.PI
    const isRed = i % 2 === 0
    ctx.strokeStyle = isRed ? '#d9251d' : '#f59e0b'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    const r1 = 12 + (i % 3) * 2
    const r2 = 28 + (i % 4) * 3
    ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1)
    ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2)
    ctx.stroke()
  }

  // Inner red sun circle
  ctx.fillStyle = '#d9251d'
  ctx.beginPath()
  ctx.arc(cx, cy, 9, 0, Math.PI * 2)
  ctx.fill()

  // Inner yellow center dot
  ctx.fillStyle = '#fef08a'
  ctx.beginPath()
  ctx.arc(cx, cy, 4, 0, Math.PI * 2)
  ctx.fill()

  // Bottom Text
  ctx.fillStyle = '#d9251d'
  if (isBack) {
    ctx.font = 'bold 15px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('AADHAAR', cx, 70)
  } else {
    ctx.font = 'bold 18px "Noto Sans Devanagari", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('आधार', cx, 70)
  }

  ctx.restore()
}

/**
 * Draws Metallic Hologram Badge Effect
 */
export function drawHologramBadge(ctx: CanvasRenderingContext2D, x: number, y: number, size: number = 115) {
  ctx.save()
  ctx.translate(x, y)

  const grad = ctx.createLinearGradient(0, 0, size, size)
  grad.addColorStop(0, 'rgba(226, 232, 240, 0.75)')
  grad.addColorStop(0.25, 'rgba(186, 230, 253, 0.65)')
  grad.addColorStop(0.5, 'rgba(254, 240, 138, 0.65)')
  grad.addColorStop(0.75, 'rgba(251, 207, 232, 0.65)')
  grad.addColorStop(1, 'rgba(167, 243, 208, 0.75)')

  roundedRect(ctx, 0, 0, size, size, 16)
  ctx.fillStyle = grad
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Inner emblem silhouette
  ctx.save()
  ctx.globalAlpha = 0.5
  drawSatyamevEmblem(ctx, size / 2 - 18, size / 2 - 25, 36, 48)
  ctx.restore()

  // Shimmer circle
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size * 0.38, 0, Math.PI * 2)
  ctx.stroke()

  ctx.restore()
}

/**
 * Footer Icons for Back Card
 */
function drawTelephoneIcon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = '#1f2937'
  ctx.beginPath()
  ctx.moveTo(3, 4)
  ctx.quadraticCurveTo(10, 0, 17, 4)
  ctx.lineTo(19, 8)
  ctx.lineTo(15, 10)
  ctx.lineTo(13, 7)
  ctx.quadraticCurveTo(10, 7, 7, 11)
  ctx.quadraticCurveTo(10, 15, 12, 16)
  ctx.lineTo(14, 14)
  ctx.lineTo(17, 17)
  ctx.lineTo(14, 20)
  ctx.quadraticCurveTo(7, 19, 2, 12)
  ctx.quadraticCurveTo(0, 7, 3, 4)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawMailIcon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2
  ctx.strokeRect(0, 3, 20, 14)
  ctx.beginPath()
  ctx.moveTo(0, 3)
  ctx.lineTo(10, 11)
  ctx.lineTo(20, 3)
  ctx.stroke()
  ctx.restore()
}

function drawGlobeIcon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = '#1f2937'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(10, 10, 8.5, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(1.5, 10)
  ctx.lineTo(18.5, 10)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(10, 10, 4.2, 8.5, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/**
 * Helper to draw rounded pill bar with centered text
 */
function drawPillBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fillColor: string,
  text: string,
  font: string,
  textColor: string = '#111827'
) {
  ctx.save()
  ctx.fillStyle = fillColor
  roundedRect(ctx, x, y, w, h, h / 2)
  ctx.fill()

  ctx.fillStyle = textColor
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x + w / 2, y + h / 2)
  ctx.restore()
}

/**
 * Detects subtle vertical shift in e-Aadhaar PDF layout using the horizontal red divider line
 * so official Front/Back card bounds snap cleanly even when page margins vary slightly.
 */
export function detectAadhaarCropRegions(sourceCanvas: HTMLCanvasElement): DefaultCropRegions {
  const base = DEFAULT_AADHAAR_REGIONS
  const ctx = sourceCanvas.getContext('2d')
  if (!ctx) return base

  const w = sourceCanvas.width
  const h = sourceCanvas.height
  const startY = Math.floor(h * 0.82)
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
      const expectedRedY = 0.8824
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
    // Fallback cleanly to defaults
  }

  return base
}

// Optional static template background & fallback asset caches
let templateProbeStarted = false
let cachedFrontTemplateBg: HTMLImageElement | null = null
let cachedBackTemplateBg: HTMLImageElement | null = null
let cachedFallbackEmblem: HTMLImageElement | null = null
let cachedFallbackFrontLogo: HTMLImageElement | null = null
let cachedFallbackBackLogo: HTMLImageElement | null = null
let cachedFallbackTricolor: HTMLImageElement | null = null

export function loadAadhaarTemplateBackgrounds(onLoaded?: () => void) {
  if (typeof window === 'undefined' || templateProbeStarted) return
  templateProbeStarted = true

  const probe = (src: string, assign: (img: HTMLImageElement) => void) => {
    const img = new Image()
    img.onload = () => {
      assign(img)
      onLoaded?.()
    }
    img.onerror = () => {
      // Fallback automatically to procedural texture / PDF crop
    }
    img.src = src
  }

  probe('/templates/aadhaar-pvc-front.png', (img) => {
    cachedFrontTemplateBg = img
  })
  probe('/templates/aadhaar-pvc-back.png', (img) => {
    cachedBackTemplateBg = img
  })
  probe('/assets/aadhaar/emblem.png', (img) => {
    cachedFallbackEmblem = img
  })
  probe('/assets/aadhaar/uidai-front.png', (img) => {
    cachedFallbackFrontLogo = img
  })
  probe('/assets/aadhaar/uidai-back.png', (img) => {
    cachedFallbackBackLogo = img
  })
  probe('/assets/aadhaar/tricolor-brush.png', (img) => {
    cachedFallbackTricolor = img
  })
}

/**
 * Layer 1 Helper: Reference-matched Peach-to-White-to-Mint PVC Pastel Guilloche Base
 * with subtle multi-ring circular mandala/guilloche security pattern across middle-right.
 */
export function drawAadhaarPvcBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  side: 'front' | 'back',
  customBgImage?: HTMLImageElement | null
) {
  ctx.save()

  const templateImg =
    customBgImage ?? (side === 'front' ? cachedFrontTemplateBg : cachedBackTemplateBg)

  if (templateImg && templateImg.complete && templateImg.naturalWidth > 0) {
    ctx.drawImage(templateImg, 0, 0, width, height)
    ctx.restore()
    return
  }

  // 1. Reference-matched soft pastel vertical/diagonal PVC gradient:
  // Warm peach-cream/saffron (#FCE7D2) at top -> clean ivory white (#FCFDFE) middle -> pale mint-green (#DFF3E4) bottom
  const baseGrad = ctx.createLinearGradient(0, 0, width * 0.15, height)
  baseGrad.addColorStop(0, 'rgba(252, 231, 210, 0.72)')    // #FCE7D2 warm peach-saffron top
  baseGrad.addColorStop(0.28, 'rgba(253, 244, 234, 0.55)')
  baseGrad.addColorStop(0.48, '#FCFDFE')                    // clean luminous center
  baseGrad.addColorStop(0.72, 'rgba(235, 248, 239, 0.65)')
  baseGrad.addColorStop(1, 'rgba(211, 239, 218, 0.78)')     // #DFF3E4 pale mint-green bottom
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, width, height)

  // 2. Subtle multi-ring circular guilloche / mandala wave security pattern in middle-right region (0.08 - 0.11 opacity)
  ctx.save()
  const cx = side === 'front' ? width * 0.62 : width * 0.44
  const cy = height * 0.54
  ctx.translate(cx, cy)

  // Concentric scalloped mandala rings
  const ringRadii = [54, 88, 126, 166, 206]
  ringRadii.forEach((radius, rIdx) => {
    ctx.strokeStyle =
      rIdx % 2 === 0 ? 'rgba(100, 116, 139, 0.095)' : 'rgba(14, 165, 233, 0.085)'
    ctx.lineWidth = 1.05
    ctx.beginPath()
    const lobes = 24 + rIdx * 6
    const amp = 7 + rIdx * 1.8
    for (let i = 0; i <= 360; i += 2) {
      const rad = (i * Math.PI) / 180
      const rr = radius + Math.sin(rad * lobes) * amp
      const px = Math.cos(rad) * rr
      const py = Math.sin(rad) * rr
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.stroke()
  })

  // Inner spirograph petal loops
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.07)'
  ctx.lineWidth = 0.9
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2
    ctx.beginPath()
    ctx.ellipse(
      Math.cos(a) * 84,
      Math.sin(a) * 84,
      62,
      24,
      a,
      0,
      Math.PI * 2
    )
    ctx.stroke()
  }
  ctx.restore()

  // 3. Subtle horizontal/curved fine guilloche wave shimmer across card
  ctx.save()
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.075)'
  ctx.lineWidth = 0.85
  for (let y = 12; y < height; y += 22) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    for (let x = 0; x <= width; x += 24) {
      const wy = y + Math.sin(x * 0.014 + y * 0.02) * 7
      ctx.lineTo(x, wy)
    }
    ctx.stroke()
  }
  ctx.restore()

  ctx.restore()
}

/**
 * Draws repeating micro-text security band cleanly above the bottom divider
 */
function drawMicroSecurityBand(ctx: CanvasRenderingContext2D, y: number, width: number) {
  ctx.save()
  ctx.fillStyle = 'rgba(71, 85, 105, 0.36)'
  ctx.font = 'bold 6.5px Arial, sans-serif'
  const pattern = 'UIDAI • AADHAAR • GOVERNMENT OF INDIA • SECURE PVC • '
  const textW = ctx.measureText(pattern).width || 200
  for (let x = 20; x < width - 20; x += textW) {
    ctx.fillText(pattern, x, y)
  }
  ctx.restore()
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

  // Soft feathered alpha mask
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
  ctx.globalAlpha = 0.42
  ctx.drawImage(ghostCanvas, x, y, w, h)
  ctx.restore()
}

/**
 * 3-LAYER COMPOSITED UIDAI PHYSICAL PVC AADHAAR CARD RENDERER (1011 x 638 px)
 * Layer 1: Reference-matched Peach-to-White-to-Mint PVC Pastel Guilloche Base
 * Layer 2: Multiply-blended authentic official e-Aadhaar PDF Front & Back crops
 *          (preserves genuine Ashoka Stambh, watercolour tricolour brushstroke header,
 *           UIDAI sun logo, official fonts, QR code, and bottom tagline)
 * Layer 3: Clean source-over Portrait Photo (with user tuning), crisp QR quiet-zone,
 *          and compact upper-right Ghost Portrait (no awkward square hologram box)
 */
export function renderAadhaarPvc(
  frontCanvas: HTMLCanvasElement,
  backCanvas: HTMLCanvasElement,
  slicedPhoto: HTMLCanvasElement | null,
  slicedFrontText: HTMLCanvasElement | null,
  slicedBackAddress: HTMLCanvasElement | null,
  slicedQrCode: HTMLCanvasElement | null,
  slicedCardNumber: HTMLCanvasElement | null,
  enhancements: PhotoEnhancements,
  extractedData?: AadhaarExtractedData,
  slicedFrontCard?: HTMLCanvasElement | null,
  slicedBackCard?: HTMLCanvasElement | null,
  cropRegions?: DefaultCropRegions
) {
  const aadhaarNumber = extractedData?.aadhaarNumber
  const printDate = extractedData?.printDate || new Date().toLocaleDateString('en-GB')
  const usePvcBg = enhancements.enablePvcBg !== false
  const regions = cropRegions || DEFAULT_AADHAAR_REGIONS

  // Helper to compute card-relative coordinates from normalized page regions
  const relBox = (inner: CropRegion, outer: CropRegion) => ({
    x: ((inner.x - outer.x) / outer.w) * CR80_WIDTH,
    y: ((inner.y - outer.y) / outer.h) * CR80_HEIGHT,
    w: (inner.w / outer.w) * CR80_WIDTH,
    h: (inner.h / outer.h) * CR80_HEIGHT,
  })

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

  // --- LAYER 1: Authentic PVC Base Background Texture ---
  if (usePvcBg) {
    drawAadhaarPvcBackground(fCtx, CR80_WIDTH, CR80_HEIGHT, 'front')
  } else {
    fCtx.fillStyle = '#ffffff'
    fCtx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  }

  if (slicedFrontCard) {
    // --- LAYER 2: Multiply-Blended Authentic Official e-Aadhaar Front Crop ---
    // Inset source by 4px to strip PDF cut border and reserve clean bottom margin
    const srcPadX = Math.max(2, Math.floor(slicedFrontCard.width * 0.005))
    const srcPadY = Math.max(2, Math.floor(slicedFrontCard.height * 0.006))
    const dstPadX = 8
    const dstPadY = 8

    fCtx.save()
    fCtx.globalCompositeOperation = usePvcBg ? 'multiply' : 'source-over'
    fCtx.imageSmoothingEnabled = true
    fCtx.imageSmoothingQuality = 'high'
    fCtx.drawImage(
      slicedFrontCard,
      srcPadX,
      srcPadY,
      slicedFrontCard.width - srcPadX * 2,
      slicedFrontCard.height - srcPadY * 2,
      dstPadX,
      dstPadY,
      CR80_WIDTH - dstPadX * 2,
      CR80_HEIGHT - dstPadY * 2
    )
    fCtx.globalCompositeOperation = 'source-over'
    fCtx.restore()

    // --- LAYER 3: Clean Photo Restoration & Upper-Right Ghost Portrait ---
    const pBox = relBox(regions.photo, regions.frontCard)
    const photoX = dstPadX + (pBox.x / CR80_WIDTH) * (CR80_WIDTH - dstPadX * 2)
    const photoY = dstPadY + (pBox.y / CR80_HEIGHT) * (CR80_HEIGHT - dstPadY * 2)
    const photoW = (pBox.w / CR80_WIDTH) * (CR80_WIDTH - dstPadX * 2)
    const photoH = (pBox.h / CR80_HEIGHT) * (CR80_HEIGHT - dstPadY * 2)

    if (slicedPhoto) {
      fCtx.save()
      fCtx.fillStyle = '#ffffff'
      roundedRect(fCtx, photoX - 2, photoY - 2, photoW + 4, photoH + 4, 6)
      fCtx.fill()

      roundedRect(fCtx, photoX, photoY, photoW, photoH, 4)
      fCtx.clip()

      fCtx.filter = `brightness(${enhancements.brightness}%) contrast(${enhancements.contrast}%)`
      const scaleFactor = enhancements.scale / 100
      const scaledW = photoW * scaleFactor
      const scaledH = photoH * scaleFactor
      const offX = photoX + (photoW - scaledW) / 2
      const offY = photoY + (photoH - scaledH) / 2 + enhancements.offsetY

      fCtx.drawImage(slicedPhoto, offX, offY, scaledW, scaledH)
      fCtx.restore()
    }

    if (enhancements.enableGhost) {
      // Compact semi-transparent ghost portrait neatly in upper-right empty space
      if (slicedPhoto) {
        const ghostW = 92
        const ghostH = 112
        const ghostX = CR80_WIDTH - ghostW - 76
        const ghostY = Math.max(158, photoY + 6)
        drawFeatheredGhostPhoto(fCtx, slicedPhoto, ghostX, ghostY, ghostW, ghostH)
      }
      drawMicroSecurityBand(fCtx, CR80_HEIGHT - 84, CR80_WIDTH)
    }
  } else {
    // --- FALLBACK RENDER (Custom/Manual mode without PDF) ---
    // Uses optional /assets/aadhaar/*.png assets or clean minimalist layout (no crude vector blobs)
    fCtx.save()
    fCtx.globalCompositeOperation = usePvcBg ? 'multiply' : 'source-over'

    if (cachedFallbackEmblem?.complete && cachedFallbackEmblem.naturalWidth > 0) {
      fCtx.drawImage(cachedFallbackEmblem, 52, 24, 64, 82)
    }
    if (cachedFallbackTricolor?.complete && cachedFallbackTricolor.naturalWidth > 0) {
      fCtx.drawImage(cachedFallbackTricolor, 180, 28, 560, 74)
    } else {
      fCtx.fillStyle = '#1f2937'
      fCtx.font = 'bold 22px "Noto Sans Devanagari", Arial, sans-serif'
      fCtx.textAlign = 'center'
      fCtx.fillText('भारत सरकार  |  GOVERNMENT OF INDIA', CR80_WIDTH / 2, 68)
      fCtx.textAlign = 'left'
    }
    if (cachedFallbackFrontLogo?.complete && cachedFallbackFrontLogo.naturalWidth > 0) {
      fCtx.drawImage(cachedFallbackFrontLogo, 820, 24, 125, 86)
    }

    if (slicedFrontText) {
      fCtx.drawImage(slicedFrontText, 315, 145, 460, 195)
    }

    if (aadhaarNumber) {
      fCtx.font = 'bold 44px Arial, sans-serif'
      fCtx.fillStyle = '#1f2937'
      fCtx.textAlign = 'center'
      fCtx.fillText(aadhaarNumber, 505, 520)
      fCtx.textAlign = 'left'
    } else if (slicedCardNumber) {
      fCtx.drawImage(slicedCardNumber, 345, 488, 320, 44)
    }

    fCtx.fillStyle = '#d9251d'
    fCtx.fillRect(16, 554, CR80_WIDTH - 32, 3)

    fCtx.font = 'bold 32px "Noto Sans Devanagari", Arial, sans-serif'
    const wPart1 = fCtx.measureText('मेरा ').width
    const wPart2 = fCtx.measureText('आधार').width
    const wPart3 = fCtx.measureText(', मेरी पहचान').width
    const totalSloganW = wPart1 + wPart2 + wPart3
    const sloganStartX = 505 - totalSloganW / 2
    const sloganY = 602

    fCtx.fillStyle = '#111827'
    fCtx.fillText('मेरा ', sloganStartX, sloganY)
    fCtx.fillStyle = '#d9251d'
    fCtx.fillText('आधार', sloganStartX + wPart1, sloganY)
    fCtx.fillStyle = '#111827'
    fCtx.fillText(', मेरी पहचान', sloganStartX + wPart1 + wPart2, sloganY)

    fCtx.globalCompositeOperation = 'source-over'
    fCtx.restore()

    // Fallback Photo Box
    const photoX = 88
    const photoY = 148
    const photoW = 205
    const photoH = 250
    fCtx.fillStyle = '#f8fafc'
    fCtx.strokeStyle = '#cbd5e1'
    fCtx.lineWidth = 2
    roundedRect(fCtx, photoX, photoY, photoW, photoH, 8)
    fCtx.fill()
    fCtx.stroke()

    if (slicedPhoto) {
      fCtx.save()
      roundedRect(fCtx, photoX + 2, photoY + 2, photoW - 4, photoH - 4, 6)
      fCtx.clip()
      fCtx.filter = `brightness(${enhancements.brightness}%) contrast(${enhancements.contrast}%)`
      const scaleFactor = enhancements.scale / 100
      const scaledW = photoW * scaleFactor
      const scaledH = photoH * scaleFactor
      const offX = photoX + (photoW - scaledW) / 2
      const offY = photoY + (photoH - scaledH) / 2 + enhancements.offsetY
      fCtx.drawImage(slicedPhoto, offX, offY, scaledW, scaledH)
      fCtx.restore()

      if (enhancements.enableGhost) {
        drawFeatheredGhostPhoto(fCtx, slicedPhoto, CR80_WIDTH - 168, photoY + 6, 92, 112)
      }
    }
  }

  // Crisp CR80 outer border
  fCtx.strokeStyle = '#cbd5e1'
  fCtx.lineWidth = 2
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

  // --- LAYER 1: Authentic PVC Base Background Texture ---
  if (usePvcBg) {
    drawAadhaarPvcBackground(bCtx, CR80_WIDTH, CR80_HEIGHT, 'back')
  } else {
    bCtx.fillStyle = '#ffffff'
    bCtx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  }

  if (slicedBackCard) {
    // --- LAYER 2: Multiply-Blended Authentic Official e-Aadhaar Back Crop ---
    const srcPadX = Math.max(2, Math.floor(slicedBackCard.width * 0.005))
    const srcPadY = Math.max(2, Math.floor(slicedBackCard.height * 0.006))
    const dstPadX = 8
    const dstPadY = 8

    bCtx.save()
    bCtx.globalCompositeOperation = usePvcBg ? 'multiply' : 'source-over'
    bCtx.imageSmoothingEnabled = true
    bCtx.imageSmoothingQuality = 'high'
    bCtx.drawImage(
      slicedBackCard,
      srcPadX,
      srcPadY,
      slicedBackCard.width - srcPadX * 2,
      slicedBackCard.height - srcPadY * 2,
      dstPadX,
      dstPadY,
      CR80_WIDTH - dstPadX * 2,
      CR80_HEIGHT - dstPadY * 2
    )
    bCtx.globalCompositeOperation = 'source-over'
    bCtx.restore()

    // --- LAYER 3: Clean Scannable QR Code Quiet-Zone Restoration ---
    const qBox = relBox(regions.qrCode, regions.backCard)
    const qrX = dstPadX + (qBox.x / CR80_WIDTH) * (CR80_WIDTH - dstPadX * 2)
    const qrY = dstPadY + (qBox.y / CR80_HEIGHT) * (CR80_HEIGHT - dstPadY * 2)
    const qrW = (qBox.w / CR80_WIDTH) * (CR80_WIDTH - dstPadX * 2)
    const qrH = (qBox.h / CR80_HEIGHT) * (CR80_HEIGHT - dstPadY * 2)

    if (slicedQrCode) {
      bCtx.save()
      bCtx.fillStyle = '#ffffff'
      bCtx.fillRect(qrX - 6, qrY - 6, qrW + 12, qrH + 12)
      bCtx.imageSmoothingEnabled = false
      bCtx.drawImage(slicedQrCode, qrX, qrY, qrW, qrH)
      bCtx.restore()
    }

    if (enhancements.enableGhost) {
      drawMicroSecurityBand(bCtx, CR80_HEIGHT - 84, CR80_WIDTH)
    }
  } else {
    // --- FALLBACK BACK RENDER (when no PDF is loaded yet) ---
    bCtx.save()
    bCtx.globalCompositeOperation = usePvcBg ? 'multiply' : 'source-over'

    if (cachedFallbackEmblem?.complete && cachedFallbackEmblem.naturalWidth > 0) {
      bCtx.drawImage(cachedFallbackEmblem, 52, 24, 64, 82)
    }
    if (cachedFallbackBackLogo?.complete && cachedFallbackBackLogo.naturalWidth > 0) {
      bCtx.drawImage(cachedFallbackBackLogo, 820, 24, 125, 86)
    }

    bCtx.save()
    bCtx.translate(38, 280)
    bCtx.rotate(-Math.PI / 2)
    bCtx.font = 'bold 16px Arial, sans-serif'
    bCtx.fillStyle = '#374151'
    bCtx.fillText(`Details as on: ${printDate}`, 0, 0)
    bCtx.restore()

    if (slicedBackAddress) {
      bCtx.drawImage(slicedBackAddress, 70, 140, 500, 310)
    } else {
      bCtx.fillStyle = '#64748b'
      bCtx.font = 'italic 16px sans-serif'
      bCtx.fillText('Address block will appear here...', 80, 200)
    }

    if (aadhaarNumber) {
      bCtx.font = 'bold 42px Arial, sans-serif'
      bCtx.fillStyle = '#1f2937'
      bCtx.textAlign = 'center'
      bCtx.fillText(aadhaarNumber, 340, 520)
      bCtx.textAlign = 'left'
    } else if (slicedCardNumber) {
      bCtx.drawImage(slicedCardNumber, 180, 488, 320, 44)
    }

    bCtx.fillStyle = '#d9251d'
    bCtx.fillRect(16, 554, CR80_WIDTH - 32, 3)

    bCtx.font = 'bold 21px Arial, sans-serif'
    bCtx.fillStyle = '#1f2937'
    drawTelephoneIcon(bCtx, 160, 584)
    bCtx.fillText('1947', 190, 602)

    drawMailIcon(bCtx, 465, 585)
    bCtx.fillText('help@uidai.gov.in', 495, 602)

    drawGlobeIcon(bCtx, 800, 584)
    bCtx.fillText('www.uidai.gov.in', 830, 602)

    bCtx.globalCompositeOperation = 'source-over'
    bCtx.restore()

    // Fallback QR Quiet Zone
    bCtx.fillStyle = '#ffffff'
    bCtx.strokeStyle = '#e2e8f0'
    bCtx.lineWidth = 2
    bCtx.fillRect(612, 132, 360, 360)
    bCtx.strokeRect(612, 132, 360, 360)

    if (slicedQrCode) {
      bCtx.save()
      bCtx.imageSmoothingEnabled = false
      bCtx.drawImage(slicedQrCode, 620, 140, 344, 344)
      bCtx.restore()
    } else {
      bCtx.fillStyle = '#94a3b8'
      bCtx.font = 'bold 15px sans-serif'
      bCtx.textAlign = 'center'
      bCtx.fillText('QR Code Area', 792, 312)
      bCtx.textAlign = 'left'
    }
  }

  // Outer border
  bCtx.strokeStyle = '#cbd5e1'
  bCtx.lineWidth = 2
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

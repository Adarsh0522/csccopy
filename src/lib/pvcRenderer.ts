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
  slicedPhotoDataUrl?: string | null
  slicedQrCodeDataUrl?: string | null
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
  regionalName?: string
  englishName?: string
  dob?: string
  gender?: string
  aadhaarNumber?: string
  vid?: string
  issueDate?: string
  printDate?: string
  regionalAddress?: string
  englishAddress?: string
  tagline?: string
}

export interface CustomAadhaarTemplates {
  frontTemplateImg?: HTMLImageElement | null
  backTemplateImg?: HTMLImageElement | null
  templateIncludesHeaderFooter?: boolean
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
 * Draws Official Aadhaar Fingerprint + Sunburst Logo with "आधार" / "AADHAAR" text
 */
export function drawAadhaarLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number = 118,
  h: number = 84,
  isBack: boolean = false
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(w / 118, h / 84)

  const cx = 59
  const cy = 44

  // Golden sun petals crowning the fingerprint arch
  const sunPetals = 7
  for (let i = 0; i < sunPetals; i++) {
    const angle = Math.PI + (i / (sunPetals - 1)) * Math.PI
    const px = cx + Math.cos(angle) * 34
    const py = cy + Math.sin(angle) * 34
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(angle + Math.PI / 2)
    ctx.fillStyle = '#F59E0B'
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.quadraticCurveTo(6, -2, 4, 4)
    ctx.lineTo(-4, 4)
    ctx.quadraticCurveTo(-6, -2, 0, -10)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  // Concentric curved red fingerprint ridges
  ctx.strokeStyle = '#C81E1E'
  ctx.lineCap = 'round'
  const arcs: Array<{ r: number; start: number; end: number; lw: number }> = [
    { r: 28, start: Math.PI * 1.06, end: Math.PI * 1.94, lw: 3.0 },
    { r: 22, start: Math.PI * 1.02, end: Math.PI * 1.72, lw: 2.8 },
    { r: 22, start: Math.PI * 1.80, end: Math.PI * 1.98, lw: 2.8 },
    { r: 16, start: Math.PI * 1.08, end: Math.PI * 1.90, lw: 2.7 },
    { r: 10, start: Math.PI * 1.04, end: Math.PI * 1.85, lw: 2.6 },
    { r: 4.5, start: Math.PI * 1.1, end: Math.PI * 1.95, lw: 2.5 },
  ]
  for (const a of arcs) {
    ctx.lineWidth = a.lw
    ctx.beginPath()
    ctx.arc(cx, cy, a.r, a.start, a.end)
    ctx.stroke()
  }

  // Clean UIDAI wordmark below fingerprint
  ctx.fillStyle = '#C81E1E'
  ctx.textAlign = 'center'
  if (isBack) {
    ctx.font = '800 15px Inter, Arial, sans-serif'
    ctx.fillText('AADHAAR', cx, 74)
  } else {
    ctx.font = '800 19px "Noto Sans Devanagari", Arial, sans-serif'
    ctx.fillText('आधार', cx, 75)
  }

  ctx.restore()
}

/**
 * Draws organic tapered watercolour brushstroke saffron & green tricolour header
 * (never uses flat solid fillRect pill boxes)
 */
function drawWatercolorTricolorHeader(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  topText: string,
  bottomText: string,
  topFont: string,
  bottomFont: string
) {
  const drawBrushStroke = (
    sy: number,
    h: number,
    baseColor: string,
    lightColor: string
  ) => {
    ctx.save()
    const grad = ctx.createLinearGradient(x, sy, x + w, sy)
    grad.addColorStop(0, lightColor)
    grad.addColorStop(0.14, baseColor)
    grad.addColorStop(0.84, baseColor)
    grad.addColorStop(1, 'rgba(255,255,255,0)')

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(x + 8, sy + 2)
    ctx.quadraticCurveTo(x + w * 0.45, sy - 2, x + w - 26, sy + 4)
    ctx.quadraticCurveTo(x + w, sy + h * 0.45, x + w - 18, sy + h - 3)
    ctx.quadraticCurveTo(x + w * 0.45, sy + h + 2, x + 6, sy + h - 2)
    ctx.quadraticCurveTo(x - 6, sy + h * 0.5, x + 8, sy + 2)
    ctx.closePath()
    ctx.fill()

    // Fine dry-brush feathered tail streaks on right edge
    ctx.strokeStyle = baseColor
    ctx.globalAlpha = 0.55
    ctx.lineWidth = 2.2
    for (let i = 0; i < 4; i++) {
      const ly = sy + 6 + i * ((h - 10) / 3)
      ctx.beginPath()
      ctx.moveTo(x + w - 42, ly)
      ctx.quadraticCurveTo(x + w - 14, ly + (i % 2 === 0 ? -1.5 : 1.5), x + w + 16 - i * 5, ly)
      ctx.stroke()
    }
    ctx.restore()
  }

  // Top Saffron Brushstroke
  drawBrushStroke(y, 33, '#F48224', 'rgba(244, 130, 36, 0.72)')
  ctx.save()
  ctx.fillStyle = '#111827'
  ctx.font = topFont
  ctx.textBaseline = 'middle'
  ctx.fillText(topText, x + 48, y + 17)
  ctx.restore()

  // Bottom Green Brushstroke
  drawBrushStroke(y + 37, 33, '#2D9E38', 'rgba(45, 158, 56, 0.72)')
  ctx.save()
  ctx.fillStyle = '#111827'
  ctx.font = bottomFont
  ctx.textBaseline = 'middle'
  ctx.fillText(bottomText, x + 48, y + 54)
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
 * Wraps long regional or English address text cleanly within maxWidth
 */
function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const cleaned = text.replace(/\r?\n/g, ' \n ').trim()
  if (!cleaned) return []

  const paragraphs = cleaned.split('\n')
  const allLines: string[] = []

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) continue
    let currentLine = words[0]
    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate
      } else {
        allLines.push(currentLine)
        currentLine = words[i]
      }
    }
    allLines.push(currentLine)
  }

  return allLines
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
  probe('/assets/aadhaar/ashoka-emblem.png', (img) => {
    cachedFallbackEmblem = img
  })
  probe('/assets/aadhaar/uidai-logo-front.png', (img) => {
    cachedFallbackFrontLogo = img
  })
  probe('/assets/aadhaar/uidai-logo-back.png', (img) => {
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
 * TEMPLATE-FIRST REBUILD ENGINE: UIDAI PHYSICAL PVC AADHAAR CARD RENDERER (1011 x 638 px)
 * Rebuilds Front & Back fresh on real blank PVC templates (/public/templates/aadhaar-pvc-*.png,
 * custom uploaded templates, or authentic peach-to-mint pastel guilloche + /assets/aadhaar/*.png).
 * Uses ONLY extracted text data, portrait photo, and QR code from the unlocked e-Aadhaar PDF.
 */
export function renderAadhaarPvc(
  frontCanvas: HTMLCanvasElement,
  backCanvas: HTMLCanvasElement,
  slicedPhoto: HTMLCanvasElement | null,
  slicedQrCode: HTMLCanvasElement | null,
  enhancements: PhotoEnhancements,
  extractedData?: AadhaarExtractedData,
  customTemplates?: CustomAadhaarTemplates
) {
  const aadhaarNumber = extractedData?.aadhaarNumber || 'XXXX XXXX XXXX'
  const vid = extractedData?.vid
  const issueDate = extractedData?.issueDate || '01/01/2024'
  const printDate = extractedData?.printDate || new Date().toLocaleDateString('en-GB')
  const regionalName = extractedData?.regionalName || ''
  const englishName = extractedData?.englishName || ''
  const dob = extractedData?.dob || ''
  const gender = extractedData?.gender || ''
  const regionalAddress = extractedData?.regionalAddress || ''
  const englishAddress = extractedData?.englishAddress || ''
  const tagline = extractedData?.tagline || 'मेरा आधार, मेरी पहचान'
  const usePvcBg = enhancements.enablePvcBg !== false

  const activeFrontTemplate =
    customTemplates?.frontTemplateImg ?? cachedFrontTemplateBg
  const activeBackTemplate =
    customTemplates?.backTemplateImg ?? cachedBackTemplateBg
  const hasFrontTemplate = Boolean(
    activeFrontTemplate &&
      activeFrontTemplate.complete &&
      activeFrontTemplate.naturalWidth > 0
  )
  const hasBackTemplate = Boolean(
    activeBackTemplate &&
      activeBackTemplate.complete &&
      activeBackTemplate.naturalWidth > 0
  )
  const skipHeaderFooterOnTemplate =
    customTemplates?.templateIncludesHeaderFooter !== false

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

  // 1. Blank PVC Template / Pastel Guilloche Base
  if (hasFrontTemplate && activeFrontTemplate) {
    fCtx.drawImage(activeFrontTemplate, 0, 0, CR80_WIDTH, CR80_HEIGHT)
  } else if (usePvcBg) {
    drawAadhaarPvcBackground(fCtx, CR80_WIDTH, CR80_HEIGHT, 'front')
  } else {
    fCtx.fillStyle = '#FFFFFF'
    fCtx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  }

  // 2. Top Header & Bottom Divider/Tagline (drawn when no full blank template already provides them)
  if (!hasFrontTemplate || !skipHeaderFooterOnTemplate) {
    if (cachedFallbackEmblem?.complete && cachedFallbackEmblem.naturalWidth > 0) {
      fCtx.drawImage(cachedFallbackEmblem, 54, 20, 62, 82)
    } else {
      drawSatyamevEmblem(fCtx, 54, 22, 54, 74)
    }

    if (cachedFallbackTricolor?.complete && cachedFallbackTricolor.naturalWidth > 0) {
      fCtx.drawImage(cachedFallbackTricolor, 160, 26, 600, 74)
    } else {
      drawWatercolorTricolorHeader(
        fCtx,
        165,
        24,
        595,
        'भारत सरकार',
        'Government of India',
        '700 25px "Noto Sans Devanagari", Arial, sans-serif',
        '700 23px Inter, Arial, sans-serif'
      )
    }

    if (cachedFallbackFrontLogo?.complete && cachedFallbackFrontLogo.naturalWidth > 0) {
      fCtx.drawImage(cachedFallbackFrontLogo, 824, 22, 122, 84)
    } else {
      drawAadhaarLogo(fCtx, 826, 20, 120, 84, false)
    }

    // Bottom red divider + tagline
    fCtx.fillStyle = '#D9251D'
    fCtx.fillRect(0, 556, CR80_WIDTH, 2.5)

    fCtx.save()
    fCtx.font = '700 32px "Noto Sans Devanagari", Arial, sans-serif'
    const accentWord = tagline.includes('आधार') ? 'आधार' : ''
    if (accentWord) {
      const [before, ...rest] = tagline.split(accentWord)
      const after = rest.join(accentWord)
      const w1 = fCtx.measureText(before).width
      const w2 = fCtx.measureText(accentWord).width
      const w3 = fCtx.measureText(after).width
      const startX = CR80_WIDTH / 2 - (w1 + w2 + w3) / 2
      fCtx.fillStyle = '#111827'
      fCtx.fillText(before, startX, 602)
      fCtx.fillStyle = '#D9251D'
      fCtx.fillText(accentWord, startX + w1, 602)
      fCtx.fillStyle = '#111827'
      fCtx.fillText(after, startX + w1 + w2, 602)
    } else {
      fCtx.fillStyle = '#111827'
      fCtx.textAlign = 'center'
      fCtx.fillText(tagline, CR80_WIDTH / 2, 602)
      fCtx.textAlign = 'left'
    }
    fCtx.restore()
  }

  // 3. Vertical Left Margin: Issue Date
  fCtx.save()
  fCtx.translate(42, 336)
  fCtx.rotate(-Math.PI / 2)
  fCtx.font = '600 15px Inter, Arial, sans-serif'
  fCtx.fillStyle = '#334155'
  fCtx.fillText(`Issue Date: ${issueDate}`, 0, 0)
  fCtx.restore()

  // 4. Left-Middle: Cleanly Framed Portrait Photo (with user tuning)
  const photoX = 68
  const photoY = 146
  const photoW = 206
  const photoH = 254

  fCtx.save()
  fCtx.fillStyle = '#FFFFFF'
  fCtx.strokeStyle = '#CBD5E1'
  fCtx.lineWidth = 2
  roundedRect(fCtx, photoX, photoY, photoW, photoH, 8)
  fCtx.fill()
  fCtx.stroke()
  fCtx.restore()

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
  } else {
    fCtx.save()
    fCtx.fillStyle = '#94A3B8'
    fCtx.font = '600 14px Inter, Arial, sans-serif'
    fCtx.textAlign = 'center'
    fCtx.fillText('Photo Area', photoX + photoW / 2, photoY + photoH / 2)
    fCtx.restore()
  }

  // 5. Center-Middle: Crisp Rebuilt Typography (Noto Sans Devanagari + Inter/Arial)
  const textX = 306
  const maxTextW = 474
  let curY = 184

  if (regionalName) {
    fCtx.fillStyle = '#0F172A'
    fCtx.font = '700 26px "Noto Sans Devanagari", Arial, sans-serif'
    fCtx.fillText(regionalName, textX, curY, maxTextW)
    curY += 38
  }

  fCtx.fillStyle = '#1E293B'
  fCtx.font = '600 24px Inter, Arial, sans-serif'
  fCtx.fillText(englishName || (regionalName ? '' : 'Cardholder Name'), textX, curY, maxTextW)
  curY += 42

  if (dob || (!regionalName && !englishName)) {
    fCtx.fillStyle = '#1E293B'
    fCtx.font = '600 20px "Noto Sans Devanagari", Inter, Arial, sans-serif'
    fCtx.fillText(`जन्म तारीख / DOB : ${dob || '01/01/1990'}`, textX, curY, maxTextW)
    curY += 38
  }

  if (gender || (!regionalName && !englishName)) {
    fCtx.fillStyle = '#1E293B'
    fCtx.font = '600 20px "Noto Sans Devanagari", Inter, Arial, sans-serif'
    fCtx.fillText(gender || 'पुरुष / MALE', textX, curY, maxTextW)
  }

  // 6. Upper-Right Ghost Portrait & Micro-Security Band
  if (enhancements.enableGhost) {
    if (slicedPhoto) {
      const ghostW = 92
      const ghostH = 114
      const ghostX = 816
      const ghostY = 160
      drawFeatheredGhostPhoto(fCtx, slicedPhoto, ghostX, ghostY, ghostW, ghostH)

      fCtx.save()
      fCtx.fillStyle = 'rgba(71, 85, 105, 0.55)'
      fCtx.font = '600 10px Inter, Arial, sans-serif'
      fCtx.textAlign = 'center'
      fCtx.fillText(issueDate, ghostX + ghostW / 2, ghostY + ghostH + 14)
      fCtx.restore()
    }
    drawMicroSecurityBand(fCtx, 548, CR80_WIDTH)
  }

  // 7. Bottom Center: Bold 12-Digit Aadhaar Number
  fCtx.save()
  fCtx.font = '800 44px Inter, Arial, sans-serif'
  fCtx.fillStyle = '#111827'
  fCtx.textAlign = 'center'
  fCtx.fillText(aadhaarNumber, CR80_WIDTH / 2, 524)
  fCtx.restore()

  // Crisp CR80 outer border
  fCtx.strokeStyle = '#CBD5E1'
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

  // 1. Blank PVC Back Template / Pastel Guilloche Base
  if (hasBackTemplate && activeBackTemplate) {
    bCtx.drawImage(activeBackTemplate, 0, 0, CR80_WIDTH, CR80_HEIGHT)
  } else if (usePvcBg) {
    drawAadhaarPvcBackground(bCtx, CR80_WIDTH, CR80_HEIGHT, 'back')
  } else {
    bCtx.fillStyle = '#FFFFFF'
    bCtx.fillRect(0, 0, CR80_WIDTH, CR80_HEIGHT)
  }

  // 2. Top Header & Bottom Footer (drawn when no full blank template already provides them)
  if (!hasBackTemplate || !skipHeaderFooterOnTemplate) {
    if (cachedFallbackEmblem?.complete && cachedFallbackEmblem.naturalWidth > 0) {
      bCtx.drawImage(cachedFallbackEmblem, 54, 20, 62, 82)
    } else {
      drawSatyamevEmblem(bCtx, 54, 22, 54, 74)
    }

    if (cachedFallbackTricolor?.complete && cachedFallbackTricolor.naturalWidth > 0) {
      bCtx.drawImage(cachedFallbackTricolor, 150, 26, 650, 74)
    } else {
      drawWatercolorTricolorHeader(
        bCtx,
        150,
        24,
        650,
        'भारतीय विशिष्ट पहचान प्राधिकरण',
        'Unique Identification Authority of India',
        '700 22px "Noto Sans Devanagari", Arial, sans-serif',
        '700 21px Inter, Arial, sans-serif'
      )
    }

    if (cachedFallbackBackLogo?.complete && cachedFallbackBackLogo.naturalWidth > 0) {
      bCtx.drawImage(cachedFallbackBackLogo, 824, 22, 122, 84)
    } else {
      drawAadhaarLogo(bCtx, 826, 20, 120, 84, true)
    }

    // Bottom red line + contact bar
    bCtx.fillStyle = '#D9251D'
    bCtx.fillRect(0, 556, CR80_WIDTH, 2.5)

    bCtx.save()
    bCtx.font = '700 21px Inter, Arial, sans-serif'
    bCtx.fillStyle = '#1F2937'
    drawTelephoneIcon(bCtx, 155, 582)
    bCtx.fillText('1947', 186, 599)

    bCtx.fillStyle = '#64748B'
    bCtx.fillText('|', 320, 599)

    bCtx.fillStyle = '#1F2937'
    drawMailIcon(bCtx, 385, 583)
    bCtx.fillText('help@uidai.gov.in', 416, 599)

    bCtx.fillStyle = '#64748B'
    bCtx.fillText('|', 655, 599)

    bCtx.fillStyle = '#1F2937'
    drawGlobeIcon(bCtx, 710, 582)
    bCtx.fillText('www.uidai.gov.in', 740, 599)
    bCtx.restore()
  }

  // 3. Vertical Left Margin: Details as on
  bCtx.save()
  bCtx.translate(42, 345)
  bCtx.rotate(-Math.PI / 2)
  bCtx.font = '600 15px Inter, Arial, sans-serif'
  bCtx.fillStyle = '#334155'
  bCtx.fillText(`Details as on: ${printDate}`, 0, 0)
  bCtx.restore()

  // 4. Left Column: Properly Wrapped Regional & English Address
  const addrX = 70
  const addrMaxW = 524
  let addrY = 160

  bCtx.save()
  const regText = regionalAddress
  const engText = englishAddress || (!regText ? 'Address details will appear here after PDF unlock or via Edit Details.' : '')

  bCtx.font = '500 18px "Noto Sans Devanagari", Arial, sans-serif'
  const regLinesTest = regText ? wrapCanvasText(bCtx, regText, addrMaxW) : []
  bCtx.font = '500 18px Inter, Arial, sans-serif'
  const engLinesTest = engText ? wrapCanvasText(bCtx, engText, addrMaxW) : []
  const totalLines = regLinesTest.length + engLinesTest.length + (regText ? 1 : 0) + (engText ? 1 : 0)

  const compactMode = totalLines > 10
  const fontSize = compactMode ? 16 : 18
  const lineH = compactMode ? 21 : 24

  if (regText) {
    bCtx.fillStyle = '#0F172A'
    bCtx.font = `700 ${fontSize}px "Noto Sans Devanagari", Arial, sans-serif`
    bCtx.fillText('पत्ता:', addrX, addrY)
    addrY += lineH

    bCtx.fillStyle = '#1E293B'
    bCtx.font = `500 ${fontSize}px "Noto Sans Devanagari", Arial, sans-serif`
    const regLines = wrapCanvasText(bCtx, regText, addrMaxW)
    for (const line of regLines) {
      if (addrY > 450) break
      bCtx.fillText(line, addrX, addrY)
      addrY += lineH
    }
    addrY += 10
  }

  if (engText) {
    bCtx.fillStyle = '#0F172A'
    bCtx.font = `700 ${fontSize}px Inter, Arial, sans-serif`
    bCtx.fillText('Address:', addrX, addrY)
    addrY += lineH

    bCtx.fillStyle = engText.startsWith('Address details will appear') ? '#64748B' : '#1E293B'
    bCtx.font = `500 ${fontSize}px Inter, Arial, sans-serif`
    const engLines = wrapCanvasText(bCtx, engText, addrMaxW)
    for (const line of engLines) {
      if (addrY > 455) break
      bCtx.fillText(line, addrX, addrY)
      addrY += lineH
    }
  }
  bCtx.restore()

  // 5. Right Column: Crisp High-Contrast Extracted QR Code
  const qrX = 626
  const qrY = 136
  const qrSize = 330

  bCtx.save()
  bCtx.fillStyle = '#FFFFFF'
  bCtx.strokeStyle = '#E2E8F0'
  bCtx.lineWidth = 1.5
  roundedRect(bCtx, qrX, qrY, qrSize, qrSize, 6)
  bCtx.fill()
  bCtx.stroke()

  if (slicedQrCode) {
    bCtx.imageSmoothingEnabled = false
    bCtx.drawImage(slicedQrCode, qrX + 8, qrY + 8, qrSize - 16, qrSize - 16)
  } else {
    bCtx.fillStyle = '#94A3B8'
    bCtx.font = '600 14px Inter, Arial, sans-serif'
    bCtx.textAlign = 'center'
    bCtx.fillText('QR Code Area', qrX + qrSize / 2, qrY + qrSize / 2)
  }
  bCtx.restore()

  if (enhancements.enableGhost) {
    drawMicroSecurityBand(bCtx, 548, CR80_WIDTH)
  }

  // 6. Bottom Center: Bold 12-Digit Number + Smaller VID Line Below
  bCtx.save()
  bCtx.textAlign = 'center'
  bCtx.font = '800 38px Inter, Arial, sans-serif'
  bCtx.fillStyle = '#111827'
  bCtx.fillText(aadhaarNumber, CR80_WIDTH / 2, vid ? 500 : 518)

  if (vid) {
    bCtx.strokeStyle = '#475569'
    bCtx.lineWidth = 1.2
    bCtx.setLineDash([2, 3])
    bCtx.beginPath()
    bCtx.moveTo(CR80_WIDTH / 2 - 175, 512)
    bCtx.lineTo(CR80_WIDTH / 2 + 175, 512)
    bCtx.stroke()
    bCtx.setLineDash([])

    bCtx.font = '600 18px Inter, Arial, sans-serif'
    bCtx.fillStyle = '#1E293B'
    bCtx.fillText(`VID : ${vid}`, CR80_WIDTH / 2, 536)
  }
  bCtx.restore()

  // Outer border
  bCtx.strokeStyle = '#CBD5E1'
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

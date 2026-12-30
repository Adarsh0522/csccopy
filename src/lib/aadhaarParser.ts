import type { AadhaarExtractedData } from './pvcRenderer'

interface RawTextItem {
  str?: string
  transform?: number[]
  hasEOL?: boolean
}

interface PositionedLine {
  y: number
  x: number
  text: string
}

const DEVANAGARI_REGEX = /[\u0900-\u097F]/
const NOISE_LINE_REGEX =
  /^(government\s+of\s+india|unique\s+identification|भारत\s*सरकार|भारतीय\s*विशिष्ट|aadhaar|आधार|मेरा\s+आधार|माझे\s+आधार|to\b|enrolment|enrollment|download|issue|details\s+as|help@|www\.|1947|vid\b|your\s+aadhaar|aadhaar\s+is\s+proof)/i

function normalizeSpaces(s: string): string {
  return s.replace(/\s+/g, ' ').trim()
}

function groupItemsIntoLines(
  items: RawTextItem[],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
): PositionedLine[] {
  const filtered = items
    .filter((it) => {
      const str = (it.str || '').trim()
      if (!str || !it.transform || it.transform.length < 6) return false
      const x = it.transform[4]
      const y = it.transform[5]
      return x >= minX && x <= maxX && y >= minY && y <= maxY
    })
    .map((it) => ({
      str: (it.str || '').trim(),
      x: it.transform![4],
      y: it.transform![5],
    }))

  // Sort top-to-bottom (higher PDF y first), then left-to-right (smaller x first)
  filtered.sort((a, b) => {
    if (Math.abs(a.y - b.y) > 4.5) return b.y - a.y
    return a.x - b.x
  })

  const lines: PositionedLine[] = []
  for (const item of filtered) {
    const existing = lines.find((l) => Math.abs(l.y - item.y) <= 4.5)
    if (existing) {
      existing.text = normalizeSpaces(`${existing.text} ${item.str}`)
      existing.x = Math.min(existing.x, item.x)
    } else {
      lines.push({ y: item.y, x: item.x, text: item.str })
    }
  }

  return lines
}

function normalizeGender(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower.includes('female') || raw.includes('महिला') || raw.includes('स्त्री')) {
    return raw.includes('स्त्री') ? 'स्त्री / FEMALE' : 'महिला / FEMALE'
  }
  if (lower.includes('transgender') || raw.includes('ट्रांसजेंडर') || raw.includes('तृतीय')) {
    return 'TRANSGENDER'
  }
  if (lower.includes('male') || raw.includes('पुरुष')) {
    return 'पुरुष / MALE'
  }
  return normalizeSpaces(raw)
}

function format12Digit(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 12) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`
  }
  return normalizeSpaces(raw)
}

function format16DigitVid(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 16) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)} ${digits.slice(12, 16)}`
  }
  return normalizeSpaces(raw)
}

/**
 * Extracts structured cardholder fields from an unlocked UIDAI e-Aadhaar PDF page
 * using positional pdf.js TextContent items + regex fallbacks.
 */
export function parseAadhaarPdfText(
  items: RawTextItem[],
  pageWidth: number,
  pageHeight: number
): AadhaarExtractedData {
  const fullText = normalizeSpaces(items.map((it) => it.str || '').join(' '))

  // 1. 12-Digit Aadhaar Number (avoid matching inside 16-digit VID)
  let aadhaarNumber: string | undefined
  const vidMatch = fullText.match(/VID\s*[:\s-]*((?:\d{4}\s*){4}|\d{16})/i)
  const vid = vidMatch ? format16DigitVid(vidMatch[1]) : undefined

  const textWithoutVid = vidMatch ? fullText.replace(vidMatch[0], ' ') : fullText
  const spaced12 = textWithoutVid.match(/\b(\d{4}\s+\d{4}\s+\d{4})\b/)
  if (spaced12) {
    aadhaarNumber = format12Digit(spaced12[1])
  } else {
    const plain12 = textWithoutVid.match(/\b(\d{12})\b/)
    if (plain12) {
      aadhaarNumber = format12Digit(plain12[1])
    }
  }

  // 2. Issue Date & Download / Print Date
  const issueMatch = fullText.match(
    /(?:Issue\s*Date|Date\s*of\s*Issue)\s*[:\s-]*(\d{2}\/\d{2}\/\d{4})/i
  )
  const issueDate = issueMatch ? issueMatch[1] : undefined

  const printMatch = fullText.match(
    /(?:Download\s*Date|Print\s*Date|Details\s*as\s*on)\s*[:\s-]*(\d{2}\/\d{2}\/\d{4})/i
  )
  const printDate = printMatch ? printMatch[1] : new Date().toLocaleDateString('en-GB')

  // 3. DOB / YOB & Gender from full text fallback
  const dobMatch = fullText.match(
    /(?:DOB|Date\s*of\s*Birth|Year\s*of\s*Birth|YOB|जन्म\s*तारीख|जन्म\s*तिथि)\s*[:\/\s-]*(\d{2}\/\d{2}\/\d{4}|\d{4})/i
  )
  let dob = dobMatch ? dobMatch[1] : undefined

  const genderMatch = fullText.match(
    /(?:पुरुष\s*\/\s*MALE|महिला\s*\/\s*FEMALE|स्त्री\s*\/\s*FEMALE|\bFEMALE\b|\bMALE\b|\bTRANSGENDER\b)/i
  )
  let gender = genderMatch ? normalizeGender(genderMatch[0]) : undefined

  // 4. Positional Parsing on Bottom Front Card (x: 19%..49% of page, y: 8%..30% from bottom)
  const frontLines = groupItemsIntoLines(
    items,
    pageWidth * 0.19,
    pageWidth * 0.49,
    pageHeight * 0.08,
    pageHeight * 0.30
  )

  let regionalName: string | undefined
  let englishName: string | undefined

  const dobLineIdx = frontLines.findIndex((l) =>
    /(?:DOB|YOB|जन्म|\d{2}\/\d{2}\/\d{4})/i.test(l.text)
  )

  if (dobLineIdx !== -1) {
    const dobLineMatch = frontLines[dobLineIdx].text.match(/(\d{2}\/\d{2}\/\d{4}|\d{4})/)
    if (dobLineMatch && !dob) dob = dobLineMatch[1]

    const candidateLines = frontLines
      .slice(0, dobLineIdx)
      .map((l) => l.text)
      .filter(
        (t) =>
          t.length >= 2 &&
          !NOISE_LINE_REGEX.test(t) &&
          !/^\d{4}\s+\d{4}/.test(t) &&
          !/^s\/o|^d\/o|^w\/o|^c\/o/i.test(t)
      )

    for (const line of candidateLines) {
      if (DEVANAGARI_REGEX.test(line) && !regionalName) {
        regionalName = line
      } else if (/[A-Za-z]{2,}/.test(line) && !englishName) {
        englishName = line
      }
    }

    // Look below DOB line for Gender
    for (let i = dobLineIdx + 1; i < frontLines.length; i++) {
      if (/(?:male|female|transgender|पुरुष|महिला|स्त्री)/i.test(frontLines[i].text)) {
        gender = normalizeGender(frontLines[i].text)
        break
      }
    }
  }

  // Fallback for English/Regional name from upper letter "To" block if front card lines didn't decode
  if (!englishName || !regionalName) {
    const toBlockLines = groupItemsIntoLines(
      items,
      pageWidth * 0.08,
      pageWidth * 0.48,
      pageHeight * 0.58,
      pageHeight * 0.80
    )
    const toIdx = toBlockLines.findIndex((l) => /^to\b/i.test(l.text))
    if (toIdx !== -1) {
      const slice = toBlockLines.slice(toIdx + 1, toIdx + 5).map((l) => l.text)
      for (const line of slice) {
        if (/^(c\/o|s\/o|d\/o|w\/o|address|पता|पत्ता|\d)/i.test(line)) break
        if (DEVANAGARI_REGEX.test(line) && !regionalName) regionalName = line
        else if (/[A-Za-z]{2,}/.test(line) && !englishName) englishName = line
      }
    }
  }

  // 5. Positional Parsing on Bottom Back Card Address (x: 50%..76% of page, y: 12%..30% from bottom)
  const backLines = groupItemsIntoLines(
    items,
    pageWidth * 0.50,
    pageWidth * 0.76,
    pageHeight * 0.12,
    pageHeight * 0.30
  )

  let regionalAddress = ''
  let englishAddress = ''
  let mode: 'none' | 'regional' | 'english' = 'none'

  for (const { text } of backLines) {
    if (
      /^(?:1947|help@|www\.|\d{4}\s+\d{4}\s+\d{4}|vid\b)/i.test(text) ||
      NOISE_LINE_REGEX.test(text)
    ) {
      continue
    }

    if (/^(?:पता|पत्ता)\s*[:\-]?/i.test(text)) {
      mode = 'regional'
      const cleaned = text.replace(/^(?:पता|पत्ता)\s*[:\-]?\s*/i, '').trim()
      if (cleaned) regionalAddress += (regionalAddress ? ' ' : '') + cleaned
      continue
    }

    if (/^address\s*[:\-]?/i.test(text)) {
      mode = 'english'
      const cleaned = text.replace(/^address\s*[:\-]?\s*/i, '').trim()
      if (cleaned) englishAddress += (englishAddress ? ' ' : '') + cleaned
      continue
    }

    if (mode === 'regional') {
      if (!DEVANAGARI_REGEX.test(text) && /[A-Za-z]{3,}/.test(text) && !/^[A-Z0-9\s,.-]+$/.test(text)) {
        // Likely switched to English without explicit label
        mode = 'english'
        englishAddress += (englishAddress ? ' ' : '') + text
      } else {
        regionalAddress += (regionalAddress ? ' ' : '') + text
      }
    } else if (mode === 'english') {
      englishAddress += (englishAddress ? ' ' : '') + text
    } else {
      if (DEVANAGARI_REGEX.test(text)) {
        mode = 'regional'
        regionalAddress += (regionalAddress ? ' ' : '') + text
      } else if (/[A-Za-z]{3,}/.test(text)) {
        mode = 'english'
        englishAddress += (englishAddress ? ' ' : '') + text
      }
    }
  }

  return {
    regionalName: regionalName || undefined,
    englishName: englishName || undefined,
    dob,
    gender,
    aadhaarNumber,
    vid,
    issueDate: issueDate || '01/01/2024',
    printDate,
    regionalAddress: normalizeSpaces(regionalAddress) || undefined,
    englishAddress: normalizeSpaces(englishAddress) || undefined,
    tagline: 'मेरा आधार, मेरी पहचान',
  }
}

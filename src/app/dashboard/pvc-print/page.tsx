'use client'

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import QRCode from 'qrcode'
import { jsPDF } from 'jspdf'
import {
  CR80_WIDTH,
  CR80_HEIGHT,
  PhotoEnhancements,
  SlotItem,
  DefaultCropRegions,
  DEFAULT_AADHAAR_REGIONS,
  DEFAULT_ENHANCEMENTS,
  AadhaarExtractedData,
  slicePdfRegion,
  detectAadhaarCropRegions,
  renderAadhaarPvc,
  renderPanPvc,
  renderGenericPvc,
  renderImagePvc,
  composeA4Sheet,
  loadAadhaarTemplateBackgrounds,
} from '@/lib/pvcRenderer'
import { CARD_TYPE_CONFIGS, getCardConfigById } from '@/lib/pvcCardConfigs'
import { parseAadhaarPdfText } from '@/lib/aadhaarParser'
import CardTypeSelector from '@/components/pvc/CardTypeSelector'
import A4SheetManager from '@/components/pvc/A4SheetManager'
import FineTuneCropModal from '@/components/pvc/FineTuneCropModal'
import ManualDetailsModal from '@/components/pvc/ManualDetailsModal'
import AadhaarDetailsModal from '@/components/pvc/AadhaarDetailsModal'
import { deductWalletBalance } from '@/lib/actions/wallet'
import { emitWalletUpdate } from '@/lib/realtime'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Upload,
  KeyRound,
  Sliders,
  Plus,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  IdCard,
  FileText,
  FileEdit,
  Crop,
  Check,
  X,
} from 'lucide-react'

// Set PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`

const SLOT_COUNT = 5

function loadDataUrlToCanvas(dataUrl: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')
      ctx?.drawImage(img, 0, 0)
      resolve(c)
    }
    img.onerror = reject
    img.src = dataUrl
  })
}

function getNextEmptySlot(slots: (SlotItem | null)[]): number | null {
  const idx = slots.findIndex((s) => s === null)
  return idx === -1 ? null : idx
}

export default function PVCPrintStudioPage() {
  // Scalable Hybrid Card Selector State (sticky across adds)
  const [selectedCardId, setSelectedCardId] = useState<string>('aadhaar')
  const activeCard = useMemo(() => getCardConfigById(selectedCardId), [selectedCardId])

  // Pricing & Wallet
  const [pvcPrice, setPvcPrice] = useState<number>(5)
  const [, setWalletBalance] = useState<number | null>(null)

  // PDF & Unlock State
  const [file, setFile] = useState<File | null>(null)
  const [restoredFileName, setRestoredFileName] = useState<string | null>(null)
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const [password, setPassword] = useState('')
  const [needsPassword, setNeedsPassword] = useState(false)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const passwordInputRef = useRef<HTMLInputElement>(null)

  // Direct Front/Back Image Mode Refs & Names
  const customFrontCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const customBackCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const [frontImageName, setFrontImageName] = useState<string | null>(null)
  const [backImageName, setBackImageName] = useState<string | null>(null)

  // High-res 4.0 scale PDF page canvas (stored in state so modal & crop button reactively update)
  const [pdfCanvas, setPdfCanvas] = useState<HTMLCanvasElement | null>(null)

  // Fine-Tune Crop Regions & Details Modals
  const [cropRegions, setCropRegions] = useState<DefaultCropRegions>(DEFAULT_AADHAAR_REGIONS)
  const [isCropModalOpen, setIsCropModalOpen] = useState(false)
  const [isManualModalOpen, setIsManualModalOpen] = useState(false)
  const [isAadhaarDetailsOpen, setIsAadhaarDetailsOpen] = useState(false)

  // Custom Blank PVC Template Images (persisted in localStorage)
  const [customFrontTemplateImg, setCustomFrontTemplateImg] = useState<HTMLImageElement | null>(null)
  const [customBackTemplateImg, setCustomBackTemplateImg] = useState<HTMLImageElement | null>(null)
  const [templateIncludesHeaderFooter, setTemplateIncludesHeaderFooter] = useState<boolean>(true)

  // Sliced Media Canvases (ONLY Portrait Photo & Back QR Code)
  const slicedPhotoRef = useRef<HTMLCanvasElement | null>(null)
  const slicedQrCodeRef = useRef<HTMLCanvasElement | null>(null)
  const [extractedData, setExtractedData] = useState<AadhaarExtractedData>({})
  const [hasLoadedCard, setHasLoadedCard] = useState(false)

  // Dual Canvas Preview Elements
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // Photo Enhancements
  const [enhancements, setEnhancements] = useState<PhotoEnhancements>(DEFAULT_ENHANCEMENTS)

  // Manual Card Form State (for Manual Card Maker / PAN / Generic details)
  const [manualTitle, setManualTitle] = useState('STUDENT / IDENTITY CARD')
  const [manualName, setManualName] = useState('')
  const [manualFatherName, setManualFatherName] = useState('')
  const [manualDob, setManualDob] = useState('')
  const [manualGender, setManualGender] = useState('MALE')
  const [manualIdNumber, setManualIdNumber] = useState('')
  const [manualAddress, setManualAddress] = useState('')
  const [manualQrData, setManualQrData] = useState<string | null>(null)

  // Fixed 5-Slot A4 Print Sheet State
  const [slots, setSlots] = useState<(SlotItem | null)[]>(() => Array(SLOT_COUNT).fill(null))
  const [selectedTargetSlot, setSelectedTargetSlot] = useState<number | null>(0)
  const [editingSlotIndex, setEditingSlotIndex] = useState<number | null>(null)
  const a4CanvasRef = useRef<HTMLCanvasElement | null>(null)
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const effectiveTargetSlot = useMemo(() => {
    if (selectedTargetSlot !== null && slots[selectedTargetSlot] === null) {
      return selectedTargetSlot
    }
    return getNextEmptySlot(slots)
  }, [selectedTargetSlot, slots])

  const filledCount = useMemo(() => slots.filter(Boolean).length, [slots])

  // 1. Load dynamic PVC service price & wallet balance
  useEffect(() => {
    async function loadInitialData() {
      try {
        const supabase = createClient()
        const { data: allSrv } = await supabase
          .from('services')
          .select('price, title, form_schema')

        const pvcMatch = allSrv?.find(
          (s: { price?: number; title?: string; form_schema?: Array<{ core_tool?: string }> }) =>
            s.form_schema?.[0]?.core_tool === 'pvc_print' ||
            s.title?.toLowerCase().trim() === 'pvc print' ||
            (s.title?.toLowerCase().includes('pvc') && (s.price ?? 0) < 100)
        )
        if (pvcMatch?.price != null) {
          setPvcPrice(Number(pvcMatch.price))
        }

        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          const { data: wData } = await supabase
            .from('wallet')
            .select('balance')
            .eq('user_id', user.id)
            .maybeSingle()
          if (wData?.balance != null) {
            setWalletBalance(Number(wData.balance))
          }
        }
      } catch (err) {
        console.error('Initial data load error:', err)
      }
    }
    loadInitialData()
  }, [])

  // Auto-clear notices
  useEffect(() => {
    if (actionNotice) {
      const timer = setTimeout(() => setActionNotice(null), 4500)
      return () => clearTimeout(timer)
    }
  }, [actionNotice])

  // 2. Render Card onto Dual Canvas
  const updateDualCanvas = useCallback(() => {
    if (!frontCanvasRef.current || !backCanvasRef.current) return

    if (
      activeCard.inputMode === 'image' &&
      (customFrontCanvasRef.current || customBackCanvasRef.current)
    ) {
      renderImagePvc(
        frontCanvasRef.current,
        backCanvasRef.current,
        customFrontCanvasRef.current,
        customBackCanvasRef.current,
        enhancements,
        activeCard.shortLabel.toUpperCase()
      )
      return
    }

    if (activeCard.id === 'aadhaar') {
      renderAadhaarPvc(
        frontCanvasRef.current,
        backCanvasRef.current,
        slicedPhotoRef.current,
        slicedQrCodeRef.current,
        enhancements,
        extractedData,
        {
          frontTemplateImg: customFrontTemplateImg,
          backTemplateImg: customBackTemplateImg,
          templateIncludesHeaderFooter,
        }
      )
    } else if (activeCard.id === 'pan') {
      renderPanPvc(
        frontCanvasRef.current,
        backCanvasRef.current,
        slicedPhotoRef.current,
        enhancements,
        {
          name: manualName || 'CARDHOLDER NAME',
          fatherName: manualFatherName || "FATHER'S NAME",
          dob: manualDob || '01/01/1990',
          panNumber: manualIdNumber || 'ABCDE1234F',
          qrDataUrl: manualQrData || undefined,
        }
      )
    } else {
      renderGenericPvc(
        frontCanvasRef.current,
        backCanvasRef.current,
        slicedPhotoRef.current,
        enhancements,
        activeCard.name,
        {
          title: manualTitle || activeCard.name.toUpperCase(),
          name: manualName || 'Cardholder Name',
          dob: manualDob || '01/01/1995',
          gender: manualGender || 'MALE',
          idNumber: manualIdNumber || 'MH0420230012345',
          address: manualAddress || 'Near Main Road, District, State - 400612',
          qrDataUrl: manualQrData || undefined,
        }
      )
    }
  }, [
    activeCard,
    enhancements,
    extractedData,
    manualTitle,
    manualName,
    manualFatherName,
    manualDob,
    manualGender,
    manualIdNumber,
    manualAddress,
    manualQrData,
    customFrontTemplateImg,
    customBackTemplateImg,
    templateIncludesHeaderFooter,
  ])

  // Update dual canvas when enhancements or inputs change
  useEffect(() => {
    updateDualCanvas()
  }, [updateDualCanvas])

  // Probe optional static Aadhaar PVC background PNG overrides & webfont readiness once on mount
  useEffect(() => {
    loadAadhaarTemplateBackgrounds(() => {
      updateDualCanvas()
    })
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => updateDualCanvas())
    }
  }, [updateDualCanvas])

  // Load any custom blank PVC templates saved in localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return
    const loadStoredImg = (
      key: string,
      setter: (img: HTMLImageElement | null) => void
    ) => {
      const dataUrl = localStorage.getItem(key)
      if (!dataUrl) return
      const img = new Image()
      img.onload = () => setter(img)
      img.src = dataUrl
    }
    loadStoredImg('csccopy_pvc_tpl_front', setCustomFrontTemplateImg)
    loadStoredImg('csccopy_pvc_tpl_back', setCustomBackTemplateImg)
    const savedHf = localStorage.getItem('csccopy_pvc_tpl_has_hf')
    if (savedHf === 'false') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTemplateIncludesHeaderFooter(false)
    }
  }, [])

  // Slice ONLY Portrait Photo & Back QR Code from high-res PDF canvas
  const sliceAndRenderFromPdf = useCallback(
    (source: HTMLCanvasElement, regions: DefaultCropRegions) => {
      slicedPhotoRef.current = slicePdfRegion(source, regions.photo, false)
      slicedQrCodeRef.current = slicePdfRegion(source, regions.qrCode, false)
      setHasLoadedCard(true)
      updateDualCanvas()
    },
    [updateDualCanvas]
  )

  // 3. Process Uploaded PDF
  const processPdf = async (pdfFile: File, pdfPass: string = '') => {
    setIsProcessing(true)
    setPdfError(null)

    try {
      const buffer = await pdfFile.arrayBuffer()
      const loadingTask = pdfjsLib.getDocument({
        data: buffer,
        password: pdfPass,
      })

      const pdf = await loadingTask.promise
      setNeedsPassword(false)

      // Render page 1 at ultra-high resolution (scale: 4.5 => ~324 DPI for razor-sharp 300-400 DPI cropping)
      const page = await pdf.getPage(1)
      const baseViewport = page.getViewport({ scale: 1.0 })
      const viewport = page.getViewport({ scale: 4.5 })

      const offCanvas = document.createElement('canvas')
      offCanvas.width = viewport.width
      offCanvas.height = viewport.height
      const offCtx = offCanvas.getContext('2d')
      if (!offCtx) throw new Error('Could not create off-screen canvas context')

      await page.render({
        canvasContext: offCtx,
        viewport,
        canvas: offCanvas,
      }).promise
      setPdfCanvas(offCanvas)

      // Parse structured text data (Names, DOB, Gender, 12-digit number, VID, Dates, Addresses)
      try {
        const textContent = await page.getTextContent()
        const rawItems = textContent.items as Array<{ str?: string; transform?: number[] }>
        const parsed = parseAadhaarPdfText(
          rawItems,
          baseViewport.width,
          baseViewport.height
        )

        // PAN number extraction if PAN card selected
        if (activeCard.id === 'pan') {
          const textItems = rawItems.map((item) => item.str || '').join(' ')
          const panMatch = textItems.match(/\b[A-Z]{5}\d{4}[A-Z]\b/)
          if (panMatch) setManualIdNumber(panMatch[0])
          const dobMatch = textItems.match(/\b\d{2}\/\d{2}\/\d{4}\b/)
          if (dobMatch) setManualDob(dobMatch[0])
        }

        setExtractedData(parsed)
      } catch (textErr) {
        console.warn('Text extraction fallback:', textErr)
      }

      const activeRegions =
        activeCard.id === 'aadhaar' ? detectAadhaarCropRegions(offCanvas) : cropRegions
      setCropRegions(activeRegions)
      sliceAndRenderFromPdf(offCanvas, activeRegions)
      setActionNotice({ type: 'success', message: 'PDF unlocked & card extracted successfully!' })
    } catch (err: unknown) {
      const error = err as { name?: string; message?: string }
      if (error.name === 'PasswordException' || error.message?.includes('password')) {
        setNeedsPassword(true)
        setPdfError(
          `Password required. Hint: ${activeCard.passwordPlaceholder.replace('PDF Password ', '')}`
        )
        setTimeout(() => passwordInputRef.current?.focus(), 100)
      } else {
        setPdfError('Failed to process PDF: ' + (error.message || 'Unknown error'))
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const handleSelectedPdfFile = (selected: File) => {
    setFile(selected)
    setRestoredFileName(selected.name)
    processPdf(selected, password)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (selected) {
      handleSelectedPdfFile(selected)
    }
  }

  const handleDropPdf = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDraggingOver(false)
    const dropped = e.dataTransfer.files?.[0]
    if (dropped && (dropped.type === 'application/pdf' || dropped.name.toLowerCase().endsWith('.pdf'))) {
      handleSelectedPdfFile(dropped)
    }
  }

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (file) {
      processPdf(file, password)
    }
  }

  // Handle Front / Back Image Uploads for Image / Manual Modes
  const handleCustomSideUpload = (side: 'front' | 'back', e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const url = event.target?.result as string
      const img = new Image()
      img.onload = () => {
        const tempCanvas = document.createElement('canvas')
        tempCanvas.width = img.width
        tempCanvas.height = img.height
        const tCtx = tempCanvas.getContext('2d')
        tCtx?.drawImage(img, 0, 0)
        if (side === 'front') {
          customFrontCanvasRef.current = tempCanvas
          setFrontImageName(f.name)
        } else {
          customBackCanvasRef.current = tempCanvas
          setBackImageName(f.name)
        }
        setHasLoadedCard(true)
        updateDualCanvas()
      }
      img.src = url
    }
    reader.readAsDataURL(f)
  }

  // Handle Manual Photo Upload (inside Manual Details Modal)
  const handleManualPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const url = event.target?.result as string
      const img = new Image()
      img.onload = () => {
        const tempCanvas = document.createElement('canvas')
        tempCanvas.width = img.width
        tempCanvas.height = img.height
        const tCtx = tempCanvas.getContext('2d')
        tCtx?.drawImage(img, 0, 0)
        slicedPhotoRef.current = tempCanvas
        setHasLoadedCard(true)
        updateDualCanvas()
      }
      img.src = url
    }
    reader.readAsDataURL(f)
  }

  // Auto-generate QR code when manual details are filled
  useEffect(() => {
    if (activeCard.isManualForm && (manualName || manualIdNumber || manualAddress)) {
      const qrPayload = JSON.stringify({
        id: manualIdNumber || 'ID123456',
        name: manualName || 'Cardholder',
        dob: manualDob || '01/01/1990',
        addr: manualAddress || 'India',
      })
      QRCode.toDataURL(qrPayload, { width: 300, margin: 1 })
        .then((url) => setManualQrData(url))
        .catch((err) => console.error(err))
    }
  }, [activeCard.isManualForm, manualIdNumber, manualName, manualDob, manualAddress])

  const hasCardContent =
    hasLoadedCard ||
    Boolean(activeCard.isManualForm && (manualName || manualIdNumber || manualAddress))

  // 4. Master Offscreen 300 DPI A4 Canvas Update
  useEffect(() => {
    if (a4CanvasRef.current) {
      composeA4Sheet(a4CanvasRef.current, slots)
    }
  }, [slots])

  // Reset active editor fields & sliders (sticky card type is preserved!)
  const resetEditorState = useCallback(() => {
    setFile(null)
    setRestoredFileName(null)
    setPassword('')
    setNeedsPassword(false)
    setPdfError(null)
    setFrontImageName(null)
    setBackImageName(null)
    customFrontCanvasRef.current = null
    customBackCanvasRef.current = null
    setPdfCanvas(null)
    slicedPhotoRef.current = null
    slicedQrCodeRef.current = null
    setExtractedData({})
    setCropRegions(DEFAULT_AADHAAR_REGIONS)
    setEnhancements(DEFAULT_ENHANCEMENTS)
    setManualName('')
    setManualFatherName('')
    setManualDob('')
    setManualIdNumber('')
    setManualAddress('')
    setManualQrData(null)
    setHasLoadedCard(false)
  }, [])

  // Build SlotItem snapshot from current editor state
  const buildCurrentSlotItem = (existingId?: string): SlotItem | null => {
    if (!frontCanvasRef.current || !backCanvasRef.current) return null

    const frontDataUrl = frontCanvasRef.current.toDataURL('image/png', 1.0)
    const backDataUrl = backCanvasRef.current.toDataURL('image/png', 1.0)

    return {
      id: existingId || Math.random().toString(36).substring(2, 9),
      cardId: activeCard.id,
      docType: activeCard.name,
      shortLabel: activeCard.shortLabel,
      customerName:
        extractedData.englishName ||
        manualName ||
        restoredFileName ||
        frontImageName ||
        activeCard.shortLabel,
      frontDataUrl,
      backDataUrl,
      addedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      enhancements: { ...enhancements },
      slicedPhotoDataUrl: slicedPhotoRef.current?.toDataURL('image/png') || null,
      slicedQrCodeDataUrl: slicedQrCodeRef.current?.toDataURL('image/png') || null,
      extractedData: { ...extractedData },
      cropRegions: { ...cropRegions },
      customFrontDataUrl: customFrontCanvasRef.current?.toDataURL('image/png') || null,
      customBackDataUrl: customBackCanvasRef.current?.toDataURL('image/png') || null,
      manualDetails: {
        title: manualTitle,
        name: manualName,
        fatherName: manualFatherName,
        dob: manualDob,
        gender: manualGender,
        idNumber: manualIdNumber,
        address: manualAddress,
        qrDataUrl: manualQrData,
      },
      fileName: restoredFileName || file?.name || null,
    }
  }

  // 5. Add New Card or Update Existing Slot
  const handlePrimaryCta = async () => {
    // Editing Existing Slot Mode (no extra wallet charge)
    if (editingSlotIndex !== null) {
      const existing = slots[editingSlotIndex]
      const updated = buildCurrentSlotItem(existing?.id)
      if (!updated) return

      setSlots((prev) => {
        const next = [...prev]
        next[editingSlotIndex] = updated
        return next
      })

      const editedNum = editingSlotIndex + 1
      setEditingSlotIndex(null)
      resetEditorState()
      setActionNotice({
        type: 'success',
        message: `Slot #${editedNum} (${activeCard.shortLabel}) updated!`,
      })
      return
    }

    // Adding Mode
    if (effectiveTargetSlot === null) {
      setActionNotice({
        type: 'error',
        message: 'A4 Print Sheet is full (Maximum 5 Cards). Click any slot to edit or clear a slot.',
      })
      return
    }

    if (!hasCardContent) {
      setActionNotice({
        type: 'error',
        message:
          activeCard.inputMode === 'pdf'
            ? 'Please upload and unlock a PDF before adding to the A4 sheet.'
            : 'Please upload a card image or enter card details before adding.',
      })
      return
    }

    const slotItem = buildCurrentSlotItem()
    if (!slotItem) return

    try {
      const deduction = await deductWalletBalance(
        pvcPrice,
        `PVC Card Print - ${activeCard.name}`
      )
      if (!deduction.success) {
        setActionNotice({
          type: 'error',
          message:
            deduction.message ||
            `Insufficient balance! ₹${pvcPrice} required. Please recharge wallet.`,
        })
        return
      }

      if (deduction.new_balance != null) {
        setWalletBalance(deduction.new_balance)
        emitWalletUpdate(deduction.new_balance)
      }

      const targetIdx = effectiveTargetSlot
      const nextSlots = [...slots]
      nextSlots[targetIdx] = slotItem
      setSlots(nextSlots)
      setSelectedTargetSlot(getNextEmptySlot(nextSlots))

      setActionNotice({
        type: 'success',
        message: `₹${pvcPrice} deducted. ${activeCard.shortLabel} added to Slot ${targetIdx + 1}/5!`,
      })

      // Reset file & sliders, keep selectedCardId sticky!
      resetEditorState()
    } catch (err: unknown) {
      const error = err as { message?: string }
      setActionNotice({
        type: 'error',
        message: 'Error adding card: ' + (error.message || 'Unknown error'),
      })
    }
  }

  // Edit Slot: Restore card + saved sliders + source canvases into Left Editor
  const handleEditSlot = async (index: number) => {
    const slot = slots[index]
    if (!slot) return

    setEditingSlotIndex(index)
    setSelectedCardId(slot.cardId || 'aadhaar')
    setEnhancements({ ...slot.enhancements })
    setExtractedData(slot.extractedData || {})
    setCropRegions(slot.cropRegions || DEFAULT_AADHAAR_REGIONS)
    setFile(null)
    setRestoredFileName(slot.fileName || slot.customerName || null)
    setPassword('')
    setNeedsPassword(false)
    setPdfError(null)
    setPdfCanvas(null)

    if (slot.manualDetails) {
      setManualTitle(slot.manualDetails.title || 'STUDENT / IDENTITY CARD')
      setManualName(slot.manualDetails.name || '')
      setManualFatherName(slot.manualDetails.fatherName || '')
      setManualDob(slot.manualDetails.dob || '')
      setManualGender(slot.manualDetails.gender || 'MALE')
      setManualIdNumber(slot.manualDetails.idNumber || '')
      setManualAddress(slot.manualDetails.address || '')
      setManualQrData(slot.manualDetails.qrDataUrl || null)
    }

    try {
      const [photoC, qrC, customFrontC, customBackC] = await Promise.all([
        slot.slicedPhotoDataUrl ? loadDataUrlToCanvas(slot.slicedPhotoDataUrl) : Promise.resolve(null),
        slot.slicedQrCodeDataUrl ? loadDataUrlToCanvas(slot.slicedQrCodeDataUrl) : Promise.resolve(null),
        slot.customFrontDataUrl ? loadDataUrlToCanvas(slot.customFrontDataUrl) : Promise.resolve(null),
        slot.customBackDataUrl ? loadDataUrlToCanvas(slot.customBackDataUrl) : Promise.resolve(null),
      ])

      slicedPhotoRef.current = photoC
      slicedQrCodeRef.current = qrC
      customFrontCanvasRef.current = customFrontC
      customBackCanvasRef.current = customBackC
      setFrontImageName(customFrontC ? 'Loaded Front Image' : null)
      setBackImageName(customBackC ? 'Loaded Back Image' : null)
      setHasLoadedCard(true)

      setTimeout(() => updateDualCanvas(), 0)
    } catch (err) {
      console.error('Failed to restore slot canvases:', err)
    }
  }

  // Cancel Editing Mode
  const handleCancelEdit = () => {
    setEditingSlotIndex(null)
    resetEditorState()
  }

  // Duplicate Slot into Next Empty Slot
  const handleDuplicateSlot = async (index: number) => {
    const source = slots[index]
    if (!source) return

    const nextEmpty = getNextEmptySlot(slots)
    if (nextEmpty === null) {
      setActionNotice({
        type: 'error',
        message: 'A4 Print Sheet is full (5/5). Delete a slot before duplicating.',
      })
      return
    }

    try {
      const deduction = await deductWalletBalance(
        pvcPrice,
        `PVC Card Print (Duplicate) - ${source.docType}`
      )
      if (!deduction.success) {
        setActionNotice({
          type: 'error',
          message:
            deduction.message ||
            `Insufficient balance! ₹${pvcPrice} required to duplicate.`,
        })
        return
      }

      if (deduction.new_balance != null) {
        setWalletBalance(deduction.new_balance)
        emitWalletUpdate(deduction.new_balance)
      }

      const cloned: SlotItem = {
        ...source,
        id: Math.random().toString(36).substring(2, 9),
        addedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        enhancements: { ...source.enhancements },
      }

      const nextSlots = [...slots]
      nextSlots[nextEmpty] = cloned
      setSlots(nextSlots)
      setSelectedTargetSlot(getNextEmptySlot(nextSlots))
      setActionNotice({
        type: 'success',
        message: `₹${pvcPrice} deducted. Duplicated to Slot #${nextEmpty + 1}!`,
      })
    } catch (err: unknown) {
      const error = err as { message?: string }
      setActionNotice({
        type: 'error',
        message: 'Failed to duplicate card: ' + (error.message || 'Unknown error'),
      })
    }
  }

  // Delete Single Slot (keeps other slots in their exact row positions)
  const handleDeleteSlot = (index: number) => {
    setSlots((prev) => {
      const next = [...prev]
      next[index] = null
      return next
    })
    if (editingSlotIndex === index) {
      setEditingSlotIndex(null)
      resetEditorState()
    }
    setSelectedTargetSlot(index)
    setActionNotice({ type: 'success', message: `Slot #${index + 1} cleared.` })
  }

  // Clear Entire Sheet
  const handleClearAll = () => {
    if (filledCount === 0) return
    if (confirm('Are you sure you want to clear all cards from the A4 Print Sheet?')) {
      setSlots(Array(SLOT_COUNT).fill(null))
      setSelectedTargetSlot(0)
      if (editingSlotIndex !== null) {
        setEditingSlotIndex(null)
        resetEditorState()
      }
      setActionNotice({ type: 'success', message: 'A4 Sheet cleared.' })
    }
  }

  // 6. Download High-Res A4 PDF (210mm x 297mm)
  const handleDownloadA4Pdf = () => {
    if (!a4CanvasRef.current || filledCount === 0) return

    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: false,
      })

      const imgData = a4CanvasRef.current.toDataURL('image/jpeg', 1.0)
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST')
      pdf.save(`CSCCopy_PVC_Sheet_${Date.now()}.pdf`)
      setActionNotice({ type: 'success', message: 'High-res A4 PDF downloaded successfully!' })
    } catch (err: unknown) {
      const error = err as { message?: string }
      setActionNotice({
        type: 'error',
        message: 'Failed to generate PDF: ' + (error.message || 'Unknown error'),
      })
    }
  }

  // 7. Direct Print
  const handleDirectPrint = () => {
    if (!a4CanvasRef.current || filledCount === 0) return

    const imgData = a4CanvasRef.current.toDataURL('image/png', 1.0)
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      alert('Please allow popups to trigger direct printing.')
      return
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print PVC Sheet - CSCCopy</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 0;
            }
            * {
              box-sizing: border-box;
            }
            html, body {
              margin: 0;
              padding: 0;
              background: #ffffff;
              width: 210mm;
              height: 297mm;
            }
            img {
              width: 210mm;
              height: 297mm;
              display: block;
              image-rendering: -webkit-optimize-contrast;
            }
          </style>
        </head>
        <body>
          <img src="${imgData}" onload="setTimeout(() => { window.print(); window.close(); }, 350);" />
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  // Custom Blank PVC Template handlers (saved in localStorage)
  const handleUploadCustomTemplate = (side: 'front' | 'back', tplFile: File) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string
      if (!dataUrl) return
      const img = new Image()
      img.onload = () => {
        if (side === 'front') {
          localStorage.setItem('csccopy_pvc_tpl_front', dataUrl)
          setCustomFrontTemplateImg(img)
        } else {
          localStorage.setItem('csccopy_pvc_tpl_back', dataUrl)
          setCustomBackTemplateImg(img)
        }
        setActionNotice({
          type: 'success',
          message: `Custom ${side} PVC template loaded!`,
        })
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(tplFile)
  }

  const handleResetCustomTemplates = () => {
    localStorage.removeItem('csccopy_pvc_tpl_front')
    localStorage.removeItem('csccopy_pvc_tpl_back')
    setCustomFrontTemplateImg(null)
    setCustomBackTemplateImg(null)
    setActionNotice({ type: 'success', message: 'Reset to default PVC template engine.' })
  }

  const displaySlotNumber =
    editingSlotIndex !== null
      ? editingSlotIndex + 1
      : effectiveTargetSlot !== null
      ? effectiveTargetSlot + 1
      : 5

  return (
    <div className="w-full max-w-full overflow-x-hidden lg:h-full bg-[#0F1123] p-2.5 lg:p-3 flex flex-col gap-2 text-white">
      {/* Hidden Offscreen 300 DPI A4 Compositor Canvas (used strictly for Print/PDF export) */}
      <canvas ref={a4CanvasRef} className="hidden" aria-hidden="true" />

      {/* Floating Non-Intrusive Notice Toast */}
      {actionNotice && (
        <div
          className={`fixed top-20 right-6 z-50 max-w-md px-4 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-semibold shadow-2xl border backdrop-blur-md transition-all ${
            actionNotice.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/50'
              : 'bg-rose-950/90 text-rose-200 border-rose-500/50'
          }`}
        >
          {actionNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className="flex-1">{actionNotice.message}</span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* MAIN 2-COLUMN SPLIT WORKSPACE: Left (58%) | Right (42%) from lg (1024px+) upwards */}
      <div className="grid grid-cols-1 lg:grid-cols-[58fr_42fr] gap-3 flex-1 min-h-0 w-full max-w-full">
        {/* ================= LEFT PANEL — CARD WORKBENCH ================= */}
        <div className="w-full min-w-0 flex flex-col gap-2 lg:h-full min-h-0 lg:overflow-hidden">
          {/* A. Header & Scalable Hybrid Card Type Selector */}
          <div className="bg-[#171A30] border border-slate-800/90 rounded-2xl px-3.5 py-2 shadow-xl shrink-0">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#10B981] text-slate-950 flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
                  <IdCard className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-base lg:text-lg font-extrabold text-white tracking-tight leading-none">
                      PVC Card Studio
                    </h1>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-[#10B981] border border-emerald-500/40 leading-none">
                      ₹{pvcPrice} per card
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('a4-sheet-manager')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="lg:hidden text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 cursor-pointer"
                    >
                      A4 Sheet ({filledCount}/5) ↓
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 truncate">
                    Precision CR80 card formatting and 5-card batch A4 dragon sheet print engine.
                  </p>
                </div>
              </div>

              {/* Hybrid Selector: 3 Quick Pills + Searchable All Cards (15) Dropdown */}
              <div className="shrink-0">
                <CardTypeSelector
                  cards={CARD_TYPE_CONFIGS}
                  selectedCardId={selectedCardId}
                  onSelectCard={(id) => {
                    setSelectedCardId(id)
                    setPdfError(null)
                    setNeedsPassword(false)
                  }}
                />
              </div>
            </div>
          </div>

          {/* B. Smart Upload & Password Bar */}
          <div className="bg-[#171A30] border border-slate-800/90 rounded-2xl px-3 py-2 shadow-xl shrink-0 space-y-1.5 w-full min-w-0">
            {activeCard.inputMode === 'pdf' ? (
              <form
                onSubmit={handlePasswordSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full min-w-0"
              >
                {/* 1. File Dropzone / Browse Input */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDraggingOver(true)
                  }}
                  onDragLeave={() => setIsDraggingOver(false)}
                  onDrop={handleDropPdf}
                  className="relative flex-1 min-w-0 overflow-hidden"
                >
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full z-10"
                  />
                  <div
                    className={`h-9 w-full min-w-0 border border-dashed rounded-xl px-3 flex items-center justify-between gap-2 text-xs transition-colors ${
                      isDraggingOver
                        ? 'border-[#10B981] bg-emerald-500/10'
                        : 'border-slate-700 bg-[#0F1123] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-slate-200 min-w-0 flex-1 overflow-hidden">
                      <Upload className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <span className="block min-w-0 flex-1 font-medium truncate overflow-hidden text-ellipsis whitespace-nowrap">
                        {file
                          ? file.name
                          : restoredFileName
                          ? restoredFileName
                          : `Drop ${activeCard.shortLabel} PDF or Browse`}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-md border border-emerald-500/30 shrink-0">
                      Browse
                    </span>
                  </div>
                </div>

                {/* 2. Password Input */}
                <div className="relative w-full sm:w-44 shrink-0">
                  <KeyRound className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <Input
                    ref={passwordInputRef}
                    type="password"
                    placeholder={activeCard.passwordPlaceholder}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`pl-8 h-9 text-xs rounded-xl bg-[#0F1123] text-white placeholder:text-slate-500 border ${
                      needsPassword
                        ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-950/20'
                        : 'border-slate-700 focus-visible:border-[#10B981]'
                    }`}
                  />
                </div>

                {/* 3. Unlock Button (Muted until file is selected, Emerald when ready) */}
                <Button
                  type="submit"
                  disabled={isProcessing || !file}
                  className={`h-9 px-3.5 rounded-xl text-xs font-extrabold shrink-0 transition-all cursor-pointer ${
                    file
                      ? 'bg-[#10B981] hover:bg-emerald-400 text-slate-950 shadow-sm shadow-emerald-500/20'
                      : 'bg-slate-800/80 text-slate-500 border border-slate-700/60'
                  }`}
                >
                  {isProcessing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    'Unlock'
                  )}
                </Button>
              </form>
            ) : (
              /* Image / Manual Card Maker Mode: Hide password, show Front/Back image uploaders */
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {/* Front Image Uploader */}
                <div className="relative flex-1 min-w-0">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleCustomSideUpload('front', e)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full z-10"
                  />
                  <div className="h-9 border border-dashed border-slate-700 hover:border-[#10B981]/60 bg-[#0F1123] rounded-xl px-2.5 flex items-center justify-between gap-2 text-xs transition-colors">
                    <div className="flex items-center gap-1.5 text-slate-200 truncate min-w-0">
                      <Upload className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <span className="truncate font-medium">
                        {frontImageName ? frontImageName : 'Upload Front Image'}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-md border border-emerald-500/30 shrink-0">
                      Front
                    </span>
                  </div>
                </div>

                {/* Back Image Uploader */}
                <div className="relative flex-1 min-w-0">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleCustomSideUpload('back', e)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full z-10"
                  />
                  <div className="h-9 border border-dashed border-slate-700 hover:border-[#10B981]/60 bg-[#0F1123] rounded-xl px-2.5 flex items-center justify-between gap-2 text-xs transition-colors">
                    <div className="flex items-center gap-1.5 text-slate-200 truncate min-w-0">
                      <Upload className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <span className="truncate font-medium">
                        {backImageName ? backImageName : 'Upload Back Image'}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-md border border-emerald-500/30 shrink-0">
                      Back
                    </span>
                  </div>
                </div>

                {activeCard.isManualForm && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsManualModalOpen(true)}
                    className="h-9 px-3 rounded-xl border-slate-700 bg-[#0F1123] hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-bold gap-1.5 shrink-0 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#10B981]" />
                    <span>Text Form</span>
                  </Button>
                )}
              </div>
            )}

            {pdfError && (
              <div className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                <span className="truncate">{pdfError}</span>
              </div>
            )}
          </div>

          {/* C. Unified "Active Card Editor" Container */}
          <div className="bg-[#171A30] border border-slate-800/90 rounded-2xl p-3 shadow-xl flex-1 min-h-0 overflow-y-auto dark-scrollbar flex flex-col gap-3">
            {/* Top Context Strip */}
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800 shrink-0 flex-wrap relative z-10">
              <div className="flex items-center gap-2 min-w-0">
                {editingSlotIndex !== null ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/40 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                    Editing: Slot #{editingSlotIndex + 1} • {activeCard.name}
                  </span>
                ) : effectiveTargetSlot !== null ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" />
                    Editing: Slot #{effectiveTargetSlot + 1} • {activeCard.name}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-slate-300 border border-slate-700 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                    Sheet Full (5/5) • Select a slot to edit
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                {activeCard.id === 'aadhaar' && (
                  <button
                    type="button"
                    onClick={() => setIsAadhaarDetailsOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/40 transition-colors cursor-pointer"
                    title="Edit extracted text or upload custom blank PVC template"
                  >
                    <FileEdit className="w-3 h-3" />
                    <span>Edit Details</span>
                  </button>
                )}
                {pdfCanvas && (
                  <button
                    type="button"
                    onClick={() => setIsCropModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#0F1123] text-slate-300 hover:text-white border border-slate-700 hover:border-[#10B981]/60 transition-colors cursor-pointer"
                    title="Adjust PDF Crop Coordinates"
                  >
                    <Crop className="w-3 h-3 text-[#10B981]" />
                    <span>Adjust Crop</span>
                  </button>
                )}
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#0F1123] text-slate-300 border border-slate-700/80 whitespace-nowrap">
                  CR80 Standard: 85.6 × 54.0 mm • 300 DPI
                </span>
              </div>
            </div>

            {/* Live Dual Canvas Preview (Strict Bounded Wrapper - Zero Vertical Overlap) */}
            <div className="relative shrink-0">
              <div className="grid grid-cols-2 gap-3 w-full shrink-0">
                {/* Front Side */}
                <div className="flex flex-col min-w-0">
                  <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1 shrink-0">
                    FRONT SIDE
                  </div>
                  <div className="w-full h-[165px] sm:h-[175px] xl:h-[210px] max-h-[175px] xl:max-h-[210px] flex items-center justify-center overflow-hidden rounded-lg bg-[#0F1123] border border-slate-800 shadow-inner p-1">
                    <canvas
                      ref={frontCanvasRef}
                      width={CR80_WIDTH}
                      height={CR80_HEIGHT}
                      className="max-h-full max-w-full w-auto h-auto aspect-[85.6/54] object-contain block rounded-md shadow-md bg-white"
                    />
                  </div>
                </div>

                {/* Back Side */}
                <div className="flex flex-col min-w-0">
                  <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1 shrink-0">
                    BACK SIDE
                  </div>
                  <div className="w-full h-[165px] sm:h-[175px] xl:h-[210px] max-h-[175px] xl:max-h-[210px] flex items-center justify-center overflow-hidden rounded-lg bg-[#0F1123] border border-slate-800 shadow-inner p-1">
                    <canvas
                      ref={backCanvasRef}
                      width={CR80_WIDTH}
                      height={CR80_HEIGHT}
                      className="max-h-full max-w-full w-auto h-auto aspect-[85.6/54] object-contain block rounded-md shadow-md bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Empty Overlay Prompt when no file / image / details loaded */}
              {!hasCardContent && (
                <div className="absolute inset-x-0 top-5 bottom-0 rounded-lg bg-[#0F1123]/80 backdrop-blur-[2px] border border-dashed border-slate-700 flex flex-col items-center justify-center gap-1.5 z-10 pointer-events-none px-4 text-center">
                  <div className="w-8 h-8 rounded-full bg-[#171A30] border border-slate-700 flex items-center justify-center">
                    <Upload className="w-4 h-4 text-[#10B981]" />
                  </div>
                  <p className="text-xs font-bold text-slate-200">
                    {activeCard.inputMode === 'pdf'
                      ? 'Upload PDF to see live preview'
                      : 'Upload Front/Back image or open Text Form'}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {activeCard.name} • CR80 300 DPI ready
                  </p>
                </div>
              )}
            </div>

            {/* Integrated Photo Tuning & PVC Hologram Effects */}
            <div className="shrink-0 relative z-10 pt-2 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                  <Sliders className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                  <span className="truncate">
                    Photo Tuning &amp; Hologram — Slot #{displaySlotNumber} ({activeCard.shortLabel})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setEnhancements(DEFAULT_ENHANCEMENTS)}
                  className="text-[11px] font-semibold text-[#10B981] hover:underline shrink-0 cursor-pointer"
                >
                  Reset Sliders
                </button>
              </div>

              {/* Compact 2×2 Grid for 4 Sliders */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                {/* Brightness */}
                <div className="space-y-0.5">
                  <div className="flex justify-between font-semibold text-slate-300">
                    <span>Photo Brightness</span>
                    <span className="font-mono text-[#10B981]">{enhancements.brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="150"
                    value={enhancements.brightness}
                    onChange={(e) =>
                      setEnhancements((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                    }
                    className="w-full accent-[#10B981] h-1.5 bg-[#0F1123] rounded-lg cursor-pointer"
                  />
                </div>

                {/* Contrast */}
                <div className="space-y-0.5">
                  <div className="flex justify-between font-semibold text-slate-300">
                    <span>Photo Contrast</span>
                    <span className="font-mono text-[#10B981]">{enhancements.contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="150"
                    value={enhancements.contrast}
                    onChange={(e) =>
                      setEnhancements((prev) => ({ ...prev, contrast: Number(e.target.value) }))
                    }
                    className="w-full accent-[#10B981] h-1.5 bg-[#0F1123] rounded-lg cursor-pointer"
                  />
                </div>

                {/* Zoom / Scale */}
                <div className="space-y-0.5">
                  <div className="flex justify-between font-semibold text-slate-300">
                    <span>Photo Zoom</span>
                    <span className="font-mono text-[#10B981]">{enhancements.scale}%</span>
                  </div>
                  <input
                    type="range"
                    min="80"
                    max="140"
                    value={enhancements.scale}
                    onChange={(e) =>
                      setEnhancements((prev) => ({ ...prev, scale: Number(e.target.value) }))
                    }
                    className="w-full accent-[#10B981] h-1.5 bg-[#0F1123] rounded-lg cursor-pointer"
                  />
                </div>

                {/* Vertical Offset */}
                <div className="space-y-0.5">
                  <div className="flex justify-between font-semibold text-slate-300">
                    <span>Vertical Offset</span>
                    <span className="font-mono text-[#10B981]">{enhancements.offsetY}px</span>
                  </div>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    value={enhancements.offsetY}
                    onChange={(e) =>
                      setEnhancements((prev) => ({ ...prev, offsetY: Number(e.target.value) }))
                    }
                    className="w-full accent-[#10B981] h-1.5 bg-[#0F1123] rounded-lg cursor-pointer"
                  />
                </div>
              </div>

              {/* Conditional Security & PVC Background Toggles */}
              {(activeCard.supportsGhost || activeCard.id === 'aadhaar') && (
                <div className="pt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-slate-800/80">
                  {activeCard.supportsGhost && (
                    <label className="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-slate-300 hover:text-white">
                      <input
                        type="checkbox"
                        checked={enhancements.enableGhost}
                        onChange={(e) =>
                          setEnhancements((prev) => ({ ...prev, enableGhost: e.target.checked }))
                        }
                        className="w-3.5 h-3.5 rounded accent-[#10B981] border-slate-600 bg-[#0F1123]"
                      />
                      <span>Enable PVC Ghost Image &amp; Micro-Security Print</span>
                    </label>
                  )}

                  {activeCard.id === 'aadhaar' && (
                    <label className="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-emerald-300 hover:text-emerald-200">
                      <input
                        type="checkbox"
                        checked={enhancements.enablePvcBg !== false}
                        onChange={(e) =>
                          setEnhancements((prev) => ({
                            ...prev,
                            enablePvcBg: e.target.checked,
                          }))
                        }
                        className="w-3.5 h-3.5 rounded accent-[#10B981] border-slate-600 bg-[#0F1123]"
                      />
                      <span>Apply Real PVC Security Background</span>
                    </label>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* D. Sticky Bottom CTA (Left Panel) */}
          <div className="shrink-0 flex items-center gap-2">
            {editingSlotIndex !== null ? (
              <>
                <Button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="flex-1 h-10 text-xs sm:text-sm font-extrabold bg-[#10B981] hover:bg-emerald-400 text-slate-950 rounded-xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>
                    Update Slot #{editingSlotIndex + 1} ({activeCard.shortLabel})
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancelEdit}
                  className="h-10 px-4 text-xs font-bold rounded-xl border-slate-700 bg-[#171A30] hover:bg-slate-800 text-slate-200 hover:text-white cursor-pointer"
                >
                  Cancel
                </Button>
              </>
            ) : effectiveTargetSlot === null ? (
              <Button
                type="button"
                disabled
                className="w-full h-10 text-xs sm:text-sm font-bold bg-slate-800 text-slate-400 border border-slate-700 rounded-xl cursor-not-allowed"
              >
                Sheet Full (5/5) — Click any slot to edit or replace
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handlePrimaryCta}
                className="w-full h-10 text-xs sm:text-sm font-extrabold bg-[#10B981] hover:bg-emerald-400 text-slate-950 rounded-xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.75]" />
                <span>
                  Add to A4 Sheet (Slot {effectiveTargetSlot + 1} of {SLOT_COUNT})
                </span>
              </Button>
            )}
          </div>
        </div>

        {/* ================= RIGHT PANEL — INTERACTIVE A4 PRINT SHEET MANAGER ================= */}
        <div className="w-full min-w-0 min-h-[540px] lg:min-h-0 lg:h-full">
          <A4SheetManager
            slots={slots}
            targetSlotIndex={effectiveTargetSlot}
            editingSlotIndex={editingSlotIndex}
            pvcPrice={pvcPrice}
            onSelectEmptySlot={(idx) => {
              if (editingSlotIndex === null) {
                setSelectedTargetSlot(idx)
              }
            }}
            onEditSlot={handleEditSlot}
            onDuplicateSlot={handleDuplicateSlot}
            onDeleteSlot={handleDeleteSlot}
            onClearAll={handleClearAll}
            onDownloadPdf={handleDownloadA4Pdf}
            onDirectPrint={handleDirectPrint}
          />
        </div>
      </div>

      {/* Interactive Fine-Tune Crop Regions Modal */}
      <FineTuneCropModal
        isOpen={isCropModalOpen}
        onClose={() => setIsCropModalOpen(false)}
        pdfCanvas={pdfCanvas}
        currentRegions={cropRegions}
        onApply={(newRegions) => {
          setCropRegions(newRegions)
          if (pdfCanvas) {
            sliceAndRenderFromPdf(pdfCanvas, newRegions)
            setActionNotice({ type: 'success', message: 'Crop regions updated & re-extracted!' })
          }
        }}
      />

      {/* Manual Card Details Modal (for Manual Card Maker text fields) */}
      <ManualDetailsModal
        isOpen={isManualModalOpen}
        onClose={() => {
          setIsManualModalOpen(false)
          updateDualCanvas()
        }}
        cardName={activeCard.name}
        isPan={activeCard.id === 'pan'}
        manualTitle={manualTitle}
        setManualTitle={setManualTitle}
        manualName={manualName}
        setManualName={setManualName}
        manualFatherName={manualFatherName}
        setManualFatherName={setManualFatherName}
        manualIdNumber={manualIdNumber}
        setManualIdNumber={setManualIdNumber}
        manualDob={manualDob}
        setManualDob={setManualDob}
        manualGender={manualGender}
        setManualGender={setManualGender}
        manualAddress={manualAddress}
        setManualAddress={setManualAddress}
        onPhotoUpload={handleManualPhotoUpload}
      />
      {/* Edit Extracted Aadhaar Details & Custom PVC Template Modal */}
      <AadhaarDetailsModal
        isOpen={isAadhaarDetailsOpen}
        onClose={() => setIsAadhaarDetailsOpen(false)}
        data={extractedData}
        onChange={(nextData) => {
          setExtractedData(nextData)
          if (
            nextData.regionalName ||
            nextData.englishName ||
            nextData.aadhaarNumber ||
            nextData.englishAddress
          ) {
            setHasLoadedCard(true)
          }
        }}
        hasCustomFrontTemplate={Boolean(customFrontTemplateImg)}
        hasCustomBackTemplate={Boolean(customBackTemplateImg)}
        templateIncludesHeaderFooter={templateIncludesHeaderFooter}
        onToggleTemplateHeaderFooter={(val) => {
          setTemplateIncludesHeaderFooter(val)
          localStorage.setItem('csccopy_pvc_tpl_has_hf', String(val))
        }}
        onUploadTemplate={handleUploadCustomTemplate}
        onResetTemplates={handleResetCustomTemplates}
      />
    </div>
  )
}

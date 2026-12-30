'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  CropRegion,
  DefaultCropRegions,
  AADHAAR_CROP_PRESETS,
  AadhaarPresetId,
} from '@/lib/pvcRenderer'
import { RotateCcw, Check, Sliders, Save } from 'lucide-react'

interface FineTuneCropModalProps {
  isOpen: boolean
  onClose: () => void
  pdfCanvas: HTMLCanvasElement | null
  currentRegions: DefaultCropRegions
  activePreset: AadhaarPresetId
  onApply: (
    regions: DefaultCropRegions,
    preset: AadhaarPresetId,
    saveToStorage?: boolean
  ) => void
}

type EditableRegionKey = 'frontCard' | 'backCard' | 'photo'

export default function FineTuneCropModal({
  isOpen,
  onClose,
  pdfCanvas,
  currentRegions,
  activePreset,
  onApply,
}: FineTuneCropModalProps) {
  const [regions, setRegions] = useState<DefaultCropRegions>(currentRegions)
  const [preset, setPreset] = useState<AadhaarPresetId>(activePreset)
  const [activeTab, setActiveTab] = useState<EditableRegionKey>('frontCard')
  const previewCanvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRegions(currentRegions)
      setPreset(activePreset)
    }
  }, [isOpen, currentRegions, activePreset])

  // Redraw preview with overlay bounding boxes whenever regions change
  useEffect(() => {
    if (!isOpen || !pdfCanvas || !previewCanvasRef.current) return

    const canvas = previewCanvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const maxW = 540
    const scale = maxW / pdfCanvas.width
    canvas.width = maxW
    canvas.height = pdfCanvas.height * scale

    ctx.drawImage(pdfCanvas, 0, 0, canvas.width, canvas.height)

    const drawBox = (
      r: CropRegion,
      strokeColor: string,
      fillColor: string,
      label: string,
      isActive: boolean
    ) => {
      const bx = r.x * canvas.width
      const by = r.y * canvas.height
      const bw = r.w * canvas.width
      const bh = r.h * canvas.height

      ctx.save()
      ctx.fillStyle = fillColor
      ctx.fillRect(bx, by, bw, bh)

      ctx.strokeStyle = strokeColor
      ctx.lineWidth = isActive ? 2.5 : 1.3
      ctx.setLineDash(isActive ? [] : [4, 4])
      ctx.strokeRect(bx, by, bw, bh)

      ctx.fillStyle = strokeColor
      ctx.fillRect(bx, Math.max(0, by - 16), Math.max(70, label.length * 7), 16)
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 10px sans-serif'
      ctx.fillText(label, bx + 4, Math.max(12, by - 4))
      ctx.restore()
    }

    drawBox(regions.frontCard, '#10b981', 'rgba(16, 185, 129, 0.12)', 'Front Card', activeTab === 'frontCard')
    drawBox(regions.backCard, '#06b6d4', 'rgba(6, 182, 212, 0.12)', 'Back Card', activeTab === 'backCard')
    drawBox(regions.photo, '#2563eb', 'rgba(37, 99, 235, 0.16)', 'Photo Mask', activeTab === 'photo')
  }, [isOpen, pdfCanvas, regions, activeTab])

  const handleSliderChange = (prop: keyof CropRegion, val: number) => {
    setRegions((prev) => ({
      ...prev,
      [activeTab]: {
        ...prev[activeTab],
        [prop]: val / 1000,
      },
    }))
  }

  const handleSelectPreset = (id: AadhaarPresetId) => {
    setPreset(id)
    setRegions(AADHAAR_CROP_PRESETS[id].regions)
  }

  const activeRegion = regions[activeTab]

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl bg-[#171A30] border border-slate-700/80 text-white rounded-2xl p-5 shadow-2xl">
        <DialogHeader className="pb-3 border-b border-slate-800">
          <div className="flex items-center justify-between gap-3 flex-wrap pr-6">
            <div>
              <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#10B981]" />
                Adjust e-Aadhaar Cutout &amp; Photo Mask
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400 mt-0.5">
                Switch layout preset or fine-tune Front, Back, and Photo bounds strictly inside the dashed cut border.
              </DialogDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSelectPreset(preset)}
              className="text-xs h-8 border-slate-700 bg-[#0F1123] text-slate-300 hover:text-white gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Preset
            </Button>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-2">
          {/* Left Canvas Preview */}
          <div className="md:col-span-7 bg-[#0F1123] rounded-xl p-2 border border-slate-800 flex items-center justify-center min-h-[360px] max-h-[470px] overflow-auto dark-scrollbar">
            {pdfCanvas ? (
              <canvas ref={previewCanvasRef} className="rounded-lg shadow-md max-w-full" />
            ) : (
              <div className="text-xs text-slate-400 font-medium p-8 text-center">
                Upload a PDF first to preview cutout coordinates.
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="md:col-span-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              {/* Built-In Layout Presets */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-300">Layout Preset:</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(['standard', 'legacy'] as AadhaarPresetId[]).map((id) => {
                    const isSelected = preset === id
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectPreset(id)}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#10B981] bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-700 bg-[#0F1123] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {AADHAAR_CROP_PRESETS[id].label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Region Selector */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-300">Region to Fine-Tune:</Label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { key: 'frontCard', label: 'Front', color: 'border-emerald-500 bg-emerald-500/15 text-emerald-300' },
                    { key: 'backCard', label: 'Back', color: 'border-cyan-500 bg-cyan-500/15 text-cyan-300' },
                    { key: 'photo', label: 'Photo Mask', color: 'border-blue-500 bg-blue-500/15 text-blue-300' },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveTab(item.key as EditableRegionKey)}
                      className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-all text-center cursor-pointer ${
                        activeTab === item.key
                          ? item.color
                          : 'bg-[#0F1123] border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Coordinate Sliders */}
              <div className="bg-[#0F1123] border border-slate-800 rounded-xl p-3.5 space-y-2.5 text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-300">
                    <span>Horizontal (X)</span>
                    <span className="font-mono text-[#10B981]">{(activeRegion.x * 100).toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="900"
                    value={Math.round(activeRegion.x * 1000)}
                    onChange={(e) => handleSliderChange('x', Number(e.target.value))}
                    className="w-full accent-[#10B981] h-1.5 bg-[#171A30] rounded-lg cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-300">
                    <span>Vertical (Y)</span>
                    <span className="font-mono text-[#10B981]">{(activeRegion.y * 100).toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min="500"
                    max="950"
                    value={Math.round(activeRegion.y * 1000)}
                    onChange={(e) => handleSliderChange('y', Number(e.target.value))}
                    className="w-full accent-[#10B981] h-1.5 bg-[#171A30] rounded-lg cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-300">
                    <span>Width (W)</span>
                    <span className="font-mono text-[#10B981]">{(activeRegion.w * 100).toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="550"
                    value={Math.round(activeRegion.w * 1000)}
                    onChange={(e) => handleSliderChange('w', Number(e.target.value))}
                    className="w-full accent-[#10B981] h-1.5 bg-[#171A30] rounded-lg cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-300">
                    <span>Height (H)</span>
                    <span className="font-mono text-[#10B981]">{(activeRegion.h * 100).toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="350"
                    value={Math.round(activeRegion.h * 1000)}
                    onChange={(e) => handleSliderChange('h', Number(e.target.value))}
                    className="w-full accent-[#10B981] h-1.5 bg-[#171A30] rounded-lg cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="flex flex-wrap sm:justify-between items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onApply(regions, preset, true)
                  onClose()
                }}
                className="border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold text-xs h-9 px-3 rounded-xl gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save Calibration
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    onApply(regions, preset, false)
                    onClose()
                  }}
                  className="bg-[#10B981] hover:bg-emerald-400 text-slate-950 font-extrabold text-xs h-9 px-4 rounded-xl gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Apply Now
                </Button>
              </div>
            </DialogFooter>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

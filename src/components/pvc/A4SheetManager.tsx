'use client'

import { SlotItem } from '@/lib/pvcRenderer'
import { Button } from '@/components/ui/button'
import {
  Layers,
  Trash2,
  Pencil,
  Copy,
  Download,
  Printer,
} from 'lucide-react'

interface A4SheetManagerProps {
  slots: (SlotItem | null)[]
  targetSlotIndex: number | null
  editingSlotIndex: number | null
  pvcPrice: number
  onSelectEmptySlot: (index: number) => void
  onEditSlot: (index: number) => void
  onDuplicateSlot: (index: number) => void
  onDeleteSlot: (index: number) => void
  onClearAll: () => void
  onDownloadPdf: () => void
  onDirectPrint: () => void
}

export default function A4SheetManager({
  slots,
  targetSlotIndex,
  editingSlotIndex,
  pvcPrice,
  onSelectEmptySlot,
  onEditSlot,
  onDuplicateSlot,
  onDeleteSlot,
  onClearAll,
  onDownloadPdf,
  onDirectPrint,
}: A4SheetManagerProps) {
  const filledCount = slots.filter(Boolean).length
  const hasEmptySlot = filledCount < 5
  const totalCost = filledCount * pvcPrice

  return (
    <div
      id="a4-sheet-manager"
      className="bg-[#171A30] border border-slate-800/90 rounded-2xl p-3 lg:p-3.5 flex flex-col w-full min-w-0 min-[1180px]:h-full min-h-0 shadow-xl text-white overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5 text-[#10B981]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white leading-tight truncate">
              A4 Print Sheet Manager
            </h2>
            <p className="text-[10px] text-slate-400 leading-tight">
              Interactive 5×2 Dragon Sheet • Click slot to target or edit
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
              filledCount > 0
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-[#0F1123] text-slate-400 border-slate-700'
            }`}
          >
            {filledCount} / 5 Slots
          </span>
          <button
            type="button"
            onClick={onClearAll}
            disabled={filledCount === 0}
            title="Clear All Slots"
            className="w-7 h-7 rounded-lg flex items-center justify-center border border-slate-700/70 bg-[#0F1123] text-rose-400 hover:bg-rose-500/15 hover:border-rose-500/40 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Merged Interactive White A4 Sheet (5 Rows × 2 Columns) */}
      <div className="flex-1 min-h-0 min-w-0 flex items-center justify-center py-2 overflow-hidden">
        <div className="bg-white rounded-xl shadow-2xl border border-slate-300 p-2 sm:p-2.5 w-full max-w-[420px] min-[1180px]:w-auto min-[1180px]:h-full min-[1180px]:max-h-full min-[1180px]:max-w-full aspect-[210/297] flex flex-col">
          <div className="grid grid-rows-5 gap-1.5 flex-1 min-h-0">
            {slots.map((card, idx) => {
              const isEditingThis = editingSlotIndex === idx
              const isTargetNext =
                !card && editingSlotIndex === null && targetSlotIndex === idx

              if (card) {
                return (
                  <div
                    key={card.id || idx}
                    className={`rounded-md border px-1.5 py-1 flex flex-col min-h-0 transition-all ${
                      isEditingThis
                        ? 'border-amber-500 bg-amber-50/60 ring-1 ring-amber-400/50'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                    }`}
                  >
                    {/* Mini-header */}
                    <div className="flex items-center justify-between gap-1 shrink-0 pb-0.5">
                      <span
                        className={`text-[9px] font-bold truncate leading-none ${
                          isEditingThis ? 'text-amber-700' : 'text-slate-700'
                        }`}
                      >
                        {idx + 1}. {card.shortLabel || card.docType}
                        {isEditingThis ? ' (Editing)' : ''}
                      </span>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditSlot(idx)}
                          title={`Edit Slot #${idx + 1}`}
                          className="p-0.5 rounded hover:bg-amber-100 text-slate-600 hover:text-amber-700 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateSlot(idx)}
                          disabled={!hasEmptySlot}
                          title={
                            hasEmptySlot
                              ? `Duplicate to next empty slot (₹${pvcPrice})`
                              : 'Sheet full'
                          }
                          className="p-0.5 rounded hover:bg-emerald-100 text-slate-600 hover:text-emerald-700 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                        >
                          <Copy className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSlot(idx)}
                          title={`Delete Slot #${idx + 1}`}
                          className="p-0.5 rounded hover:bg-rose-100 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>

                    {/* 2-Column Front | Back Thumbnails */}
                    {/* eslint-disable @next/next/no-img-element */}
                    <div className="grid grid-cols-2 gap-1.5 flex-1 min-h-0 items-center">
                      <div className="w-full h-full flex items-center justify-center overflow-hidden rounded-[3px] bg-white border border-slate-200/80">
                        <img
                          src={card.frontDataUrl}
                          alt={`Slot ${idx + 1} Front`}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="w-full h-full flex items-center justify-center overflow-hidden rounded-[3px] bg-white border border-slate-200/80">
                        <img
                          src={card.backDataUrl}
                          alt={`Slot ${idx + 1} Back`}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                    </div>
                    {/* eslint-enable @next/next/no-img-element */}
                  </div>
                )
              }

              // Empty or Active Target Slot
              return (
                <button
                  key={`empty-${idx}`}
                  type="button"
                  onClick={() => onSelectEmptySlot(idx)}
                  className={`rounded-md px-1.5 py-1 flex flex-col min-h-0 text-left transition-all cursor-pointer ${
                    isTargetNext
                      ? 'border-2 border-dashed border-[#10B981] bg-emerald-50/70'
                      : 'border border-dashed border-slate-300 bg-slate-50/60 hover:border-emerald-400/70 hover:bg-emerald-50/30'
                  }`}
                >
                  <div className="flex items-center justify-between shrink-0 pb-0.5">
                    <span
                      className={`text-[9px] font-bold leading-none ${
                        isTargetNext ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {isTargetNext
                        ? `Slot ${idx + 1} — Next Card`
                        : `Slot ${idx + 1} (Empty)`}
                    </span>
                  </div>

                  {/* Faint Front | Back Inner Card Frames */}
                  <div className="grid grid-cols-2 gap-1.5 flex-1 min-h-0 w-full">
                    <div
                      className={`rounded-[3px] border border-dashed flex items-center justify-center text-[8px] font-semibold ${
                        isTargetNext
                          ? 'border-emerald-300 bg-white/70 text-emerald-600/80'
                          : 'border-slate-200 bg-white/50 text-slate-300'
                      }`}
                    >
                      FRONT
                    </div>
                    <div
                      className={`rounded-[3px] border border-dashed flex items-center justify-center text-[8px] font-semibold ${
                        isTargetNext
                          ? 'border-emerald-300 bg-white/70 text-emerald-600/80'
                          : 'border-slate-200 bg-white/50 text-slate-300'
                      }`}
                    >
                      BACK
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0 flex-wrap sm:flex-nowrap">
        <div className="text-xs font-bold text-slate-200 whitespace-nowrap">
          <span>{filledCount}/5 Cards</span>
          <span className="mx-1.5 text-slate-600">•</span>
          <span className="text-[#10B981]">₹{totalCost}</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onDownloadPdf}
            disabled={filledCount === 0}
            className="h-9 px-3 rounded-xl border-slate-700 bg-[#0F1123] hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-bold gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download A4 PDF</span>
          </Button>

          <Button
            type="button"
            onClick={onDirectPrint}
            disabled={filledCount === 0}
            className="h-9 px-3.5 rounded-xl bg-[#10B981] hover:bg-emerald-400 text-slate-950 font-extrabold text-xs gap-1.5 shadow-md shadow-emerald-500/20 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Sheet Directly</span>
          </Button>
        </div>
      </div>
    </div>
  )
}

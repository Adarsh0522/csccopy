'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AadhaarExtractedData } from '@/lib/pvcRenderer'
import { Check, FileEdit, Image as ImageIcon, RotateCcw } from 'lucide-react'

interface AadhaarDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  data: AadhaarExtractedData
  onChange: (next: AadhaarExtractedData) => void
  hasCustomFrontTemplate: boolean
  hasCustomBackTemplate: boolean
  templateIncludesHeaderFooter: boolean
  onToggleTemplateHeaderFooter: (val: boolean) => void
  onUploadTemplate: (side: 'front' | 'back', file: File) => void
  onResetTemplates: () => void
}

export default function AadhaarDetailsModal({
  isOpen,
  onClose,
  data,
  onChange,
  hasCustomFrontTemplate,
  hasCustomBackTemplate,
  templateIncludesHeaderFooter,
  onToggleTemplateHeaderFooter,
  onUploadTemplate,
  onResetTemplates,
}: AadhaarDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'templates'>('details')

  const updateField = <K extends keyof AadhaarExtractedData>(
    key: K,
    value: AadhaarExtractedData[K]
  ) => {
    onChange({ ...data, [key]: value })
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl bg-[#171A30] border border-slate-700/80 text-white rounded-2xl p-5 shadow-2xl max-h-[90vh] flex flex-col">
        <DialogHeader className="pb-2.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap pr-6">
            <div>
              <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
                <FileEdit className="w-4 h-4 text-[#10B981]" />
                Edit Extracted Aadhaar Details &amp; PVC Template
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400 mt-0.5">
                Fix any regional font matras/spelling or load custom 300 DPI blank PVC templates. Changes update live.
              </DialogDescription>
            </div>

            <div className="flex items-center gap-1 bg-[#0F1123] p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'details'
                    ? 'bg-[#10B981] text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Card Text
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('templates')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'templates'
                    ? 'bg-[#10B981] text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Blank Templates
              </button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto dark-scrollbar py-2 pr-1">
          {activeTab === 'details' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Regional Name (मराठी / हिन्दी)</Label>
                <Input
                  value={data.regionalName || ''}
                  onChange={(e) => updateField('regionalName', e.target.value)}
                  placeholder="e.g. राहुल कुमार"
                  className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">English Name</Label>
                <Input
                  value={data.englishName || ''}
                  onChange={(e) => updateField('englishName', e.target.value)}
                  placeholder="e.g. Rahul Kumar"
                  className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">DOB / Year of Birth</Label>
                <Input
                  value={data.dob || ''}
                  onChange={(e) => updateField('dob', e.target.value)}
                  placeholder="DD/MM/YYYY"
                  className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Gender</Label>
                <Input
                  value={data.gender || ''}
                  onChange={(e) => updateField('gender', e.target.value)}
                  placeholder="पुरुष / MALE or महिला / FEMALE"
                  className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">12-Digit Aadhaar Number</Label>
                <Input
                  value={data.aadhaarNumber || ''}
                  onChange={(e) => updateField('aadhaarNumber', e.target.value)}
                  placeholder="XXXX XXXX XXXX"
                  className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">16-Digit VID (Optional)</Label>
                <Input
                  value={data.vid || ''}
                  onChange={(e) => updateField('vid', e.target.value)}
                  placeholder="XXXX XXXX XXXX XXXX"
                  className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Issue Date (Front Margin)</Label>
                <Input
                  value={data.issueDate || ''}
                  onChange={(e) => updateField('issueDate', e.target.value)}
                  placeholder="DD/MM/YYYY"
                  className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Details As On / Print Date (Back Margin)</Label>
                <Input
                  value={data.printDate || ''}
                  onChange={(e) => updateField('printDate', e.target.value)}
                  placeholder="DD/MM/YYYY"
                  className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs text-slate-300">Regional Address (पत्ता:)</Label>
                <textarea
                  rows={2}
                  value={data.regionalAddress || ''}
                  onChange={(e) => updateField('regionalAddress', e.target.value)}
                  placeholder="S/O: ..., पत्ता..."
                  className="w-full rounded-xl bg-[#0F1123] border border-slate-700 text-white text-xs p-2.5 focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs text-slate-300">English Address (Address:)</Label>
                <textarea
                  rows={2}
                  value={data.englishAddress || ''}
                  onChange={(e) => updateField('englishAddress', e.target.value)}
                  placeholder="S/O: ..., Village, District, State - PIN"
                  className="w-full rounded-xl bg-[#0F1123] border border-slate-700 text-white text-xs p-2.5 focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs text-slate-300">Bottom Tagline</Label>
                <div className="flex items-center gap-2 flex-wrap">
                  <Input
                    value={data.tagline ?? 'मेरा आधार, मेरी पहचान'}
                    onChange={(e) => updateField('tagline', e.target.value)}
                    className="h-8 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white flex-1 min-w-[200px]"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('tagline', 'मेरा आधार, मेरी पहचान')}
                    className="px-2 py-1 rounded-lg bg-[#0F1123] border border-slate-700 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    Hindi
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField('tagline', 'माझे आधार, माझी ओळख')}
                    className="px-2 py-1 rounded-lg bg-[#0F1123] border border-slate-700 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    Marathi
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-[#0F1123] border border-slate-800 text-xs text-slate-300 space-y-1">
                <p className="font-bold text-white flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#10B981]" />
                  Upload Custom Blank PVC Template (300 DPI CR80: 1011 × 638 px)
                </p>
                <p className="text-[11px] text-slate-400">
                  Uploaded templates are saved locally in your browser. You can also place{' '}
                  <code className="text-emerald-300">/public/templates/aadhaar-pvc-front.png</code> and{' '}
                  <code className="text-emerald-300">/public/templates/aadhaar-pvc-back.png</code> directly in the project.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#0F1123] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Front Blank Template</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        hasCustomFrontTemplate
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {hasCustomFrontTemplate ? 'Custom Loaded' : 'Default Engine'}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) onUploadTemplate('front', f)
                    }}
                    className="w-full text-xs text-slate-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#10B981] file:text-slate-950 hover:file:bg-emerald-400 cursor-pointer"
                  />
                </div>

                <div className="p-3 rounded-xl bg-[#0F1123] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Back Blank Template</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        hasCustomBackTemplate
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {hasCustomBackTemplate ? 'Custom Loaded' : 'Default Engine'}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) onUploadTemplate('back', f)
                    }}
                    className="w-full text-xs text-slate-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#10B981] file:text-slate-950 hover:file:bg-emerald-400 cursor-pointer"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={templateIncludesHeaderFooter}
                  onChange={(e) => onToggleTemplateHeaderFooter(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#10B981] border-slate-600 bg-[#0F1123]"
                />
                <span>
                  Uploaded blank template already includes Top Header, Bottom Red Line &amp; Footer
                </span>
              </label>

              {(hasCustomFrontTemplate || hasCustomBackTemplate) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onResetTemplates}
                  className="h-8 px-3 rounded-xl border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Custom Templates
                </Button>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="pt-2 border-t border-slate-800 shrink-0">
          <Button
            type="button"
            onClick={onClose}
            className="bg-[#10B981] hover:bg-emerald-400 text-slate-950 font-extrabold text-xs h-9 px-4 rounded-xl gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

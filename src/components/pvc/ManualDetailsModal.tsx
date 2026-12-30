'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FileText, Check } from 'lucide-react'

interface ManualDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  cardName: string
  isPan: boolean
  manualTitle: string
  setManualTitle: (v: string) => void
  manualName: string
  setManualName: (v: string) => void
  manualFatherName: string
  setManualFatherName: (v: string) => void
  manualIdNumber: string
  setManualIdNumber: (v: string) => void
  manualDob: string
  setManualDob: (v: string) => void
  manualGender: string
  setManualGender: (v: string) => void
  manualAddress: string
  setManualAddress: (v: string) => void
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void
}

export default function ManualDetailsModal({
  isOpen,
  onClose,
  cardName,
  isPan,
  manualTitle,
  setManualTitle,
  manualName,
  setManualName,
  manualFatherName,
  setManualFatherName,
  manualIdNumber,
  setManualIdNumber,
  manualDob,
  setManualDob,
  manualGender,
  setManualGender,
  manualAddress,
  setManualAddress,
  onPhotoUpload,
}: ManualDetailsModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg bg-[#171A30] border border-slate-700/80 text-white rounded-2xl p-5 shadow-2xl">
        <DialogHeader className="pb-2 border-b border-slate-800">
          <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#10B981]" />
            {cardName} — Card Text Details
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">
            Enter cardholder details and portrait photo to generate the CR80 layout.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
          {!isPan && (
            <div className="space-y-1">
              <Label className="text-xs text-slate-300">Card Header / Title</Label>
              <Input
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="e.g. STUDENT / EMPLOYEE ID"
                className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
              />
            </div>
          )}

          <div className="space-y-1">
            <Label className="text-xs text-slate-300">Passport Photo</Label>
            <input
              type="file"
              accept="image/*"
              onChange={onPhotoUpload}
              className="flex h-9 w-full bg-[#0F1123] border border-slate-700 text-white rounded-xl px-2 py-1.5 text-xs file:border-0 file:bg-emerald-500/20 file:text-emerald-300 file:rounded-md file:text-[10px] file:font-bold file:mr-2"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-slate-300">Full Name</Label>
            <Input
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Full Name"
              className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
            />
          </div>

          {isPan && (
            <div className="space-y-1">
              <Label className="text-xs text-slate-300">Father&apos;s Name</Label>
              <Input
                value={manualFatherName}
                onChange={(e) => setManualFatherName(e.target.value)}
                placeholder="Father's Name"
                className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
              />
            </div>
          )}

          <div className="space-y-1">
            <Label className="text-xs text-slate-300">ID / Card Number</Label>
            <Input
              value={manualIdNumber}
              onChange={(e) => setManualIdNumber(e.target.value)}
              placeholder={isPan ? 'ABCDE1234F' : 'e.g. MH0420230012345'}
              className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-slate-300">DOB (DD/MM/YYYY)</Label>
            <Input
              value={manualDob}
              onChange={(e) => setManualDob(e.target.value)}
              placeholder="01/01/1995"
              className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
            />
          </div>

          {!isPan && (
            <>
              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Gender</Label>
                <select
                  value={manualGender}
                  onChange={(e) => setManualGender(e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-700 bg-[#0F1123] text-white text-xs px-2 focus:outline-none focus:border-[#10B981]"
                >
                  <option value="MALE">MALE / पुरुष</option>
                  <option value="FEMALE">FEMALE / स्त्री</option>
                  <option value="TRANSGENDER">OTHER</option>
                </select>
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs text-slate-300">Full Address</Label>
                <Input
                  value={manualAddress}
                  onChange={(e) => setManualAddress(e.target.value)}
                  placeholder="Permanent Address Line, City, State - PIN"
                  className="h-9 text-xs rounded-xl bg-[#0F1123] border-slate-700 text-white"
                />
              </div>
            </>
          )}
        </div>

        <DialogFooter className="pt-2 border-t border-slate-800">
          <Button
            type="button"
            onClick={onClose}
            className="bg-[#10B981] hover:bg-emerald-400 text-slate-950 font-extrabold text-xs h-9 px-4 rounded-xl gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            Apply to Preview
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

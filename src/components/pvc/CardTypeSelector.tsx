'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import { CardTypeConfig } from '@/lib/pvcCardConfigs'
import { ChevronDown, Search, Star, Check } from 'lucide-react'

interface CardTypeSelectorProps {
  cards: CardTypeConfig[]
  selectedCardId: string
  onSelectCard: (cardId: string) => void
}

export default function CardTypeSelector({
  cards,
  selectedCardId,
  onSelectCard,
}: CardTypeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const quickPills = useMemo(() => cards.filter((c) => c.quickPill), [cards])
  const selectedCard = useMemo(
    () => cards.find((c) => c.id === selectedCardId) || cards[0],
    [cards, selectedCardId]
  )
  const isDropdownCardActive = !selectedCard.quickPill

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return cards
    return cards.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.shortLabel.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    )
  }, [cards, search])

  const mostUsedCards = useMemo(
    () => filteredCards.filter((c) => c.mostUsed),
    [filteredCards]
  )
  const otherCards = useMemo(
    () => filteredCards.filter((c) => !c.mostUsed),
    [filteredCards]
  )

  const handleSelect = (id: string) => {
    onSelectCard(id)
    setIsOpen(false)
    setSearch('')
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
        setSearch('')
      }
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative flex items-center gap-1.5 flex-wrap">
      {/* 3 Quick-Switch Pills: Aadhaar, PAN, DL */}
      {quickPills.map((card) => {
        const isActive = selectedCardId === card.id
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => handleSelect(card.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              isActive
                ? 'bg-[#10B981] text-slate-950 shadow-sm shadow-emerald-500/25'
                : 'bg-[#0F1123] text-slate-300 border border-slate-700/70 hover:border-slate-500 hover:text-white'
            }`}
          >
            {card.shortLabel}
          </button>
        )
      })}

      {/* Searchable Dropdown Trigger: All Cards (15) ▾ */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => {
            if (prev) setSearch('')
            return !prev
          })
        }}
        aria-expanded={isOpen}
        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer border ${
          isDropdownCardActive
            ? 'bg-emerald-500/15 text-emerald-300 border-[#10B981]/60'
            : 'bg-[#0F1123] text-slate-200 border-slate-700/70 hover:border-slate-500 hover:text-white'
        }`}
      >
        {isDropdownCardActive && (
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" />
        )}
        <span>
          {isDropdownCardActive
            ? `${selectedCard.shortLabel} • All (${cards.length})`
            : `All Cards (${cards.length})`}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-[#171A30] border border-slate-700/80 rounded-xl shadow-2xl z-50 overflow-hidden">
          {/* Search Input */}
          <div className="p-2.5 border-b border-slate-800 bg-[#0F1123]/80">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 15+ card types..."
                className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#171A30] border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#10B981]"
              />
            </div>
          </div>

          {/* Scrollable List */}
          <div className="max-h-64 overflow-y-auto dark-scrollbar p-1.5 space-y-2">
            {filteredCards.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No card types match &ldquo;{search}&rdquo;
              </div>
            ) : (
              <>
                {/* Most Used Pinned Section */}
                {mostUsedCards.length > 0 && (
                  <div>
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400/90 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-emerald-400/30" />
                      Most Used
                    </div>
                    <div className="space-y-0.5">
                      {mostUsedCards.map((card) => {
                        const isSelected = card.id === selectedCardId
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => handleSelect(card.id)}
                            className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                                : 'text-slate-200 hover:bg-slate-800/80'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="truncate">{card.name}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">
                                {card.category}
                              </span>
                            </div>
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Other Card Types */}
                {otherCards.length > 0 && (
                  <div>
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      More Card Formats
                    </div>
                    <div className="space-y-0.5">
                      {otherCards.map((card) => {
                        const isSelected = card.id === selectedCardId
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => handleSelect(card.id)}
                            className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                                : 'text-slate-200 hover:bg-slate-800/80'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="truncate">{card.name}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">
                                {card.category}
                              </span>
                            </div>
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

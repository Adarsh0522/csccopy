'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Printer,
  Wallet,
  User,
  HelpCircle,
  LogOut,
  Activity,
  IdCard,
  Loader2,
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useState, useEffect } from 'react'

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [pvcTitle, setPvcTitle] = useState('PVC Print')
  const [panTitle, setPanTitle] = useState('PAN Form Generator')

  // Track manual collapse/expand override per pathname;
  // /dashboard/pvc-print defaults automatically to collapsed 64px mini rail.
  const [manualOverride, setManualOverride] = useState<{
    pathname: string
    collapsed: boolean
  } | null>(null)

  const [hoveredTooltip, setHoveredTooltip] = useState<{
    label: string
    top: number
  } | null>(null)

  const defaultCollapsed = pathname === '/dashboard/pvc-print'
  const isCollapsed =
    manualOverride && manualOverride.pathname === pathname
      ? manualOverride.collapsed
      : defaultCollapsed

  const toggleCollapse = () => {
    setHoveredTooltip(null)
    setManualOverride({ pathname, collapsed: !isCollapsed })
  }

  useEffect(() => {
    const fetchCoreTitles = async () => {
      try {
        const { data } = await supabase
          .from('services')
          .select('title, form_schema')

        if (data && data.length > 0) {
          const pvc = data.find(
            (s: { title?: string; form_schema?: Array<{ core_tool?: string }> }) =>
              s.form_schema?.[0]?.core_tool === 'pvc_print' ||
              s.title?.toLowerCase().trim() === 'pvc print' ||
              (s.title?.toLowerCase().includes('pvc') &&
                (!s.form_schema || s.form_schema.length <= 1))
          )
          const pan = data.find(
            (s: { title?: string; form_schema?: Array<{ core_tool?: string }> }) =>
              s.form_schema?.[0]?.core_tool === 'pan_services' ||
              s.title?.toLowerCase().trim() === 'pan services' ||
              s.title?.toLowerCase().trim() === 'pan form generator' ||
              ((s.title?.toLowerCase().trim() === 'pan' ||
                s.title?.toLowerCase().startsWith('pan form')) &&
                (!s.form_schema || s.form_schema.length <= 1))
          )
          if (pvc?.title) setPvcTitle(pvc.title)
          if (pan?.title) setPanTitle(pan.title)
        }
      } catch (err) {
        console.error('Failed to load sidebar core titles:', err)
      }
    }
    fetchCoreTitles()
  }, [supabase])

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true)
      if (typeof window !== 'undefined') {
        localStorage.removeItem('temp_user')
      }
      await supabase.auth.signOut()
      router.push('/')
      router.refresh()
    } catch (error) {
      console.error('Logout error:', error)
      setIsLoggingOut(false)
    }
  }

  const menuLinks = [
    { name: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { name: pvcTitle, href: '/dashboard/pvc-print', icon: <Printer className="w-5 h-5" /> },
    { name: panTitle, href: '/dashboard/pan-services', icon: <IdCard className="w-5 h-5" /> },
  ]

  const generalLinks = [
    { name: 'Activity', href: '/dashboard/activity', icon: <Activity className="w-5 h-5" /> },
    { name: 'Wallet', href: '/dashboard/wallet', icon: <Wallet className="w-5 h-5" /> },
    { name: 'Profile', href: '/dashboard/profile', icon: <User className="w-5 h-5" /> },
    { name: 'Help', href: '/dashboard/help', icon: <HelpCircle className="w-5 h-5" /> },
  ]

  const handleTooltipEnter = (label: string, el: HTMLElement) => {
    if (!isCollapsed) return
    const rect = el.getBoundingClientRect()
    setHoveredTooltip({ label, top: rect.top + rect.height / 2 })
  }

  const handleTooltipLeave = () => {
    setHoveredTooltip(null)
  }

  return (
    <aside
      className={`${
        isCollapsed ? 'w-16 min-w-[64px]' : 'w-[276px] min-w-[276px]'
      } bg-[#13112c]/95 backdrop-blur-md flex flex-col no-print h-full relative border-r border-indigo-500/20 shrink-0 text-white shadow-xl transition-[width,min-width] duration-200 ease-out z-30`}
    >
      {/* Logo & Collapse Toggle Area */}
      <div
        className={`h-[72px] flex items-center shrink-0 border-b border-indigo-500/20 ${
          isCollapsed ? 'px-2 justify-center flex-col gap-1' : 'px-4 justify-between'
        }`}
      >
        {!isCollapsed ? (
          <>
            <Link href="/dashboard" className="flex items-center gap-3 group min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/30 border border-white/20 group-hover:scale-105 transition-transform shrink-0">
                <Zap className="w-5 h-5 text-white fill-white" />
              </div>
              <span className="text-2xl font-black tracking-tight text-white group-hover:text-purple-200 transition-colors truncate">
                CSCCopy
              </span>
            </Link>
            <button
              type="button"
              onClick={toggleCollapse}
              title="Collapse Sidebar"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-indigo-300 hover:text-white hover:bg-indigo-500/20 border border-transparent hover:border-indigo-400/30 transition-colors cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={toggleCollapse}
            title="Expand Sidebar"
            onMouseEnter={(e) => handleTooltipEnter('Expand Sidebar', e.currentTarget)}
            onMouseLeave={handleTooltipLeave}
            className="w-10 h-10 rounded-xl bg-indigo-950/80 hover:bg-emerald-500/20 border border-indigo-400/30 hover:border-emerald-400/50 flex items-center justify-center text-indigo-200 hover:text-emerald-300 transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <div
        className={`flex-1 overflow-y-auto custom-scrollbar ${
          isCollapsed ? 'px-2 py-3' : 'px-4'
        }`}
      >
        {/* MENU Section */}
        <div className={isCollapsed ? 'mb-4' : 'mb-8 mt-5'}>
          {!isCollapsed && (
            <h3 className="text-xs font-extrabold tracking-wider text-indigo-300/70 uppercase mb-3 px-4">
              Menu
            </h3>
          )}
          <nav className="space-y-1.5">
            {menuLinks.map((link) => {
              const isActive = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  title={isCollapsed ? link.name : undefined}
                  onMouseEnter={(e) => handleTooltipEnter(link.name, e.currentTarget)}
                  onMouseLeave={handleTooltipLeave}
                  className={`flex items-center rounded-xl transition-all duration-200 leading-tight ${
                    isCollapsed
                      ? 'justify-center w-11 h-11 mx-auto px-0'
                      : 'space-x-3.5 px-4 py-3'
                  } ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold shadow-lg shadow-emerald-500/25'
                      : 'text-indigo-100/85 font-semibold hover:bg-indigo-500/15 hover:text-white'
                  }`}
                >
                  <div className={`shrink-0 ${isActive ? 'text-white' : 'text-indigo-300'}`}>
                    {link.icon}
                  </div>
                  {!isCollapsed && (
                    <span className="text-[15px] font-bold leading-tight truncate min-w-0 flex-1">
                      {link.name}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Divider in collapsed rail */}
        {isCollapsed && <div className="h-px bg-indigo-500/20 mx-2 my-3" />}

        {/* GENERAL Section */}
        <div className={isCollapsed ? 'mb-4' : 'mb-8'}>
          {!isCollapsed && (
            <h3 className="text-xs font-extrabold tracking-wider text-indigo-300/70 uppercase mb-3 px-4">
              General
            </h3>
          )}
          <nav className="space-y-1.5">
            {generalLinks.map((link) => {
              const isActive = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  title={isCollapsed ? link.name : undefined}
                  onMouseEnter={(e) => handleTooltipEnter(link.name, e.currentTarget)}
                  onMouseLeave={handleTooltipLeave}
                  className={`flex items-center rounded-xl transition-all duration-200 leading-tight ${
                    isCollapsed
                      ? 'justify-center w-11 h-11 mx-auto px-0'
                      : 'space-x-3.5 px-4 py-3'
                  } ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold shadow-lg shadow-emerald-500/25'
                      : 'text-indigo-100/85 font-semibold hover:bg-indigo-500/15 hover:text-white'
                  }`}
                >
                  <div className={`shrink-0 ${isActive ? 'text-white' : 'text-indigo-300'}`}>
                    {link.icon}
                  </div>
                  {!isCollapsed && (
                    <span className="text-[15px] font-bold leading-tight truncate min-w-0 flex-1">
                      {link.name}
                    </span>
                  )}
                </Link>
              )
            })}

            {/* Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              title={isCollapsed ? 'Logout' : undefined}
              onMouseEnter={(e) => handleTooltipEnter('Logout', e.currentTarget)}
              onMouseLeave={handleTooltipLeave}
              className={`flex items-center rounded-xl transition-all duration-200 text-rose-300/90 font-bold hover:bg-rose-500/15 hover:text-rose-200 group cursor-pointer disabled:opacity-60 ${
                isCollapsed
                  ? 'justify-center w-11 h-11 mx-auto px-0'
                  : 'w-full space-x-3.5 px-4 py-3 text-left'
              }`}
            >
              <div className="shrink-0 text-rose-400 group-hover:text-rose-300">
                {isLoggingOut ? (
                  <Loader2 className="w-5 h-5 animate-spin text-rose-400" />
                ) : (
                  <LogOut className="w-5 h-5" />
                )}
              </div>
              {!isCollapsed && (
                <span className="text-[15px] leading-tight">
                  {isLoggingOut ? 'Logging out...' : 'Logout'}
                </span>
              )}
            </button>
          </nav>
        </div>
      </div>

      {/* Crisp Fixed Tooltip for Collapsed Mini Rail */}
      {isCollapsed && hoveredTooltip && (
        <div
          style={{ top: hoveredTooltip.top }}
          className="fixed left-[72px] -translate-y-1/2 z-50 pointer-events-none px-2.5 py-1.5 rounded-lg bg-[#171A30] border border-emerald-500/40 text-white text-xs font-bold shadow-xl whitespace-nowrap"
        >
          {hoveredTooltip.label}
        </div>
      )}
    </aside>
  )
}

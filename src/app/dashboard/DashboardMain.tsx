'use client'

import { usePathname } from 'next/navigation'

export function DashboardMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isPvcStudio = pathname === '/dashboard/pvc-print'

  return (
    <main
      className={
        isPvcStudio
          ? 'flex-1 min-w-0 min-h-0 relative bg-transparent overflow-y-auto min-[1180px]:overflow-hidden'
          : 'flex-1 min-w-0 overflow-auto relative p-6 lg:p-8 bg-transparent'
      }
    >
      {children}
    </main>
  )
}

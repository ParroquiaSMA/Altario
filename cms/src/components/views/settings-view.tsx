"use client"

import * as React from "react"
import { getSession, type Session } from "@/lib/auth"
import { AparienciaSettings } from "@/components/views/settings/apariencia-settings"
import { CatalogosSettings } from "@/components/views/settings/catalogos-settings"
import { CuentaSettings } from "@/components/views/settings/cuenta-settings"
import { DonacionesSettings } from "@/components/views/settings/donaciones-settings"
import { NotificacionesSettings } from "@/components/views/settings/notificaciones-settings"
import { UsuariosSettings } from "@/components/views/settings/usuarios-settings"

const NAV_ITEMS = [
  { id: "cuenta", title: "Mi cuenta", component: CuentaSettings },
  { id: "notificaciones", title: "Notificaciones", component: NotificacionesSettings },
  { id: "apariencia", title: "Apariencia", component: AparienciaSettings, adminOnly: true },
  { id: "catalogos", title: "Catálogos", component: CatalogosSettings },
  { id: "usuarios", title: "Usuarios", component: UsuariosSettings, adminOnly: true },
  { id: "donaciones", title: "Donaciones", component: DonacionesSettings, adminOnly: true },
]

export function SettingsView() {
  const [session, setSession] = React.useState<Session | null>(null)
  const [requestedSection, setRequestedSection] = React.useState("cuenta")

  React.useEffect(() => {
    getSession().then(setSession).catch(() => {})
  }, [])

  // La sección abierta se refleja en la URL (?tab=...)
  React.useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search)
      const tab = params.get("tab") || params.get("section") || window.location.hash.slice(1)
      setRequestedSection(tab || "cuenta")
    }
    syncFromUrl()
    window.addEventListener("popstate", syncFromUrl)
    window.addEventListener("hashchange", syncFromUrl)
    return () => {
      window.removeEventListener("popstate", syncFromUrl)
      window.removeEventListener("hashchange", syncFromUrl)
    }
  }, [])

  const items = NAV_ITEMS.filter((item) => !item.adminOnly || session?.rol === "admin")
  const { id: activeSection, component: Section } = items.find((item) => item.id === requestedSection) ?? items[0]

  const handleSectionChange = (section: string) => {
    setRequestedSection(section)
    const url = new URL(window.location.href)
    url.searchParams.set("tab", section)
    window.history.pushState({}, "", url)
  }

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden flex-1 min-h-0">
      {/* ── 2-Column Split Workspace ──────────────────────────── */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 h-full items-stretch overflow-hidden">
        {/* Mobile Settings Section Switcher */}
        <div className="flex md:hidden items-center justify-between gap-2 p-3 bg-muted/20 border-b shrink-0">
          <label className="text-xs font-medium text-muted-foreground">Sección:</label>
          <select
            value={activeSection}
            onChange={(e) => handleSectionChange(e.target.value)}
            className="flex-1 max-w-[220px] h-8 px-2 rounded-md border bg-background text-xs font-medium text-foreground focus:outline-none"
          >
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </div>

        {/* Desktop Settings Sidebar */}
        <aside className="hidden md:flex w-56 lg:w-64 shrink-0 border-r bg-muted/10 p-4 lg:p-6 flex-col overflow-y-auto h-full">
          <div className="w-full">
            <nav className="flex flex-col gap-1 w-full">
              {items.map((item) => {
                const isActive = activeSection === item.id

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSectionChange(item.id)}
                    className={`whitespace-nowrap text-left px-3 py-2 rounded-md text-xs sm:text-sm transition-colors cursor-pointer ${isActive
                      ? "bg-accent text-accent-foreground font-medium shadow-2xs"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      }`}
                  >
                    <span className="truncate">{item.title}</span>
                  </button>
                )
              })}
            </nav>
          </div>

        </aside>

        {/* Right Settings Content */}
        <main className="flex-1 w-full min-w-0 flex flex-col bg-background h-full min-h-0 overflow-hidden">
          {session && <Section />}
        </main>
      </div>
    </div>
  )
}

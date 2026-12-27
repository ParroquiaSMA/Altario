import * as React from "react"
import { AlertCircleIcon, CheckCircle2Icon } from "@/components/icons"

export type FeedbackState = { ok: boolean; msg: string } | null

/** Encabezado fijo y contenido desplazable de una sección de Configuración. */
export function SettingsPage({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col h-full min-h-0 w-full overflow-hidden">
      <div className="w-full px-6 py-4 border-b border-border bg-background shrink-0">
        <h2 className="text-base font-medium tracking-tight text-foreground">{title}</h2>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pb-28 md:pb-6">
        <div className="max-w-4xl divide-y divide-border">{children}</div>
      </div>
    </div>
  )
}

/** Bloque con la explicación a la izquierda y los controles a la derecha. */
export function SettingsBlock({
  title,
  description,
  badge,
  children,
}: {
  title: string
  description: React.ReactNode
  badge?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="grid gap-4 lg:grid-cols-[16rem_1fr] lg:gap-10 py-6">
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          {badge}
        </div>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{description}</p>
      </div>
      <div className="min-w-0 max-w-lg space-y-4">{children}</div>
    </section>
  )
}

export function Feedback({ value }: { value: FeedbackState }) {
  if (!value) return null
  const Icon = value.ok ? CheckCircle2Icon : AlertCircleIcon
  return (
    <div
      role={value.ok ? "status" : "alert"}
      className={`p-2.5 rounded-md text-xs flex items-start gap-2 border ${
        value.ok
          ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/20"
          : "bg-destructive/10 text-destructive border-destructive/20"
      }`}
    >
      <Icon className="size-4 shrink-0" />
      <span className="leading-relaxed">{value.msg}</span>
    </div>
  )
}

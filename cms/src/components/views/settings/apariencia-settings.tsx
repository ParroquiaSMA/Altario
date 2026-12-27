"use client"

import * as React from "react"
import {
  DEFAULT_BRANDING,
  applyBranding,
  isHexColor,
  loadBranding,
  saveBranding,
  softTone,
  type Branding,
} from "@/lib/branding"
import { fetchSiteConfigFromDb } from "@/lib/config"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ImageUpload } from "@/components/ui/image-upload"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Feedback, SettingsBlock, SettingsPage, type FeedbackState } from "./settings-page"

const COLORS: {
  key: "color_principal" | "color_menu"
  label: string
  hint: string
  options: [name: string, color: string][]
}[] = [
  {
    key: "color_principal",
    label: "Color principal",
    hint: "Botones, enlaces y gráficos",
    options: [
      ["Azul", "#16244A"],
      ["Celeste", "#1F6FA8"],
      ["Violeta", "#5B3A8C"],
      ["Bordó", "#7A1F32"],
      ["Terracota", "#A8512E"],
      ["Dorado", "#7A5C24"],
      ["Verde", "#22573F"],
      ["Negro", "#111111"],
    ],
  },
  {
    key: "color_menu",
    label: "Menú y fondos",
    hint: "Menú lateral, barras y recuadros. Con uno oscuro, los recuadros usan una versión clara.",
    options: [
      ["Azul claro", "#EEF2F9"],
      ["Gris", "#F4F4F5"],
      ["Blanco", "#FFFFFF"],
      ["Beige", "#F5F4F2"],
      ["Dorado claro", "#F9F3E4"],
      ["Rosado", "#FAF0F1"],
      ["Verde claro", "#EDF5F0"],
      ["Azul", "#16244A"],
      ["Bordó", "#5C1826"],
      ["Verde", "#1B4332"],
      ["Negro", "#111111"],
    ],
  },
]

export function AparienciaSettings() {
  const [draft, setDraft] = React.useState<Branding | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [feedback, setFeedback] = React.useState<FeedbackState>(null)
  const saved = React.useRef<Branding | null>(null)

  React.useEffect(() => {
    loadBranding()
      .then((branding) => {
        saved.current = branding
        setDraft(branding)
      })
      .catch(() => setFeedback({ ok: false, msg: "No se pudo cargar la apariencia. Recargá la página." }))
    // Al salir sin guardar, se descarta la vista previa
    return () => {
      if (saved.current) applyBranding(saved.current)
    }
  }, [])

  const update = (changes: Partial<Branding>) => {
    if (!draft) return
    const next = { ...draft, ...changes }
    setDraft(next)
    setFeedback(null)
    applyBranding(next)
  }

  /** Sin conexión con el almacenamiento, la carga devuelve la imagen entera como texto: no se guarda así. */
  const updateImage = (key: "logo_url" | "imagen_acceso", url: string) => {
    if (url.startsWith("data:")) setFeedback({ ok: false, msg: "No se pudo subir la imagen. Probá de nuevo." })
    else update({ [key]: url })
  }

  const copyFromWebsite = async () => {
    const { apariencia, parroquia } = await fetchSiteConfigFromDb()
    update({
      color_principal: apariencia.color_primario,
      color_menu: softTone(apariencia.color_primario),
      ...(parroquia.logo_url ? { logo_url: parroquia.logo_url } : {}),
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft) return
    if (COLORS.some(({ key }) => !isHexColor(draft[key]))) {
      setFeedback({ ok: false, msg: "Revisá los colores: tienen que ser como #16244A." })
      return
    }
    setSaving(true)
    try {
      saved.current = await saveBranding(draft)
      setDraft(saved.current)
      setFeedback({ ok: true, msg: "Apariencia guardada para todo el equipo." })
    } catch (err: any) {
      setFeedback({ ok: false, msg: err?.message || "No se pudo guardar la apariencia." })
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingsPage title="Apariencia" description="Logo, imagen y colores de este panel. No cambia el sitio web.">
      {draft ? (
        <form onSubmit={handleSave} className="divide-y divide-border">
          <SettingsBlock title="Marca" description="Se ve en el menú, en el inicio de sesión y en la pestaña del navegador.">
            <div className="space-y-1.5">
              <Label htmlFor="panel-nombre" className="text-xs">Nombre</Label>
              <Input
                id="panel-nombre"
                maxLength={40}
                placeholder={DEFAULT_BRANDING.nombre}
                value={draft.nombre}
                onChange={(e) => setDraft({ ...draft, nombre: e.target.value })}
                onBlur={() => applyBranding(draft)}
              />
            </div>
            <ImageUpload
              label="Logo"
              description="Mejor con fondo transparente. Si es apaisado, en los espacios chicos va el escudo de la parroquia. Sin logo se muestra la inicial del nombre."
              folder="logos"
              value={draft.logo_url}
              onChange={(url) => updateImage("logo_url", url)}
            />
            <div className="flex items-start gap-2.5">
              <Checkbox
                id="panel-solo-logo"
                checked={draft.solo_logo && Boolean(draft.logo_url)}
                disabled={!draft.logo_url}
                onCheckedChange={(solo_logo) => update({ solo_logo })}
              />
              <div>
                <Label htmlFor="panel-solo-logo" className="text-xs cursor-pointer">Mostrar solo el logo, sin el nombre</Label>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {draft.logo_url ? "En el menú y en el inicio de sesión. La pestaña del navegador conserva el nombre." : "Primero cargá un logo."}
                </p>
              </div>
            </div>
          </SettingsBlock>

          <SettingsBlock title="Inicio de sesión" description="La foto que acompaña al formulario para entrar.">
            <ImageUpload
              label="Imagen de fondo"
              description="Mejor si es vertical y de al menos 1200 px de alto. Sin imagen se usa una foto antigua del Cerro."
              folder="general"
              value={draft.imagen_acceso}
              onChange={(url) => updateImage("imagen_acceso", url)}
            />
          </SettingsBlock>

          <SettingsBlock title="Colores" description="Los cambios se ven al instante, pero no se aplican al equipo hasta guardar.">
            {COLORS.map(({ key, label, hint, options }) => (
              <fieldset key={key} className="space-y-2.5">
                <legend className="text-xs font-medium">{label}</legend>
                <p className="text-[11px] text-muted-foreground">{hint}</p>
                <div className="flex flex-wrap gap-2">
                  {options.map(([name, color]) => {
                    const selected = draft[key].toUpperCase() === color
                    return (
                      <button
                        key={color}
                        type="button"
                        title={name}
                        aria-label={`${label}: ${name}`}
                        aria-pressed={selected}
                        onClick={() => update({ [key]: color })}
                        style={{ backgroundColor: color }}
                        className={`size-8 rounded-full border border-foreground/15 cursor-pointer outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring ${
                          selected ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : ""
                        }`}
                      />
                    )
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label={`${label}: elegir otro`}
                    value={isHexColor(draft[key]) ? draft[key] : DEFAULT_BRANDING[key]}
                    onChange={(e) => update({ [key]: e.target.value.toUpperCase() })}
                    className="size-8 shrink-0 rounded-md border border-border bg-transparent p-1 cursor-pointer"
                  />
                  <Input
                    id={key}
                    aria-label={`${label}: código`}
                    maxLength={7}
                    spellCheck={false}
                    aria-invalid={!isHexColor(draft[key])}
                    value={draft[key]}
                    onChange={(e) => update({ [key]: e.target.value.trim() })}
                    className="w-28 font-mono"
                  />
                  <span className="text-[11px] text-muted-foreground">Otro color</span>
                </div>
              </fieldset>
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="button" size="sm" variant="outline" onClick={copyFromWebsite} className="cursor-pointer">
                Usar logo y colores de la web
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => update({ color_principal: DEFAULT_BRANDING.color_principal, color_menu: DEFAULT_BRANDING.color_menu })}
                className="cursor-pointer"
              >
                Restablecer colores
              </Button>
            </div>
          </SettingsBlock>

          <div className="py-6 space-y-4">
            <Feedback value={feedback} />
            <Button type="submit" size="sm" disabled={saving} className="cursor-pointer">
              {saving ? "Guardando..." : "Guardar cambios"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="py-6">
          <Feedback value={feedback} />
        </div>
      )}
    </SettingsPage>
  )
}

"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import {
  fetchSiteConfigFromDb,
  saveWebConfig,
  defaultSiteConfig,
  type SiteConfig,
} from "@/lib/config"
import { ImageUpload } from "@/components/ui/image-upload"
import { CheckIcon, Share2Icon, GlobeIcon } from "@/components/icons"

type TabKey = "identidad" | "parroco" | "contacto" | "redes" | "seo" | "apariencia"

interface TabMeta {
  id: TabKey
  label: string
  description: string
}

const TABS: TabMeta[] = [
  {
    id: "identidad",
    label: "Identidad y logo",
    description: "Nombre de la parroquia, diócesis, lema y logo.",
  },
  {
    id: "parroco",
    label: "Párroco",
    description: "Información pastoral del párroco a cargo, cargo y biografía.",
  },
  {
    id: "contacto",
    label: "Contacto y ubicación",
    description: "Ubicación geográfica, teléfonos de contacto, WhatsApp y horarios de secretaría.",
  },
  {
    id: "redes",
    label: "Redes sociales",
    description: "Enlaces a perfiles oficiales en redes sociales y canales de transmisión.",
  },
  {
    id: "seo",
    label: "Google y WhatsApp",
    description: "Cómo se ve la página en los buscadores y al compartir el enlace.",
  },
  {
    id: "apariencia",
    label: "Diseño y colores",
    description: "Personalización de colores primarios y portada del sitio web.",
  },
]

export function SitioSettings() {
  const [activeTab, setActiveTab] = React.useState<TabKey>("identidad")
  const [config, setConfig] = React.useState<SiteConfig>(defaultSiteConfig)
  const [mounted, setMounted] = React.useState(false)
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [savedSuccess, setSavedSuccess] = React.useState(false)
  React.useEffect(() => {
    setMounted(true)
    const params = new URLSearchParams(window.location.search)
    const tabParam = params.get("tab") as TabKey
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam)
    }

    fetchSiteConfigFromDb().then((data) => {
      setConfig(data)
      setLoading(false)
    }).catch(() => {
      setLoading(false)
    })
  }, [])

  React.useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search)
      const tabParam = params.get("tab") as TabKey
      if (tabParam && TABS.some((t) => t.id === tabParam)) {
        setActiveTab(tabParam)
      }
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  const handleTabChange = (tabId: TabKey) => {
    setActiveTab(tabId)
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      url.searchParams.set("tab", tabId)
      window.history.replaceState(null, "", url.toString())
    }
  }

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSaving(true)
    await saveWebConfig(config)

    try {
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        const bc = new BroadcastChannel("altario:site_config_sync")
        bc.postMessage({ type: "CONFIG_UPDATED", config })
        bc.close()
      }
    } catch { }

    setSaving(false)
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 2500)
  }

  const updateSection = <K extends keyof SiteConfig>(
    section: K,
    key: keyof SiteConfig[K],
    value: any
  ) => {
    setConfig((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }))
  }

  const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0]

  if (!mounted || loading) {
    return (
      <div className="flex flex-col md:flex-row min-h-full h-full items-stretch opacity-60">
        <aside className="w-full md:w-56 lg:w-64 shrink-0 border-b md:border-b-0 md:border-r bg-muted/10 p-2 sm:p-4 lg:p-6 overflow-x-auto md:overflow-y-auto">
          <div className="flex flex-row md:flex-col gap-1">
            {TABS.map((t) => (
              <div key={t.id} className="h-8 w-24 md:w-full rounded-md bg-muted/40 shrink-0" />
            ))}
          </div>
        </aside>
        <main className="flex-1 p-4 md:p-6 flex items-center justify-center">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-primary animate-pulse" />
            <span>Cargando configuración...</span>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="flex flex-col md:flex-row h-full min-h-0 items-stretch overflow-hidden flex-1">
      {/* ─── Mobile Section Switcher ─── */}
      <div className="flex md:hidden items-center justify-between gap-2 p-3 bg-muted/20 border-b shrink-0">
        <label className="text-xs font-medium text-muted-foreground">Sección:</label>
        <select
          value={activeTab}
          onChange={(e) => handleTabChange(e.target.value as TabKey)}
          className="flex-1 max-w-[220px] h-8 px-2 rounded-md border bg-background text-xs font-medium text-foreground focus:outline-none"
        >
          {TABS.map((tab) => (
            <option key={tab.id} value={tab.id}>
              {tab.label}
            </option>
          ))}
        </select>
      </div>

      {/* ─── Desktop Left Sub-Sidebar ─── */}
      <aside className="hidden md:flex w-56 lg:w-64 shrink-0 border-r bg-muted/10 p-4 lg:p-6 flex-col overflow-y-auto h-full">
        <div className="w-full">
          <nav className="flex flex-col gap-1 w-full">
            {TABS.map((tab) => {
              const isSelected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`whitespace-nowrap text-left px-3 py-2 rounded-md text-xs sm:text-sm transition-colors cursor-pointer ${isSelected
                    ? "bg-accent text-accent-foreground font-medium shadow-2xs"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>
      </aside>

      {/* ─── Right Content Panel ─── */}
      <main className="flex-1 w-full min-w-0 p-4 lg:p-6 space-y-6 overflow-y-auto h-full min-h-0 pb-28 md:pb-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 min-h-[57px]">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              {currentTab.label}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {currentTab.description}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {savedSuccess && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Guardado
              </span>
            )}
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving}
              size="sm"
              className="gap-1.5 cursor-pointer"
            >
              {saving ? (
                "Guardando..."
              ) : (
                <>
                  <CheckIcon className="size-4" />
                  Guardar cambios
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Tab Contents */}
        <div className="space-y-6 max-w-4xl">
          {/* IDENTIDAD Y LOGO */}
          {activeTab === "identidad" && (
            <div className="space-y-6">
              <Card className="p-0">
                <CardContent className="p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-foreground">Datos institucionales</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="grid gap-1.5">
                      <Label className="text-xs">Nombre oficial</Label>
                      <Input
                        required
                        value={config.parroquia.nombre}
                        onChange={(e) => updateSection("parroquia", "nombre", e.target.value)}
                        placeholder="Ej: Santa María de la Ayuda"
                      />
                    </div>

                    <div className="grid gap-1.5">
                      <Label className="text-xs">Diócesis</Label>
                      <Input
                        value={config.parroquia.diocesis}
                        onChange={(e) => updateSection("parroquia", "diocesis", e.target.value)}
                        placeholder="Ej: Diócesis de Buenos Aires"
                      />
                    </div>
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">Lema pastoral</Label>
                    <Input
                      value={config.parroquia.lema}
                      onChange={(e) => updateSection("parroquia", "lema", e.target.value)}
                      placeholder="Ej: Una comunidad de fe, esperanza y caridad"
                    />
                  </div>

                </CardContent>
              </Card>

              <Card className="p-0">
                <CardContent className="p-5 space-y-4">
                  <ImageUpload
                    value={config.parroquia.logo_url}
                    onChange={(url) => {
                      const next: SiteConfig = {
                        ...config,
                        parroquia: {
                          ...config.parroquia,
                          logo_url: url,
                          logo_tipo: (url ? "imagen" : "monograma") as "imagen" | "monograma",
                        },
                      }
                      setConfig(next)
                      saveWebConfig(next)
                    }}
                    onRemove={() => {
                      const next: SiteConfig = {
                        ...config,
                        parroquia: {
                          ...config.parroquia,
                          logo_url: "",
                          logo_tipo: "monograma" as const,
                        },
                      }
                      setConfig(next)
                      saveWebConfig(next)
                    }}
                    folder="logos"
                    label="Escudo o logotipo oficial"
                    description="Subí el escudo oficial de la parroquia. Si no hay imagen, la web creará un monograma con las iniciales automáticamente."
                    aspectRatio="square"
                  />
                </CardContent>
              </Card>
            </div>
          )}

          {/* PÁRROCO */}
          {activeTab === "parroco" && (
            <Card className="p-0">
              <CardContent className="p-5 space-y-4">
                <h3 className="text-sm font-semibold text-foreground">Información pastoral</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Nombre completo</Label>
                    <Input
                      value={config.parroco.nombre}
                      onChange={(e) => updateSection("parroco", "nombre", e.target.value)}
                      placeholder="Ej: Padre Martín Morales"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">Título o cargo</Label>
                    <Input
                      value={config.parroco.titulo}
                      onChange={(e) => updateSection("parroco", "titulo", e.target.value)}
                      placeholder="Ej: Párroco"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">Correo pastoral</Label>
                    <Input
                      type="email"
                      value={config.parroco.email}
                      onChange={(e) => updateSection("parroco", "email", e.target.value)}
                      placeholder="parroco@parroquia.org"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">Teléfono pastoral</Label>
                    <Input
                      value={config.parroco.telefono}
                      onChange={(e) => updateSection("parroco", "telefono", e.target.value)}
                      placeholder="+54 11 4000-0001"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <ImageUpload
                    value={config.parroco.foto_url}
                    onChange={(url) => {
                      const next: SiteConfig = {
                        ...config,
                        parroco: {
                          ...config.parroco,
                          foto_url: url,
                        },
                      }
                      setConfig(next)
                      saveWebConfig(next)
                    }}
                    onRemove={() => {
                      const next: SiteConfig = {
                        ...config,
                        parroco: {
                          ...config.parroco,
                          foto_url: "",
                        },
                      }
                      setConfig(next)
                      saveWebConfig(next)
                    }}
                    folder="parroco"
                    label="Foto oficial del sacerdote"
                    description="Fotografía oficial del párroco que se mostrará en la web."
                    aspectRatio="portrait"
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label className="text-xs">Mensaje pastoral / Biografía</Label>
                  <Textarea
                    rows={3}
                    value={config.parroco.biografia}
                    onChange={(e) => updateSection("parroco", "biografia", e.target.value)}
                    placeholder="Mensaje o reseña breve..."
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* CONTACTO Y UBICACIÓN */}
          {activeTab === "contacto" && (
            <Card className="p-0">
              <CardContent className="p-5 space-y-4">
                <h3 className="text-sm font-semibold text-foreground">Canales de contacto</h3>

                <div className="grid gap-1.5">
                  <Label className="text-xs">Dirección</Label>
                  <Input
                    value={config.contacto.direccion}
                    onChange={(e) => updateSection("contacto", "direccion", e.target.value)}
                    placeholder="Calle, número, esquina, ciudad"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Teléfono fijo</Label>
                    <Input
                      value={config.contacto.telefono || ""}
                      onChange={(e) => updateSection("contacto", "telefono", e.target.value)}
                      placeholder="Ej: 2311 0000"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">WhatsApp</Label>
                    <Input
                      value={config.contacto.whatsapp || ""}
                      onChange={(e) => updateSection("contacto", "whatsapp", e.target.value)}
                      placeholder="Ej: +598 99 123 456"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">Correo de secretaría</Label>
                    <Input
                      type="email"
                      value={config.contacto.email || ""}
                      onChange={(e) => updateSection("contacto", "email", e.target.value)}
                      placeholder="contacto@parroquia.org"
                    />
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <Label className="text-xs">Horarios de secretaría</Label>
                  <Input
                    value={config.contacto.horario_secretaria}
                    onChange={(e) => updateSection("contacto", "horario_secretaria", e.target.value)}
                    placeholder="Lun a vie 9:00 – 12:00 y 16:00 – 19:00 | Sábados 9:00 – 12:00"
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label className="text-xs">Cómo llegar</Label>
                  <Textarea
                    rows={2}
                    value={config.contacto.como_llegar}
                    onChange={(e) => updateSection("contacto", "como_llegar", e.target.value)}
                    placeholder="Líneas de transporte o referencias..."
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* REDES SOCIALES */}
          {activeTab === "redes" && (
            <Card className="p-0">
              <CardContent className="p-5 space-y-4">
                <h3 className="text-sm font-semibold text-foreground">Redes sociales</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Facebook</Label>
                    <Input
                      value={config.redes.facebook}
                      onChange={(e) => updateSection("redes", "facebook", e.target.value)}
                      placeholder="https://facebook.com/..."
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">Instagram</Label>
                    <Input
                      value={config.redes.instagram}
                      onChange={(e) => updateSection("redes", "instagram", e.target.value)}
                      placeholder="https://instagram.com/..."
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">YouTube</Label>
                    <Input
                      value={config.redes.youtube}
                      onChange={(e) => updateSection("redes", "youtube", e.target.value)}
                      placeholder="https://youtube.com/@..."
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">WhatsApp Link</Label>
                    <Input
                      value={config.redes.whatsapp}
                      onChange={(e) => updateSection("redes", "whatsapp", e.target.value)}
                      placeholder="https://wa.me/..."
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">Spotify / Podcast</Label>
                    <Input
                      value={config.redes.spotify}
                      onChange={(e) => updateSection("redes", "spotify", e.target.value)}
                      placeholder="https://open.spotify.com/..."
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* SEO Y METADATOS */}
          {activeTab === "seo" && (
            <div className="space-y-6">
              <Card className="p-0">
                <CardContent className="p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Título y descripción</h3>
                    <p className="text-xs text-muted-foreground">
                      Es lo que se lee en Google y al compartir el enlace por WhatsApp o Facebook.
                    </p>
                  </div>

                  <div className="grid gap-4">
                    <div className="grid gap-1.5">
                      <Label className="text-xs">Título de la página</Label>
                      <Input
                        value={config.seo?.titulo_sitio || ""}
                        onChange={(e) => updateSection("seo", "titulo_sitio", e.target.value)}
                        placeholder="Ej: Parroquia Santa María de la Ayuda — Montevideo"
                      />
                      <span className="text-[11px] text-muted-foreground">
                        También aparece en la pestaña del navegador.
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Descripción</Label>
                      <span className="text-[11px] text-muted-foreground">
                        {(config.seo?.descripcion || "").length}/160 caracteres
                      </span>
                    </div>
                    <Textarea
                      rows={3}
                      value={config.seo?.descripcion || ""}
                      onChange={(e) => updateSection("seo", "descripcion", e.target.value)}
                      placeholder="Breve resumen que aparece debajo del título en WhatsApp y Google..."
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-0">
                  <CardContent className="p-5 space-y-4">
                    <h3 className="text-sm font-semibold text-foreground">Ícono de la página</h3>
                    <ImageUpload
                      value={config.seo?.favicon_url || ""}
                      onChange={(url) => {
                        const next: SiteConfig = {
                          ...config,
                          seo: {
                            ...config.seo,
                            favicon_url: url,
                          },
                        }
                        setConfig(next)
                        saveWebConfig(next)
                      }}
                      onRemove={() => {
                        const next: SiteConfig = {
                          ...config,
                          seo: {
                            ...config.seo,
                            favicon_url: "",
                          },
                        }
                        setConfig(next)
                        saveWebConfig(next)
                      }}
                      folder="logos"
                      label="Ícono"
                      description="Imagen cuadrada que se ve en la pestaña del navegador."
                      aspectRatio="square"
                    />

                    <div className="pt-2">
                      <span className="text-xs font-medium text-muted-foreground block mb-1.5">Vista previa de pestaña:</span>
                      <div className="flex items-center gap-2 p-2 px-3 rounded-t-md bg-muted border border-b-0 w-fit text-xs">
                        {config.seo?.favicon_url ? (
                          <img src={config.seo.favicon_url} alt="Favicon" className="size-4 object-contain rounded-xs" />
                        ) : (
                          <GlobeIcon className="size-4 text-muted-foreground" />
                        )}
                        <span className="font-medium text-foreground truncate max-w-[180px]">
                          {config.seo?.titulo_sitio || config.parroquia.nombre}
                        </span>
                        <span className="text-[10px] text-muted-foreground">✕</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="p-0">
                  <CardContent className="p-5 space-y-4">
                    <h3 className="text-sm font-semibold text-foreground">Imagen para compartir</h3>
                    <ImageUpload
                      value={config.seo?.og_image_url || ""}
                      onChange={(url) => {
                        const next: SiteConfig = {
                          ...config,
                          seo: {
                            ...config.seo,
                            og_image_url: url,
                          },
                        }
                        setConfig(next)
                        saveWebConfig(next)
                      }}
                      onRemove={() => {
                        const next: SiteConfig = {
                          ...config,
                          seo: {
                            ...config.seo,
                            og_image_url: "",
                          },
                        }
                        setConfig(next)
                        saveWebConfig(next)
                      }}
                      folder="galeria"
                      label="Imagen destacada para redes"
                      description="Imagen que se visualiza automáticamente al enviar el link por WhatsApp o Facebook (mejor si es apaisada, de 1200 x 630)."
                      aspectRatio="video"
                    />

                    <div className="pt-2">
                      <span className="text-xs font-medium text-muted-foreground block mb-1.5">Vista previa al compartir en WhatsApp:</span>
                      <div className="border rounded-md overflow-hidden bg-card shadow-2xs max-w-sm">
                        {config.seo?.og_image_url ? (
                          <div className="h-32 w-full bg-muted overflow-hidden">
                            <img src={config.seo.og_image_url} alt="Vista previa" className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="h-20 w-full bg-muted/50 flex items-center justify-center text-xs text-muted-foreground">
                            <Share2Icon className="size-5 opacity-40 mr-1.5" /> Sin imagen personalizada
                          </div>
                        )}
                        <div className="p-2.5 space-y-0.5 bg-muted/20">
                          <span className="text-[10px] uppercase text-muted-foreground block truncate">
                            {config.dominio?.dominio_web || "santamariadelaayuda.org"}
                          </span>
                          <h4 className="text-xs font-semibold text-foreground line-clamp-1">
                            {config.seo?.titulo_sitio || config.parroquia.nombre}
                          </h4>
                          <p className="text-[11px] text-muted-foreground line-clamp-2">
                            {config.seo?.descripcion}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* DISEÑO Y COLORES */}
          {activeTab === "apariencia" && (
            <Card className="p-0">
              <CardContent className="p-5 space-y-4">
                <h3 className="text-sm font-semibold text-foreground">Paleta de colores</h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Color primario</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        className="size-8 rounded border border-border cursor-pointer shrink-0"
                        value={config.apariencia.color_primario}
                        onChange={(e) => updateSection("apariencia", "color_primario", e.target.value)}
                      />
                      <Input
                        value={config.apariencia.color_primario}
                        onChange={(e) => updateSection("apariencia", "color_primario", e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">Color de acento</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        className="size-8 rounded border border-border cursor-pointer shrink-0"
                        value={config.apariencia.color_acento}
                        onChange={(e) => updateSection("apariencia", "color_acento", e.target.value)}
                      />
                      <Input
                        value={config.apariencia.color_acento}
                        onChange={(e) => updateSection("apariencia", "color_acento", e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid gap-1.5">
                    <Label className="text-xs">Fondo portada</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        className="size-8 rounded border border-border cursor-pointer shrink-0"
                        value={config.apariencia.color_fondo_hero}
                        onChange={(e) => updateSection("apariencia", "color_fondo_hero", e.target.value)}
                      />
                      <Input
                        value={config.apariencia.color_fondo_hero}
                        onChange={(e) => updateSection("apariencia", "color_fondo_hero", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

        </div>
      </main>
    </div>
  )
}


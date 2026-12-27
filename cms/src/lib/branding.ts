import * as React from "react"
import { supabase } from "@/lib/supabase"

/** Apariencia del panel (no del sitio web). Se guarda en `configuracion`, clave "panel". */
export interface Branding {
  nombre: string
  logo_url: string
  /** Muestra el logo sin el nombre al lado. Solo tiene efecto si hay un logo. */
  solo_logo: boolean
  color_principal: string
  /** Menú lateral; de acá salen también los fondos suaves del panel. */
  color_menu: string
  /** Foto del inicio de sesión. Vacío: la foto por defecto. */
  imagen_acceso: string
}

export const DEFAULT_BRANDING: Branding = {
  nombre: "Santa María de la Ayuda",
  logo_url: "/img/logo.png",
  solo_logo: true,
  color_principal: "#16244A",
  color_menu: "#EEF2F9",
  imagen_acceso: "",
}

/** Escudo de la parroquia, para donde un logo apaisado no se leería. */
const PARISH_ICON = "/img/icono.png"
export const DEFAULT_LOGIN_IMAGE = "/img/acceso.jpg"

export const BRANDING_CACHE_KEY = "altario:apariencia"
export const THEME_STYLE_ID = "tema-panel"

// ── Colores ──────────────────────────────────────────────────────────────────

type Rgb = [number, number, number]

export const isHexColor = (value: unknown): value is string =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`

/** Mezcla `amount` (0 a 1) de `other` en `color`. */
function mix(color: string, other: string, amount: number): string {
  const b = toRgb(other)
  return toHex(toRgb(color).map((v, i) => v + (b[i] - v) * amount))
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Versión muy clara de un color, para fondos. */
export const softTone = (color: string) => mix("#FFFFFF", color, 0.07).toUpperCase()

const textOn = (background: string) =>
  contrast(background, "#FFFFFF") >= contrast(background, "#111111") ? "#FFFFFF" : "#111111"

/** Acerca el color a blanco o negro hasta que se lea bien sobre el fondo. */
function readableOn(color: string, background: string): string {
  const target = textOn(background)
  let result = color
  for (let i = 1; contrast(result, background) < 4.5 && i <= 20; i++) result = mix(color, target, i / 20)
  return result
}

const DARK_SURFACES = {
  secondary: "#181818",
  muted: "#1E1E1E",
  accent: "#262626",
  border: "rgba(255,255,255,0.08)",
  input: "rgba(255,255,255,0.12)",
}

/** Fondos suaves, bordes y resaltados del modo claro, en el tono del menú. */
function lightSurfaces(menu: string) {
  let tone = textOn(menu) === "#FFFFFF" ? softTone(menu) : menu
  // Con un menú casi blanco, estos fondos no se distinguirían de la página
  if (contrast(tone, "#FFFFFF") < 1.06) tone = mix(tone, "#111111", 0.04)
  const border = mix(tone, "#111111", 0.05)
  return { secondary: mix(tone, "#FFFFFF", 0.4), muted: tone, accent: tone, border, input: border }
}

function modeVariables(branding: Branding, dark: boolean): string {
  const primary = readableOn(branding.color_principal, dark ? "#111111" : "#FFFFFF")
  // De noche, un menú claro encandila: se usa solo si el color elegido es oscuro.
  const menuIsDark = textOn(branding.color_menu) === "#FFFFFF"
  const menu = dark && !menuIsDark ? "#1A1A1A" : branding.color_menu
  const menuText = textOn(menu)
  const menuPrimary = contrast(primary, menu) >= 3 ? primary : menuText

  return Object.entries({
    ...(dark ? DARK_SURFACES : lightSurfaces(branding.color_menu)),
    primary,
    "primary-foreground": textOn(primary),
    ring: primary,
    sidebar: menu,
    "sidebar-foreground": menuText,
    "sidebar-muted": mix(menuText, menu, 0.35),
    "sidebar-primary": menuPrimary,
    "sidebar-primary-foreground": textOn(menuPrimary),
    "sidebar-accent": mix(menu, menuPrimary, 0.12),
    "sidebar-accent-foreground": menuText,
    "sidebar-border": mix(menu, menuText, 0.12),
    "sidebar-ring": menuPrimary,
  })
    .map(([name, value]) => `--${name}:${value}`)
    .join(";")
}

export function buildThemeCss(branding: Branding): string {
  return `:root{${modeVariables(branding, false)}}.dark{${modeVariables(branding, true)}}`
}

// ── Estado compartido por toda la página ─────────────────────────────────────

/** Completa lo que falta y descarta colores inválidos: el CSS solo recibe #RRGGBB. */
function normalize(value: Partial<Branding> | null | undefined): Branding {
  const color = (key: "color_principal" | "color_menu") =>
    isHexColor(value?.[key]) ? value[key] : DEFAULT_BRANDING[key]
  // Vacío es una elección (sin logo); si nunca se configuró, va el de la parroquia
  const logo = (value?.logo_url ?? DEFAULT_BRANDING.logo_url).trim()
  return {
    nombre: value?.nombre?.trim() || DEFAULT_BRANDING.nombre,
    logo_url: logo,
    solo_logo: (value?.solo_logo ?? DEFAULT_BRANDING.solo_logo) && Boolean(logo),
    color_principal: color("color_principal"),
    color_menu: color("color_menu"),
    imagen_acceso: value?.imagen_acceso?.trim() || "",
  }
}

let current = DEFAULT_BRANDING
let icon = PARISH_ICON
let request: Promise<Branding> | null = null
const listeners = new Set<() => void>()

/** Usa el logo como ícono, salvo que sea apaisado. */
function updateIcon(logo: string) {
  const set = (url: string) => {
    if (logo !== current.logo_url) return
    icon = url
    document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']").forEach((link) => (link.href = url || PARISH_ICON))
    listeners.forEach((notify) => notify())
  }
  if (!logo) return set("")
  const image = new Image()
  image.onload = () => set(image.naturalWidth > image.naturalHeight * 1.5 ? PARISH_ICON : logo)
  image.onerror = () => set(PARISH_ICON)
  image.src = logo
}

/** Aplica la apariencia en la página sin guardarla (también sirve de vista previa). */
export function applyBranding(value: Partial<Branding>): Branding {
  current = normalize(value)
  const style = document.getElementById(THEME_STYLE_ID)
  if (style) style.textContent = buildThemeCss(current)
  updateIcon(current.logo_url)
  document.title = `${document.title.split(" — ")[0]} — ${current.nombre}`
  listeners.forEach((notify) => notify())
  return current
}

/** Guarda una copia local para que la próxima página abra ya con estos colores. */
function remember(branding: Branding) {
  try {
    localStorage.setItem(BRANDING_CACHE_KEY, JSON.stringify({ branding, css: buildThemeCss(branding) }))
  } catch {}
}

function readCache(): Branding | null {
  try {
    return normalize(JSON.parse(localStorage.getItem(BRANDING_CACHE_KEY) || "null")?.branding)
  } catch {
    return null
  }
}

async function fetchBranding(): Promise<Branding> {
  if (!supabase) return current
  const { data, error } = await supabase.from("configuracion").select("valor").eq("clave", "panel").maybeSingle()
  if (error) throw new Error(error.message)
  const branding = applyBranding(data?.valor ?? {})
  remember(branding)
  return branding
}

/** Apariencia guardada. Se consulta una vez por página. */
export function loadBranding(): Promise<Branding> {
  request ??= fetchBranding().catch((err) => {
    request = null
    throw err
  })
  return request
}

export async function saveBranding(value: Branding): Promise<Branding> {
  if (!supabase) throw new Error("No hay conexión con la base de datos.")
  const branding = normalize(value)
  const { error } = await supabase
    .from("configuracion")
    .upsert({ clave: "panel", valor: branding, updated_at: new Date().toISOString() }, { onConflict: "clave" })
  if (error) throw new Error(`No se pudo guardar la apariencia: ${error.message}`)
  request = Promise.resolve(branding)
  remember(branding)
  return applyBranding(branding)
}

/** Ícono cuadrado del panel; vacío si se quitó el logo. */
export const useBrandIcon = () =>
  React.useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => icon,
    () => PARISH_ICON
  )

export function useBranding(): Branding {
  const branding = React.useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => current,
    () => DEFAULT_BRANDING
  )
  React.useEffect(() => {
    if (request) return
    const cached = readCache()
    if (cached) applyBranding(cached)
    loadBranding().catch((err) => console.warn("[Apariencia]", err))
  }, [])
  return branding
}

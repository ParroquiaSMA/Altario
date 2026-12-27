import { supabase } from "@/lib/supabase"
import seedConfiguracion from "@/data/seeds/configuracion.json"

export interface ParroquiaConfig {
  nombre: string
  diocesis: string
  lema: string
  descripcion: string
  logo_tipo: "monograma" | "imagen"
  logo_iniciales: string
  logo_url: string
}

export interface ParrocoConfig {
  nombre: string
  titulo: string
  email: string
  telefono: string
  biografia: string
  foto_url: string
}

export interface ContactoConfig {
  direccion: string
  telefono: string
  whatsapp: string
  email: string
  horario_secretaria: string
  como_llegar: string
}

export interface RedesConfig {
  facebook: string
  instagram: string
  youtube: string
  whatsapp: string
  twitter: string
  spotify: string
}

export interface AparienciaConfig {
  color_primario: string
  color_acento: string
  color_fondo_hero: string
  mostrar_banner_anuncio: boolean
}

export interface DominioConfig {
  dominio_web: string
  subdominio_cms: string
  forzar_https: boolean
  proveedor_hosting: "vercel" | "cloudflare" | "netlify" | "custom"
  google_analytics_id: string
  google_search_console_id: string
}

export interface CuentaBancariaItem {
  id: string
  banco: string
  titular: string
  tipo_cuenta: string
  numero_cuenta: string
  identificacion_fiscal?: string
  referencia?: string
  activo?: boolean
}

export interface MedioDonacionItem {
  id: string
  titulo: string
  descripcion: string
  enlace?: string
  etiqueta_boton?: string
  activo?: boolean
}

export interface DonacionesConfig {
  mercadopago: {
    public_key: string
    activo: boolean
    modo?: "sandbox" | "produccion"
  }
  titulo_seccion: string
  mensaje: string
  cuentas_bancarias?: CuentaBancariaItem[]
  medios_donacion?: MedioDonacionItem[]
}

export interface HistoriaConfig {
  titulo: string
  bajada: string
  contenido_markdown: string
}

export interface SeoConfig {
  meta_titulo?: string
  titulo_sitio?: string
  meta_descripcion?: string
  descripcion?: string
  og_image_url?: string
  favicon_url?: string
  palabras_clave?: string
}

export interface SiteConfig {
  parroquia: ParroquiaConfig
  parroco: ParrocoConfig
  contacto: ContactoConfig
  donaciones: DonacionesConfig
  redes: RedesConfig
  historia: HistoriaConfig
  seo: SeoConfig
  apariencia: AparienciaConfig
  dominio: DominioConfig
}

export const defaultSiteConfig = seedConfiguracion as unknown as SiteConfig

let configMemory: SiteConfig | null = null

export function getLocalConfig(): SiteConfig {
  if (configMemory) return configMemory
  configMemory = { ...defaultSiteConfig }
  return configMemory
}

/** Dirección del sitio web público, según el dominio configurado. */
export function getPublicWebUrl(): string {
  const domain = getLocalConfig().dominio?.dominio_web || "santamariadelaayuda.org"
  return domain.startsWith("http") ? domain : `https://${domain}`
}

export function saveLocalConfig(config: SiteConfig): void {
  configMemory = config
}

/**
 * Obtiene la configuración directamente desde Supabase
 */
export async function fetchSiteConfigFromDb(): Promise<SiteConfig> {
  if (!supabase) return configMemory || defaultSiteConfig

  try {
    const { data, error } = await supabase.from("configuracion").select("clave, valor")
    if (error || !data || data.length === 0) return configMemory || defaultSiteConfig

    const configMap: Record<string, any> = {}
    data.forEach((row: any) => {
      configMap[row.clave] = row.valor
    })

    const merged: SiteConfig = {
      parroquia: configMap["parroquia"] ? { ...configMap["parroquia"] } : { ...defaultSiteConfig.parroquia },
      parroco: configMap["parroco"] ? { ...configMap["parroco"] } : { ...defaultSiteConfig.parroco },
      contacto: configMap["contacto"] ? { ...configMap["contacto"] } : { ...defaultSiteConfig.contacto },
      donaciones: configMap["donaciones"] ? { ...configMap["donaciones"] } : { ...defaultSiteConfig.donaciones },
      redes: configMap["redes"] ? { ...configMap["redes"] } : { ...defaultSiteConfig.redes },
      historia: configMap["historia"] ? { ...configMap["historia"] } : { ...defaultSiteConfig.historia },
      seo: configMap["seo"] ? { ...configMap["seo"] } : { ...defaultSiteConfig.seo },
      apariencia: configMap["apariencia"] ? { ...configMap["apariencia"] } : { ...defaultSiteConfig.apariencia },
      dominio: configMap["dominio"] ? { ...configMap["dominio"] } : { ...defaultSiteConfig.dominio },
    }

    configMemory = merged
    return merged
  } catch {
    return configMemory || defaultSiteConfig
  }
}

// ── Guardado ─────────────────────────────────────────────────────────────────
// Cada pantalla guarda solo sus secciones, para no pisar lo que no muestra.
// Las credenciales (Mercado Pago, Resend) no se editan en el panel: ver README.

async function saveSections(config: SiteConfig, sections: (keyof SiteConfig)[]): Promise<void> {
  if (supabase) {
    const updated_at = new Date().toISOString()
    const rows = sections.map((clave) => ({ clave, valor: config[clave], updated_at }))
    const { error } = await supabase.from("configuracion").upsert(rows, { onConflict: "clave" })
    if (error) throw new Error(`No se pudo guardar la configuración: ${error.message}`)
  }
  configMemory = config
  await syncConfigToFiles(config)
}

/** En desarrollo, deja la configuración en los archivos locales, sin credenciales. */
async function syncConfigToFiles(config: SiteConfig): Promise<void> {
  if (!import.meta.env.DEV) return
  const { access_token, webhook_secret, ...mercadopago } = (config.donaciones?.mercadopago ?? {}) as Record<string, unknown>
  await fetch("/api/config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...config, donaciones: { ...config.donaciones, mercadopago } }),
  }).catch(() => {})
}

/** Pantalla «Ajustes web». */
export const saveWebConfig = (config: SiteConfig) =>
  saveSections(config, ["parroquia", "parroco", "contacto", "redes", "seo", "apariencia"])

/** Ajustes → Donaciones. Solo administradores. */
export const saveDonacionesConfig = (config: SiteConfig) => saveSections(config, ["donaciones"])

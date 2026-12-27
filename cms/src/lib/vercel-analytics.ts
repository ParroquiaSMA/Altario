import { postApi } from "./api"

/** Datos de Vercel Web Analytics. Los consulta el servidor, que es quien tiene el token. */
export interface VercelTrafficTotals {
  visitors: number
  pageviews: number
}

export interface VercelDayPoint {
  timestamp: string
  visitors: number
  pageviews: number
}

export interface VercelPathEntry {
  requestPath: string
  visitors: number
  pageviews: number
}

export interface VercelDeviceEntry {
  deviceType: string
  visitors: number
  pageviews: number
}

export interface VercelReferrerEntry {
  referrerHostname: string
  visitors: number
  pageviews: number
}

export interface VercelAnalyticsData {
  totals: VercelTrafficTotals
  timeseries: VercelDayPoint[]
  topPages: VercelPathEntry[]
  devices: VercelDeviceEntry[]
  referrers: VercelReferrerEntry[]
}

export async function fetchVercelAnalytics(days: number): Promise<VercelAnalyticsData | null> {
  try {
    const { analytics } = await postApi<{ analytics: VercelAnalyticsData | null }>("/api/analytics", { days })
    return analytics
  } catch (err) {
    console.warn("[Analytics]", err)
    return null
  }
}

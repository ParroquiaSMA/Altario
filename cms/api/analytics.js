import { endpoint, getAdminClient, readBody, requireUser } from './_lib/servidor.js';

const BASE = 'https://api.vercel.com/v1/query/web-analytics/visits';

export default endpoint('POST', async (req) => {
  await requireUser(req, getAdminClient());

  const token = process.env.ANALYTICS_VERCEL_TOKEN;
  const teamId = process.env.ANALYTICS_VERCEL_TEAM_ID || process.env.PUBLIC_VERCEL_TEAM_ID;
  const projectId = process.env.ANALYTICS_VERCEL_PROJECT_ID || process.env.PUBLIC_VERCEL_WEB_PROJECT_ID;
  if (!token || !teamId || !projectId) return { analytics: null };

  // El plan Hobby de Vercel limita las consultas a los últimos 31 días
  const days = Math.min(Math.max(Math.trunc(Number(readBody(req).days)) || 7, 1), 30);
  const until = new Date();
  until.setHours(23, 59, 59, 999);
  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setHours(0, 0, 0, 0);

  const query = async (path, params = {}) => {
    const search = new URLSearchParams({
      teamId,
      projectId,
      since: since.toISOString(),
      until: until.toISOString(),
      ...params,
    });
    try {
      const res = await fetch(`${BASE}/${path}?${search}`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      if (!res.ok || json.error) {
        console.warn(`[Analytics] ${path}: HTTP ${res.status}`, json.error);
        return null;
      }
      return json.data;
    } catch (err) {
      console.warn(`[Analytics] ${path}:`, err);
      return null;
    }
  };

  const [totals, timeseries, pages, devices, referrers] = await Promise.all([
    query('count'),
    query('aggregate', { by: 'day', limit: String(days) }),
    query('aggregate', { by: 'requestPath', limit: '10' }),
    query('aggregate', { by: 'deviceType' }),
    query('aggregate', { by: 'referrerHostname', limit: '8' }),
  ]);
  if (!totals) return { analytics: null };

  const list = (value) => (Array.isArray(value) ? value : []);
  return {
    analytics: {
      totals: { visitors: totals.visitors ?? 0, pageviews: totals.pageviews ?? 0 },
      timeseries: list(timeseries),
      topPages: list(pages),
      devices: list(devices),
      referrers: list(referrers).filter((r) => r.referrerHostname !== ''),
    },
  };
});

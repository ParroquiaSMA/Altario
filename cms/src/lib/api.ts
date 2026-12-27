import { supabase } from "./supabase"

/** Llama a una función del servidor del CMS con la sesión actual. */
export async function postApi<T = {}>(path: string, body: unknown): Promise<T> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token
  const res = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.ok) throw new Error(data?.error || `Error ${res.status} del servidor.`)
  return data as T
}

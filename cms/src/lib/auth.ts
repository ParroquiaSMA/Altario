import { postApi } from "@/lib/api"
import { REMEMBER_KEY, supabase } from "@/lib/supabase"

export type Rol = "admin" | "editor" | "viewer"

export interface CMSUser {
  id: string
  nombre: string
  email: string
  rol: Rol
  status: "activo" | "inactivo"
  invitado_at: string | null
  activado_at: string | null
}

export interface Session {
  userId: string
  email: string
  nombre: string
  rol: Rol
}

export const MIN_PASSWORD_LENGTH = 8

type Result = { ok: true } | { ok: false; error: string }

const SIN_CONEXION = "No hay conexión con la base de datos."

function traducirError(message = ""): string {
  if (/invalid login credentials/i.test(message)) return "Correo o contraseña incorrectos."
  if (/rate limit|too many/i.test(message)) return "Demasiados intentos. Esperá unos minutos y probá de nuevo."
  if (/different from the old/i.test(message)) return "La contraseña nueva tiene que ser distinta de la actual."
  if (/weak|at least|pwned/i.test(message)) return "La contraseña es demasiado débil. Probá con una más larga."
  if (/expired|invalid/i.test(message)) return "El enlace venció o ya fue utilizado."
  if (/fetch|network/i.test(message)) return "No se pudo conectar con el servidor."
  return message || "Ocurrió un error inesperado."
}

// ── Sesión ───────────────────────────────────────────────────────────────────

let sessionPromise: Promise<Session | null> | null = null

async function loadSession(): Promise<Session | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  const authId = data.session?.user.id
  if (!authId) return null

  const { data: perfil, error } = await supabase
    .from("usuarios_cms")
    .select("id, nombre, email, rol, status")
    .eq("auth_user_id", authId)
    .maybeSingle()
  if (error) throw new Error(traducirError(error.message))
  if (!perfil || perfil.status !== "activo") return null
  return { userId: perfil.id, nombre: perfil.nombre, email: perfil.email, rol: perfil.rol }
}

/** Usuario actual, o null si no hay sesión válida. Se consulta una vez por página. */
export function getSession(): Promise<Session | null> {
  sessionPromise ??= loadSession().catch((err) => {
    sessionPromise = null
    throw err
  })
  return sessionPromise
}

export async function login(email: string, password: string, rememberMe = true): Promise<Result> {
  if (!supabase) return { ok: false, error: SIN_CONEXION }
  localStorage.setItem(REMEMBER_KEY, rememberMe ? "1" : "0")
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { ok: false, error: traducirError(error.message) }

  sessionPromise = null
  if (await getSession()) return { ok: true }
  await logout()
  return { ok: false, error: "Tu usuario no tiene acceso al panel. Consultá con el administrador." }
}

export async function logout(): Promise<void> {
  sessionPromise = null
  await supabase?.auth.signOut({ scope: "local" })
}

// ── Contraseñas ──────────────────────────────────────────────────────────────

export async function requestPasswordReset(email: string): Promise<Result> {
  try {
    await postApi("/api/recuperar", { email })
    return { ok: true }
  } catch (err: any) {
    return { ok: false, error: traducirError(err?.message) }
  }
}

let verifiedToken: string | null = null

/** Canjea el enlace del correo y define la contraseña. El usuario queda con la sesión iniciada. */
export async function setPasswordWithToken(tokenHash: string, password: string): Promise<Result> {
  if (!supabase) return { ok: false, error: SIN_CONEXION }

  // El enlace sirve una sola vez: si falla solo la contraseña, no hay que volver a canjearlo.
  if (verifiedToken !== tokenHash) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })
    if (error) return { ok: false, error: traducirError(error.message) }
    verifiedToken = tokenHash
  }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { ok: false, error: traducirError(error.message) }
  const { error: activationError } = await supabase.rpc("cms_marcar_activado")
  if (activationError) console.warn("[Auth] No se registró la activación:", activationError.message)
  sessionPromise = null
  return { ok: true }
}

export async function changeOwnPassword(current: string, next: string): Promise<Result> {
  if (!supabase) return { ok: false, error: SIN_CONEXION }
  const { data } = await supabase.auth.getUser()
  const email = data.user?.email
  if (!email) return { ok: false, error: "La sesión venció. Volvé a iniciar sesión." }

  const { error: currentError } = await supabase.auth.signInWithPassword({ email, password: current })
  if (currentError) {
    const invalid = /invalid login credentials/i.test(currentError.message)
    return { ok: false, error: invalid ? "La contraseña actual no es correcta." : traducirError(currentError.message) }
  }
  const { error } = await supabase.auth.updateUser({ password: next })
  return error ? { ok: false, error: traducirError(error.message) } : { ok: true }
}

// ── Usuarios (solo administradores; el servidor vuelve a validar el rol) ─────

export interface InviteResult {
  link: string
  emailSent: boolean
  emailError?: string
}

export async function fetchUsers(): Promise<CMSUser[]> {
  if (!supabase) throw new Error(SIN_CONEXION)
  const { data, error } = await supabase
    .from("usuarios_cms")
    .select("id, nombre, email, rol, status, invitado_at, activado_at")
    .order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data as CMSUser[]
}

const usuarios = <T = {}>(accion: string, datos: object) => postApi<T>("/api/usuarios", { accion, ...datos })

export const createUser = (datos: { nombre: string; email: string; rol: Rol; enviar: boolean }) =>
  usuarios<InviteResult>("crear", datos)

export const inviteUser = (id: string, enviar: boolean) => usuarios<InviteResult>("invitar", { id, enviar })

export const updateUser = (id: string, cambios: Partial<Pick<CMSUser, "nombre" | "email" | "rol" | "status">>) =>
  usuarios("actualizar", { id, ...cambios })

export const setUserPassword = (id: string, password: string) => usuarios("password", { id, password })

export const deleteUser = (id: string) => usuarios("eliminar", { id })

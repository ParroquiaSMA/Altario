"use client"

import * as React from "react"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  EyeIcon,
  EyeOffIcon,
  InfoIcon,
} from "@/components/icons"
import {
  MIN_PASSWORD_LENGTH,
  getSession,
  login,
  requestPasswordReset,
  setPasswordWithToken,
} from "@/lib/auth"
import { DEFAULT_LOGIN_IMAGE, loadBranding, useBranding } from "@/lib/branding"
import { BrandLogo } from "@/components/common/brand-logo"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type View = "login" | "forgot" | "reset"

function Notice({ tone, children }: { tone: "error" | "success" | "info"; children: React.ReactNode }) {
  const styles = {
    error: "p-3 bg-destructive/10 border-destructive/20 text-destructive",
    success: "p-3 bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400",
    info: "p-3.5 bg-muted/60 border-border text-muted-foreground",
  }[tone]
  const Icon = { error: AlertCircleIcon, success: CheckCircle2Icon, info: InfoIcon }[tone]
  return (
    <div
      role={tone === "error" ? "alert" : tone === "success" ? "status" : undefined}
      className={`rounded-md border text-xs flex items-start gap-2.5 leading-relaxed ${styles}`}
    >
      <Icon className="size-4 shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  )
}

function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [visible, setVisible] = React.useState(false)
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} required className="h-9.5 text-sm pr-9" />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Ocultar contraseña" : "Ver contraseña"}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors cursor-pointer"
      >
        {visible ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
      </button>
    </div>
  )
}

function SubmitButton({ loading, loadingText, children }: { loading: boolean; loadingText: string; children: string }) {
  return (
    <Button type="submit" disabled={loading} className="w-full h-9.5 text-sm font-medium cursor-pointer">
      {loading && (
        <span className="size-3.5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
      )}
      {loading ? loadingText : children}
    </Button>
  )
}

/** Foto elegida en Ajustes → Apariencia. Espera a saber cuál es para no mostrar antes la de por defecto. */
function LoginImage() {
  const { imagen_acceso } = useBranding()
  const [ready, setReady] = React.useState(false)
  const [broken, setBroken] = React.useState("")

  React.useEffect(() => {
    loadBranding().catch(() => {}).finally(() => setReady(true))
  }, [])

  return (
    <div className="h-36 md:h-full md:w-[44%] lg:w-1/2 shrink-0 bg-muted">
      {ready && (
        <img
          src={imagen_acceso && imagen_acceso !== broken ? imagen_acceso : DEFAULT_LOGIN_IMAGE}
          alt=""
          onError={() => setBroken(imagen_acceso)}
          className="size-full object-cover animate-in fade-in duration-300"
        />
      )}
    </div>
  )
}

export function LoginView() {
  const { nombre, logo_url, solo_logo } = useBranding()
  const [view, setView] = React.useState<View>("login")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmation, setConfirmation] = React.useState("")
  const [rememberMe, setRememberMe] = React.useState(true)
  const [link, setLink] = React.useState<{ token: string; isInvite: boolean } | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState("")
  const [success, setSuccess] = React.useState("")

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    const token = params.get("token_hash")
    if (token) {
      setLink({ token, isInvite: params.has("invitacion") })
      setView("reset")
      return
    }
    getSession()
      .then((session) => session && window.location.replace("/"))
      .catch(() => {})
  }, [])

  const goTo = (next: View) => {
    if (view === "reset") window.history.replaceState({}, "", "/login")
    setError("")
    setSuccess("")
    setPassword("")
    setConfirmation("")
    setView(next)
  }

  /** Ejecuta una acción del formulario mostrando carga y errores. */
  const submit =
    (action: () => Promise<{ ok: true } | { ok: false; error: string }>, onSuccess: () => void) =>
    async (e: React.FormEvent) => {
      e.preventDefault()
      setError("")
      setSuccess("")
      setLoading(true)
      try {
        const result = await action()
        if (result.ok) onSuccess()
        else setError(result.error)
      } catch {
        setError("No se pudo conectar con el servidor. Probá de nuevo.")
      } finally {
        setLoading(false)
      }
    }

  const handleLogin = submit(
    () => login(email.trim(), password, rememberMe),
    () => window.location.replace("/")
  )

  const handleForgot = submit(
    () => requestPasswordReset(email.trim()),
    () => setSuccess("Si el correo está registrado, en un minuto te llega un enlace para crear una contraseña nueva.")
  )

  const handleReset = submit(
    async () => {
      if (password.length < MIN_PASSWORD_LENGTH)
        return { ok: false, error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.` }
      if (password !== confirmation) return { ok: false, error: "Las contraseñas no coinciden." }
      return setPasswordWithToken(link!.token, password)
    },
    () => window.location.replace("/")
  )

  const messages = (error || success) && (
    <div className="mt-4">
      <Notice tone={error ? "error" : "success"}>{error || success}</Notice>
    </div>
  )
  const backToLogin = (
    <div className="pt-4 border-t border-border">
      <Button type="button" variant="outline" onClick={() => goTo("login")} className="w-full h-9 text-xs cursor-pointer">
        <ArrowLeftIcon className="size-3.5" />
        Volver a iniciar sesión
      </Button>
    </div>
  )

  return (
    <div className="h-dvh w-full overflow-y-auto md:overflow-hidden flex flex-col md:flex-row bg-background text-foreground font-sans">
      <LoginImage />

      {/* Formularios */}
      <div className="flex-1 md:h-full flex flex-col justify-center items-center p-6 sm:p-12 lg:p-16 md:overflow-y-auto">
        <div className="w-full max-w-[380px]">
          <div className="flex items-center gap-2.5 mb-8">
            {solo_logo ? (
              <img src={logo_url} alt={nombre} className="h-16 max-w-full object-contain object-left" />
            ) : (
              <>
                <BrandLogo className="size-9 bg-primary text-primary-foreground text-base" />
                <span className="text-sm font-medium">{nombre}</span>
              </>
            )}
          </div>
          {view === "login" && (
            <>
              <h2 className="text-2xl font-semibold tracking-tight">Iniciar sesión</h2>
              <p className="text-sm text-muted-foreground mt-1">Entrá con el correo con el que te dieron de alta.</p>
              {messages}

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email" className="text-xs">Correo</Label>
                  <Input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nombre@parroquia.org"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-9.5 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="login-password" className="text-xs">Contraseña</Label>
                    <button
                      type="button"
                      onClick={() => goTo("forgot")}
                      className="text-xs text-primary hover:text-primary/80 transition-colors cursor-pointer"
                    >
                      ¿La olvidaste?
                    </button>
                  </div>
                  <PasswordInput
                    id="login-password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-0.5 pb-1">
                  <Checkbox id="remember-me" checked={rememberMe} onCheckedChange={setRememberMe} />
                  <Label htmlFor="remember-me" className="text-xs text-muted-foreground font-normal cursor-pointer">
                    Mantener la sesión en esta computadora
                  </Label>
                </div>

                <SubmitButton loading={loading} loadingText="Entrando...">Entrar</SubmitButton>
              </form>

              <div className="mt-5">
                <Notice tone="info">¿Aún no tenés cuenta? Pedile una invitación al administrador de la parroquia.</Notice>
              </div>
            </>
          )}

          {view === "forgot" && (
            <>
              <h2 className="text-2xl font-semibold tracking-tight">Recuperar el acceso</h2>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                Te mandamos un enlace para crear una contraseña nueva.
              </p>
              {messages}

              <form onSubmit={handleForgot} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="forgot-email" className="text-xs">Correo de tu cuenta</Label>
                  <Input
                    id="forgot-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nombre@parroquia.org"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-9.5 text-sm"
                  />
                </div>
                <SubmitButton loading={loading} loadingText="Enviando enlace...">Enviar el enlace</SubmitButton>
                <Notice tone="info">Si no lo ves, revisá también la carpeta de correo no deseado.</Notice>
                {backToLogin}
              </form>
            </>
          )}

          {view === "reset" && (
            <>
              <h2 className="text-2xl font-semibold tracking-tight">
                {link?.isInvite ? "Creá tu contraseña" : "Restablecer contraseña"}
              </h2>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                {link?.isInvite
                  ? "Es el último paso para empezar."
                  : "Ingresá tu nueva contraseña para volver a entrar."}
              </p>
              {messages}

              <form onSubmit={handleReset} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reset-password" className="text-xs">Nueva contraseña</Label>
                  <PasswordInput
                    id="reset-password"
                    autoComplete="new-password"
                    placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reset-confirmation" className="text-xs">Repetir contraseña</Label>
                  <PasswordInput
                    id="reset-confirmation"
                    autoComplete="new-password"
                    placeholder="Repetí la contraseña"
                    value={confirmation}
                    onChange={(e) => setConfirmation(e.target.value)}
                  />
                </div>
                <SubmitButton loading={loading} loadingText="Guardando...">Guardar y entrar</SubmitButton>
                {error && (
                  <Button type="button" variant="outline" onClick={() => goTo("forgot")} className="w-full h-9 text-xs cursor-pointer">
                    Pedir un enlace nuevo
                  </Button>
                )}
                {backToLogin}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

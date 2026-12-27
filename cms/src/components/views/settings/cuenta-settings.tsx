"use client"

import * as React from "react"
import { MIN_PASSWORD_LENGTH, changeOwnPassword, getSession, type Session } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Feedback, SettingsBlock, SettingsPage, type FeedbackState } from "./settings-page"

const ROL_LABEL = { admin: "Administrador", editor: "Editor", viewer: "Solo lectura" }

export function CuentaSettings() {
  const [session, setSession] = React.useState<Session | null>(null)
  const [actual, setActual] = React.useState("")
  const [nueva, setNueva] = React.useState("")
  const [confirmar, setConfirmar] = React.useState("")
  const [feedback, setFeedback] = React.useState<FeedbackState>(null)
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    getSession().then(setSession).catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (nueva.length < MIN_PASSWORD_LENGTH) {
      setFeedback({ ok: false, msg: `La contraseña nueva debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.` })
      return
    }
    if (nueva !== confirmar) {
      setFeedback({ ok: false, msg: "Las contraseñas nuevas no coinciden." })
      return
    }

    setSaving(true)
    setFeedback(null)
    try {
      const result = await changeOwnPassword(actual, nueva)
      if (!result.ok) {
        setFeedback({ ok: false, msg: result.error })
        return
      }
      setFeedback({ ok: true, msg: "Contraseña actualizada." })
      setActual("")
      setNueva("")
      setConfirmar("")
    } catch {
      setFeedback({ ok: false, msg: "No se pudo conectar con el servidor." })
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingsPage title="Mi cuenta" description="Tus datos de acceso al panel.">
      <SettingsBlock title="Perfil" description="Estos datos los edita un administrador desde «Usuarios».">
        <dl className="grid grid-cols-[5rem_1fr] gap-y-2 text-sm">
          <dt className="text-muted-foreground">Nombre</dt>
          <dd className="truncate">{session?.nombre ?? "—"}</dd>
          <dt className="text-muted-foreground">Correo</dt>
          <dd className="truncate">{session?.email ?? "—"}</dd>
          <dt className="text-muted-foreground">Rol</dt>
          <dd>{session ? ROL_LABEL[session.rol] : "—"}</dd>
        </dl>
      </SettingsBlock>

      <SettingsBlock title="Contraseña" description="Usá una contraseña que no tengas en otro sitio.">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pass-actual" className="text-xs">Contraseña actual</Label>
            <Input id="pass-actual" type="password" required autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="pass-nueva" className="text-xs">Nueva contraseña</Label>
              <Input id="pass-nueva" type="password" required autoComplete="new-password" placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`} value={nueva} onChange={(e) => setNueva(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pass-confirmar" className="text-xs">Repetir contraseña</Label>
              <Input id="pass-confirmar" type="password" required autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
            </div>
          </div>
          <Feedback value={feedback} />
          <Button type="submit" size="sm" disabled={saving} className="cursor-pointer">
            {saving ? "Guardando..." : "Cambiar contraseña"}
          </Button>
        </form>
      </SettingsBlock>
    </SettingsPage>
  )
}

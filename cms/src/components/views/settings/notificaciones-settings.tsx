"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SettingsBlock, SettingsPage } from "./settings-page"

const PERMISSION_LABEL: Record<NotificationPermission, string> = {
  granted: "Activas",
  denied: "Bloqueadas",
  default: "Sin activar",
}

export function NotificacionesSettings() {
  const [permission, setPermission] = React.useState<NotificationPermission>("default")

  React.useEffect(() => {
    if (typeof Notification !== "undefined") {
      setPermission(Notification.permission)
    }
  }, [])

  const handleRequest = async () => {
    if (typeof Notification === "undefined") {
      alert("Tu navegador no soporta notificaciones.")
      return
    }
    const perm = await Notification.requestPermission()
    setPermission(perm)
    if (perm === "granted") {
      testNotification()
    }
  }

  const testNotification = async () => {
    try {
      const { playDonationChime, sendLocalNotification } = await import("@/components/common/notifications-manager")
      playDonationChime()
      await sendLocalNotification("Prueba de Notificación", {
        body: "¡Las notificaciones en tiempo real están funcionando perfectamente!",
        url: "/donaciones",
      })
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <SettingsPage title="Notificaciones" description="Avisos en este dispositivo e instalación de la aplicación.">
      <SettingsBlock
        title="Avisos en este dispositivo"
        description="Un sonido y una notificación cada vez que entra una donación o un mensaje, con el panel abierto."
        badge={
          <Badge variant="outline" className={permission === "granted" ? "text-emerald-600 border-emerald-500/30" : "text-muted-foreground"}>
            {PERMISSION_LABEL[permission]}
          </Badge>
        }
      >
        {permission === "denied" ? (
          <p className="text-xs text-muted-foreground leading-relaxed">
            El navegador las tiene bloqueadas. Habilitalas desde los permisos del sitio, junto a la barra de direcciones, y recargá la página.
          </p>
        ) : permission === "granted" ? (
          <Button type="button" size="sm" variant="outline" onClick={testNotification} className="cursor-pointer">
            Probar notificación
          </Button>
        ) : (
          <Button type="button" size="sm" onClick={handleRequest} className="cursor-pointer">
            Activar notificaciones
          </Button>
        )}
      </SettingsBlock>

      <SettingsBlock title="Instalar en el celular" description="El panel queda como una aplicación más en la pantalla de inicio.">
        <ul className="text-xs text-muted-foreground space-y-2 leading-relaxed">
          <li><strong className="text-foreground font-medium">iPhone (Safari):</strong> tocá Compartir y elegí «Agregar a pantalla de inicio».</li>
          <li><strong className="text-foreground font-medium">Android (Chrome):</strong> tocá el menú de tres puntos y elegí «Instalar aplicación».</li>
        </ul>
      </SettingsBlock>
    </SettingsPage>
  )
}

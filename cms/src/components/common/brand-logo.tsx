import { useBrandIcon, useBranding } from "@/lib/branding"
import { cn } from "@/lib/utils"

/** Logo del panel, o la inicial del nombre si no hay uno cargado. */
export function BrandLogo({ className }: { className?: string }) {
  const { nombre } = useBranding()
  const icon = useBrandIcon()
  if (icon) return <img src={icon} alt="" className={cn("shrink-0 rounded-md object-contain", className, "bg-transparent")} />
  return (
    <div className={cn("flex shrink-0 items-center justify-center rounded-md font-semibold", className)}>
      {nombre.charAt(0).toUpperCase()}
    </div>
  )
}

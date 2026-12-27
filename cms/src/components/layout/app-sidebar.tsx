import * as React from "react"
import { NavDocuments } from "@/components/layout/nav-documents"
import { NavMain } from "@/components/layout/nav-main"
import { NavSecondary } from "@/components/layout/nav-secondary"
import { NavUser } from "@/components/layout/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  LayoutDashboardIcon,
  ClockIcon,
  MegaphoneIcon,
  ImagesIcon,
  MailIcon,
  ExternalLinkIcon,
  SettingsIcon,
  LayoutTemplate,
  BookOpenIcon,
  UsersIcon,
  HeartHandshakeIcon,
  NewspaperIcon,
} from "@/components/icons"
import { BrandLogo } from "@/components/common/brand-logo"
import { useBranding } from "@/lib/branding"
import { getPublicWebUrl } from "@/lib/config"

const NAV_MAIN = [
  { title: "Dashboard", url: "/", icon: <LayoutDashboardIcon /> },
  { title: "Mensajes", url: "/mensajes", icon: <MailIcon /> },
]

const NAV_SITIO_WEB = [
  { name: "Blog", url: "/blog", icon: <NewspaperIcon /> },
  { name: "Horarios", url: "/horarios", icon: <ClockIcon /> },
  { name: "Avisos", url: "/avisos", icon: <MegaphoneIcon /> },
  { name: "Galería", url: "/galeria", icon: <ImagesIcon /> },
  { name: "Sacramentos", url: "/sacramentos", icon: <BookOpenIcon /> },
  { name: "Comunidad", url: "/comunidad", icon: <UsersIcon /> },
  { name: "Donaciones", url: "/donaciones", icon: <HeartHandshakeIcon /> },
  { name: "Ajustes web", url: "/settings-web", icon: <LayoutTemplate /> },
]

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  currentPath?: string
  user?: { name: string; email: string; avatar?: string }
}

export function AppSidebar({
  currentPath = "/",
  user,
  ...props
}: AppSidebarProps) {
  const { nombre, logo_url, solo_logo } = useBranding()
  const [webUrl, setWebUrl] = React.useState("https://santamariadelaayuda.org")

  React.useEffect(() => {
    setWebUrl(getPublicWebUrl())
  }, [])

  const navSecondary = [
    { title: "Ver web", url: webUrl, icon: <ExternalLinkIcon />, target: "_blank" },
    { title: "Ajustes", url: "/settings", icon: <SettingsIcon /> },
  ]

  const resolvedUser = user ?? {
    name: "Secretaría Parroquial",
    email: "secretaria@santamariadelaayuda.org",
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip={nombre} render={<a href="/" />}>
              {solo_logo ? (
                <>
                  <img
                    src={logo_url}
                    alt={nombre}
                    className="h-10 max-w-full object-contain object-left group-data-[collapsible=icon]:hidden"
                  />
                  <BrandLogo className="size-8 hidden group-data-[collapsible=icon]:block" />
                </>
              ) : (
                <>
                  <BrandLogo className="size-8 bg-primary text-primary-foreground text-sm" />
                  <div className="grid flex-1 text-start text-sm leading-tight">
                    <span className="truncate font-semibold">{nombre}</span>
                    <span className="truncate text-xs text-muted-foreground">Panel de administración</span>
                  </div>
                </>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavMain items={NAV_MAIN} currentPath={currentPath} />
        <NavDocuments items={NAV_SITIO_WEB} title="Sitio web" currentPath={currentPath} />
        <NavSecondary items={navSecondary} currentPath={currentPath} className="mt-auto" />
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={resolvedUser} />
      </SidebarFooter>
    </Sidebar>
  )
}

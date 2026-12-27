import * as React from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  Edit3Icon,
  EllipsisVerticalIcon,
} from "@/components/icons"
import {
  getAvisos,
  fetchAvisosFromDb,
  addAviso,
  updateAviso,
  deleteAviso,
  type AvisoItem,
} from "@/lib/data-store"

export function AvisosView() {
  const [avisos, setAvisos] = React.useState<AvisoItem[]>([])
  const [searchTerm, setSearchTerm] = React.useState("")
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [editingItem, setEditingItem] = React.useState<AvisoItem | null>(null)

  const [fecha, setFecha] = React.useState("")
  const [titulo, setTitulo] = React.useState("")
  const [descripcion, setDescripcion] = React.useState("")

  const refresh = React.useCallback(async () => {
    const dbItems = await fetchAvisosFromDb()
    setAvisos(dbItems || [])
  }, [])

  React.useEffect(() => {
    refresh()
  }, [refresh])

  const filtered = avisos.filter((a) =>
    a.titulo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.descripcion?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleOpenNew = () => {
    setEditingItem(null)
    setFecha(new Date().toISOString().split("T")[0])
    setTitulo("")
    setDescripcion("")
    setIsDialogOpen(true)
  }

  const handleEdit = (item: AvisoItem) => {
    setEditingItem(item)
    setFecha(item.fecha || "")
    setTitulo(item.titulo || "")
    setDescripcion(item.descripcion || "")
    setIsDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!titulo.trim() || !fecha) return
    try {
      if (editingItem) {
        await updateAviso(editingItem.id, { fecha, titulo: titulo.trim(), descripcion: descripcion.trim() })
      } else {
        await addAviso({ fecha, titulo: titulo.trim(), descripcion: descripcion.trim(), activo: true, orden: avisos.length + 1 })
      }
      refresh()
      setIsDialogOpen(false)
    } catch (err: any) {
      console.error("[Avisos] Error al guardar:", err)
      alert("Error al guardar en la base de datos: " + (err.message || err))
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("¿Seguro que deseas eliminar este aviso?")) return
    try {
      await deleteAviso(id)
      setAvisos((prev) => prev.filter((a) => a.id !== id))
    } catch (err: any) {
      console.error("[Avisos] Error al eliminar:", err)
      alert("Error al eliminar de la base de datos: " + (err.message || err))
    }
  }

  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 lg:px-6">
        <div className="relative w-full sm:w-80">
          <SearchIcon className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Buscar avisos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
        <Button onClick={handleOpenNew} className="gap-2 w-full sm:w-auto cursor-pointer">
          <PlusIcon className="size-4" />
          Nuevo Aviso
        </Button>
      </div>

      {/* Table Card */}
      <div className="px-4 lg:px-6">
        <Card className="p-0 overflow-hidden">
          <CardContent className="p-0">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No se encontraron avisos.
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto w-full">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="px-4">Título</TableHead>
                        <TableHead className="px-4 hidden sm:table-cell">Descripción</TableHead>
                        <TableHead className="px-4">Fecha</TableHead>
                        <TableHead className="px-4">Estado</TableHead>
                        <TableHead className="text-right px-4"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((a) => (
                        <TableRow key={a.id} className="cursor-pointer" onClick={() => handleEdit(a)}>
                          <TableCell className="px-4 py-3 font-medium text-sm">{a.titulo}</TableCell>
                          <TableCell className="px-4 py-3 hidden sm:table-cell text-sm text-muted-foreground max-w-md truncate">{a.descripcion}</TableCell>
                          <TableCell className="px-4 py-3 text-sm whitespace-nowrap">{a.fecha}</TableCell>
                          <TableCell className="px-4 py-3">
                            <Badge variant="outline" className="gap-1.5 text-emerald-600 border-emerald-300">
                              <span className="size-1.5 rounded-full bg-emerald-500" />
                              Publicado
                            </Badge>
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={<Button variant="ghost" size="icon" className="size-8 text-muted-foreground data-open:bg-muted cursor-pointer" />}
                              >
                                <EllipsisVerticalIcon className="size-4" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-36">
                                <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(a)}>
                                  <Edit3Icon />
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" className="cursor-pointer" onClick={() => handleDelete(a.id)}>
                                  <Trash2Icon />
                                  Eliminar
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-border">
                  {filtered.map((a) => (
                    <div
                      key={a.id}
                      onClick={() => handleEdit(a)}
                      className="p-3.5 space-y-2 hover:bg-muted/40 transition-colors active:bg-muted cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-sm text-foreground leading-tight">
                          {a.titulo}
                        </span>
                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <Badge variant="outline" className="gap-1 text-emerald-600 border-emerald-300 text-[10px] px-1.5 py-0">
                            <span className="size-1 rounded-full bg-emerald-500" />
                            Publicado
                          </Badge>
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={<Button variant="ghost" size="icon" className="size-7 text-muted-foreground data-open:bg-muted cursor-pointer" />}
                            >
                              <EllipsisVerticalIcon className="size-3.5" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-36">
                              <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(a)}>
                                <Edit3Icon className="size-4 mr-2" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" className="cursor-pointer" onClick={() => handleDelete(a.id)}>
                                <Trash2Icon className="size-4 mr-2" />
                                Eliminar
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                      {a.descripcion && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {a.descripcion}
                        </p>
                      )}
                      <div className="text-[11px] text-muted-foreground pt-0.5">
                        <span>{a.fecha}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Editar Aviso" : "Nuevo Aviso"}</DialogTitle>
            <DialogDescription>Publicá novedades para la comunidad en la web.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex flex-col gap-4 py-2">
            <div className="grid gap-2">
              <Label>Fecha del evento o publicación</Label>
              <Input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Título</Label>
              <Input placeholder="Ej: Fiesta Patronal" required value={titulo} onChange={(e) => setTitulo(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Descripción</Label>
              <Textarea placeholder="Detalles del aviso..." required rows={3} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </div>
            <DialogFooter className="gap-2 sm:gap-0 mt-2">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="cursor-pointer">Cancelar</Button>
              <Button type="submit" className="cursor-pointer">Guardar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

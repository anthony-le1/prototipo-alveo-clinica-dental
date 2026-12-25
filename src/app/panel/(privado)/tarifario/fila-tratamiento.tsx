"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { guardarTratamiento } from "./actions";

type Trat = {
  id: string | null;
  nombre: string;
  descripcion: string | null;
  precio: number;
  duracion_min: number;
  visible_en_web: boolean;
  activo: boolean;
};

const VACIO: Trat = {
  id: null,
  nombre: "",
  descripcion: "",
  precio: 0,
  duracion_min: 30,
  visible_en_web: true,
  activo: true,
};

export function FilaTratamiento({ trat = VACIO }: { trat?: Trat }) {
  const nuevo = trat.id === null;
  const [nombre, setNombre] = useState(trat.nombre);
  const [descripcion, setDescripcion] = useState(trat.descripcion ?? "");
  const [precio, setPrecio] = useState(String(trat.precio));
  const [duracion, setDuracion] = useState(String(trat.duracion_min));
  const [visible, setVisible] = useState(trat.visible_en_web);
  const [activo, setActivo] = useState(trat.activo);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();
  const id = trat.id ?? "nuevo";

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setMensaje(null);
    iniciarTransicion(async () => {
      const r = await guardarTratamiento({
        id: trat.id,
        nombre,
        descripcion,
        precio,
        duracion,
        visible,
        activo,
      });
      if ("error" in r) return setMensaje({ ok: false, texto: r.error });
      setMensaje({ ok: true, texto: "Guardado. Ya se ve en el sitio." });
      if (nuevo) {
        setNombre("");
        setDescripcion("");
        setPrecio("0");
      }
    });
  }

  return (
    <form onSubmit={guardar} className="grid gap-3 border p-4 sm:grid-cols-6" noValidate>
      <div className="grid gap-1 sm:col-span-3">
        <Label htmlFor={`n-${id}`}>Nombre</Label>
        <Input id={`n-${id}`} value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor={`p-${id}`}>Precio ($)</Label>
        <Input
          id={`p-${id}`}
          inputMode="decimal"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor={`d-${id}`}>Minutos</Label>
        <Input
          id={`d-${id}`}
          inputMode="numeric"
          value={duracion}
          onChange={(e) => setDuracion(e.target.value)}
        />
      </div>
      <div className="grid content-end">
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Guardando…" : nuevo ? "Agregar" : "Guardar"}
        </Button>
      </div>
      <div className="grid gap-1 sm:col-span-6">
        <Label htmlFor={`x-${id}`}>Descripción (se muestra en el sitio)</Label>
        <Input
          id={`x-${id}`}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm sm:col-span-6">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          Visible en el sitio
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
          Activo
        </label>
        {mensaje && (
          <span
            role={mensaje.ok ? "status" : "alert"}
            className={mensaje.ok ? "" : "text-destructive"}
          >
            {mensaje.texto}
          </span>
        )}
      </div>
    </form>
  );
}

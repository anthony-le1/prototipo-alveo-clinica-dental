"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ETIQUETA_ROL, ROLES } from "@/lib/schemas/usuarios";
import { cambiarEstadoUsuario, cambiarRolUsuario } from "./actions";

type Rol = (typeof ROLES)[number];

export function AccionesUsuario({
  id,
  nombre,
  rol,
  activo,
}: {
  id: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();
  const accion = activo ? "Desactivar" : "Activar";

  function cambiarEstado() {
    setError(null);
    iniciarTransicion(async () => {
      const resultado = await cambiarEstadoUsuario({ id, activo: !activo });
      if ("error" in resultado) setError(resultado.error);
    });
  }

  function cambiarRol(nuevo: Rol) {
    setError(null);
    iniciarTransicion(async () => {
      const resultado = await cambiarRolUsuario({ id, rol: nuevo });
      if ("error" in resultado) setError(resultado.error);
    });
  }

  return (
    <div className="grid justify-items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <label className="sr-only" htmlFor={`rol-${id}`}>
          Rol de {nombre}
        </label>
        <select
          id={`rol-${id}`}
          value={rol}
          disabled={pendiente}
          onChange={(e) => cambiarRol(e.target.value as Rol)}
          className="h-8 border border-input bg-transparent px-2 text-sm"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ETIQUETA_ROL[r]}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          onClick={cambiarEstado}
          disabled={pendiente}
          aria-label={`${accion} a ${nombre}`}
        >
          {accion}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

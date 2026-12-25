"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cambiarEstado } from "./actions";

type Estado = "confirmada" | "cancelada" | "atendida" | "no_asistio";

// Acciones que se ofrecen según el estado actual y el rol (la base lo vuelve a comprobar)
function acciones(estado: string, rol: string): { estado: Estado; texto: string }[] {
  if (rol === "clinico") {
    return estado === "confirmada"
      ? [
          { estado: "atendida", texto: "Atendida" },
          { estado: "no_asistio", texto: "No asistió" },
        ]
      : [];
  }
  if (estado === "pendiente") {
    return [
      { estado: "confirmada", texto: "Confirmar" },
      { estado: "cancelada", texto: "Cancelar" },
    ];
  }
  if (estado === "confirmada") {
    return [
      { estado: "atendida", texto: "Atendida" },
      { estado: "no_asistio", texto: "No asistió" },
      { estado: "cancelada", texto: "Cancelar" },
    ];
  }
  return [];
}

export function BotonesCita({
  id,
  estado,
  rol,
  paciente,
}: {
  id: string;
  estado: string;
  rol: string;
  paciente: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();
  const lista = acciones(estado, rol);
  if (lista.length === 0) return null;

  return (
    <div className="grid justify-items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        {lista.map((a) => (
          <Button
            key={a.estado}
            type="button"
            variant="outline"
            disabled={pendiente}
            aria-label={`${a.texto}: cita de ${paciente}`}
            onClick={() =>
              iniciarTransicion(async () => {
                const r = await cambiarEstado(id, a.estado);
                setError("error" in r ? r.error : null);
              })
            }
          >
            {a.texto}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

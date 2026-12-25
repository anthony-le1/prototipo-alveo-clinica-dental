"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { marcarAtendido } from "./actions";

export function BotonAtendido({ id, nombre }: { id: string; nombre: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  return (
    <div className="grid justify-items-end gap-1">
      <Button
        type="button"
        variant="outline"
        disabled={pendiente}
        aria-label={`Marcar como atendida la solicitud de ${nombre}`}
        onClick={() =>
          iniciarTransicion(async () => {
            const r = await marcarAtendido(id);
            setError("error" in r ? r.error : null);
          })
        }
      >
        Marcar atendida
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

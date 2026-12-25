"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { marcarEnviado } from "./actions";

export function BotonEnviado({
  id,
  enlace,
  paciente,
}: {
  id: string;
  enlace: string;
  paciente: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();
  return (
    <div className="grid justify-items-end gap-1">
      <div className="flex gap-2">
        <a
          href={enlace}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center border px-3 text-sm hover:bg-muted"
          aria-label={`Abrir WhatsApp con el mensaje para ${paciente}`}
        >
          Abrir WhatsApp
        </a>
        <Button
          type="button"
          variant="outline"
          disabled={pendiente}
          aria-label={`Marcar como enviado el recordatorio de ${paciente}`}
          onClick={() =>
            iniciarTransicion(async () => {
              const r = await marcarEnviado(id);
              setError("error" in r ? r.error : null);
            })
          }
        >
          Marcar enviado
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

"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { activarSegundoFactor } from "./actions";
import { FormularioCodigo } from "./formulario-codigo";

type Datos = { factorId: string; qr: string; clave: string };

export function Activacion() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  function activar() {
    setError(null);
    iniciarTransicion(async () => {
      const resultado = await activarSegundoFactor();
      if ("error" in resultado) setError(resultado.error);
      else setDatos(resultado);
    });
  }

  if (!datos) {
    return (
      <div className="grid gap-4">
        <p className="text-sm">
          Necesitas una app de códigos en tu celular, como Google Authenticator o Microsoft
          Authenticator.
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="button" onClick={activar} disabled={pendiente}>
          {pendiente ? "Generando…" : "Generar código QR"}
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm">1. Escanea este código QR con tu app.</p>
      {/* SVG que entrega Supabase como data: URI; next/image no lo admite sin habilitar SVG */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={datos.qr}
        alt="Código QR para tu app de autenticación"
        width={200}
        height={200}
        className="mx-auto bg-white p-2"
      />
      <p className="text-sm">¿No puedes escanearlo? Escribe esta clave en la app:</p>
      <code className="bg-muted p-2 text-center text-xs break-all">{datos.clave}</code>
      <p className="text-sm">2. Escribe el código que muestra la app.</p>
      <FormularioCodigo factorId={datos.factorId} />
    </div>
  );
}

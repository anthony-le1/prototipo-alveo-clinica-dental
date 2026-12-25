"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { esquemaRecuperacion, type DatosRecuperacion } from "@/lib/schemas/acceso";
import { solicitarRecuperacion } from "./actions";

export function FormularioRecuperar() {
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [pendiente, iniciarTransicion] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DatosRecuperacion>({ resolver: zodResolver(esquemaRecuperacion) });

  function alEnviar(datos: DatosRecuperacion) {
    setErrorServidor(null);
    iniciarTransicion(async () => {
      const resultado = await solicitarRecuperacion(datos);
      if ("enviado" in resultado) setEnviado(true);
      else setErrorServidor(resultado.error);
    });
  }

  if (enviado) {
    return (
      <p role="status" className="text-sm">
        Si ese correo tiene una cuenta, te enviamos un enlace para cambiar la contraseña. Vence en 1
        hora. Revisa también la carpeta de spam.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(alEnviar)} method="post" className="grid gap-4" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="correo">Correo</Label>
        <Input
          id="correo"
          type="email"
          autoComplete="username"
          aria-invalid={!!errors.correo}
          aria-describedby={errors.correo ? "error-correo" : undefined}
          {...register("correo")}
        />
        {errors.correo && (
          <p id="error-correo" className="text-sm text-destructive">
            {errors.correo.message}
          </p>
        )}
      </div>

      {errorServidor && (
        <p role="alert" className="text-sm text-destructive">
          {errorServidor}
        </p>
      )}

      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Enviando…" : "Enviar enlace"}
      </Button>
    </form>
  );
}

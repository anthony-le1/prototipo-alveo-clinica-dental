"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { esquemaAcceso, type DatosAcceso } from "@/lib/schemas/acceso";
import { iniciarSesion } from "./actions";

export function FormularioAcceso() {
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DatosAcceso>({ resolver: zodResolver(esquemaAcceso) });

  function alEnviar(datos: DatosAcceso) {
    setErrorServidor(null);
    iniciarTransicion(async () => {
      const resultado = await iniciarSesion(datos);
      if (resultado?.error) setErrorServidor(resultado.error);
    });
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

      <div className="grid gap-2">
        <Label htmlFor="contrasena">Contraseña</Label>
        <Input
          id="contrasena"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.contrasena}
          aria-describedby={errors.contrasena ? "error-contrasena" : undefined}
          {...register("contrasena")}
        />
        {errors.contrasena && (
          <p id="error-contrasena" className="text-sm text-destructive">
            {errors.contrasena.message}
          </p>
        )}
      </div>

      {errorServidor && (
        <p role="alert" className="text-sm text-destructive">
          {errorServidor}
        </p>
      )}

      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}

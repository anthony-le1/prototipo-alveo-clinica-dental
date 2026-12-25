"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { esquemaNuevaContrasena, type DatosNuevaContrasena } from "@/lib/schemas/acceso";
import { cambiarContrasena } from "./actions";

export function FormularioContrasena({ pideCodigo }: { pideCodigo: boolean }) {
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DatosNuevaContrasena>({
    resolver: zodResolver(esquemaNuevaContrasena),
    defaultValues: { contrasena: "", confirmacion: "", codigo: "" },
  });

  function alEnviar(datos: DatosNuevaContrasena) {
    setErrorServidor(null);
    iniciarTransicion(async () => {
      const resultado = await cambiarContrasena(datos);
      if (resultado?.error) setErrorServidor(resultado.error);
    });
  }

  const campos = [
    { id: "contrasena", etiqueta: "Contraseña nueva (10 caracteres, con mayúscula y número)" },
    { id: "confirmacion", etiqueta: "Repite la contraseña" },
  ] as const;

  return (
    <form onSubmit={handleSubmit(alEnviar)} method="post" className="grid gap-4" noValidate>
      {campos.map(({ id, etiqueta }) => (
        <div key={id} className="grid gap-2">
          <Label htmlFor={id}>{etiqueta}</Label>
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors[id]}
            aria-describedby={errors[id] ? `error-${id}` : undefined}
            {...register(id)}
          />
          {errors[id] && (
            <p id={`error-${id}`} className="text-sm text-destructive">
              {errors[id].message}
            </p>
          )}
        </div>
      ))}

      {pideCodigo && (
        <div className="grid gap-2">
          <Label htmlFor="codigo">Código de tu app de autenticación</Label>
          <Input
            id="codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            aria-invalid={!!errors.codigo}
            aria-describedby={errors.codigo ? "error-codigo" : undefined}
            {...register("codigo")}
          />
          {errors.codigo && (
            <p id="error-codigo" className="text-sm text-destructive">
              {errors.codigo.message}
            </p>
          )}
        </div>
      )}

      {errorServidor && (
        <p role="alert" className="text-sm text-destructive">
          {errorServidor}
        </p>
      )}

      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Guardando…" : "Guardar contraseña"}
      </Button>
    </form>
  );
}

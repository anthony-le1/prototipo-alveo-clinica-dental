"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { esquemaVerificacion, type DatosVerificacion } from "@/lib/schemas/acceso";
import { verificarCodigo } from "./actions";

export function FormularioCodigo({ factorId }: { factorId: string }) {
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DatosVerificacion>({
    resolver: zodResolver(esquemaVerificacion),
    defaultValues: { factorId, codigo: "" },
  });

  function alEnviar(datos: DatosVerificacion) {
    setErrorServidor(null);
    iniciarTransicion(async () => {
      const resultado = await verificarCodigo(datos);
      if (resultado?.error) setErrorServidor(resultado.error);
    });
  }

  return (
    <form onSubmit={handleSubmit(alEnviar)} method="post" className="grid gap-4" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="codigo">Código de 6 números</Label>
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

      {errorServidor && (
        <p role="alert" className="text-sm text-destructive">
          {errorServidor}
        </p>
      )}

      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Verificando…" : "Verificar"}
      </Button>
    </form>
  );
}

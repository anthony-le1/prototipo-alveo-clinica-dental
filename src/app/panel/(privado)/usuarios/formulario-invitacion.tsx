"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ETIQUETA_ROL,
  ROLES,
  esquemaInvitacion,
  type DatosInvitacion,
} from "@/lib/schemas/usuarios";
import { invitarUsuario } from "./actions";

export function FormularioInvitacion() {
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviado, setEnviado] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DatosInvitacion>({
    resolver: zodResolver(esquemaInvitacion),
    defaultValues: { nombre: "", correo: "", rol: "recepcion" },
  });

  function alEnviar(datos: DatosInvitacion) {
    setErrorServidor(null);
    setEnviado(null);
    iniciarTransicion(async () => {
      const resultado = await invitarUsuario(datos);
      if ("error" in resultado) {
        setErrorServidor(resultado.error);
        return;
      }
      setEnviado(`Invitación enviada a ${datos.correo}. El enlace vence en 1 hora.`);
      reset();
    });
  }

  return (
    <form
      onSubmit={handleSubmit(alEnviar)}
      method="post"
      className="grid gap-4 sm:grid-cols-2"
      noValidate
    >
      <div className="grid gap-2">
        <Label htmlFor="nombre">Nombre</Label>
        <Input
          id="nombre"
          autoComplete="off"
          aria-invalid={!!errors.nombre}
          aria-describedby={errors.nombre ? "error-nombre" : undefined}
          {...register("nombre")}
        />
        {errors.nombre && (
          <p id="error-nombre" className="text-sm text-destructive">
            {errors.nombre.message}
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="correo">Correo</Label>
        <Input
          id="correo"
          type="email"
          autoComplete="off"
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
        <Label htmlFor="rol">Rol</Label>
        <select
          id="rol"
          className="h-8 w-full border border-input bg-transparent px-2.5 text-sm"
          {...register("rol")}
        >
          {ROLES.map((rol) => (
            <option key={rol} value={rol}>
              {ETIQUETA_ROL[rol]}
            </option>
          ))}
        </select>
      </div>

      <div className="grid content-end">
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Enviando…" : "Enviar invitación"}
        </Button>
      </div>

      <div className="sm:col-span-2">
        {errorServidor && (
          <p role="alert" className="text-sm text-destructive">
            {errorServidor}
          </p>
        )}
        {enviado && (
          <p role="status" className="text-sm">
            {enviado}
          </p>
        )}
      </div>
    </form>
  );
}

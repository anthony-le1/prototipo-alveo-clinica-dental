"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { crearPaciente } from "./actions";

export function FormPaciente() {
  const [v, setV] = useState({
    nombre: "",
    celular: "",
    correo: "",
    documento: "",
    nacimiento: "",
    representante: "",
  });
  const [acepta, setAcepta] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV({ ...v, [k]: e.target.value });

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setMensaje(null);
    iniciarTransicion(async () => {
      const r = await crearPaciente({ ...v, consentimiento: acepta as true });
      if ("error" in r) return setMensaje({ ok: false, texto: r.error });
      setMensaje({ ok: true, texto: "Paciente registrado." });
      setV({
        nombre: "",
        celular: "",
        correo: "",
        documento: "",
        nacimiento: "",
        representante: "",
      });
      setAcepta(false);
    });
  }

  return (
    <form onSubmit={guardar} className="grid gap-3 border p-4 sm:grid-cols-2" noValidate>
      <div className="grid gap-1">
        <Label htmlFor="p-nombre">Nombre</Label>
        <Input id="p-nombre" value={v.nombre} onChange={set("nombre")} autoComplete="off" />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="p-cel">Celular (WhatsApp)</Label>
        <Input
          id="p-cel"
          inputMode="tel"
          value={v.celular}
          onChange={set("celular")}
          placeholder="0991234567"
          autoComplete="off"
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="p-correo">Correo (opcional)</Label>
        <Input
          id="p-correo"
          type="email"
          value={v.correo}
          onChange={set("correo")}
          autoComplete="off"
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="p-doc">Cédula (opcional)</Label>
        <Input id="p-doc" value={v.documento} onChange={set("documento")} autoComplete="off" />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="p-nac">Fecha de nacimiento (opcional)</Label>
        <Input id="p-nac" type="date" value={v.nacimiento} onChange={set("nacimiento")} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="p-rep">Representante (si es menor)</Label>
        <Input
          id="p-rep"
          value={v.representante}
          onChange={set("representante")}
          autoComplete="off"
        />
      </div>
      <label className="flex items-start gap-2 text-sm sm:col-span-2">
        <input
          type="checkbox"
          className="mt-1"
          checked={acepta}
          onChange={(e) => setAcepta(e.target.checked)}
        />
        <span>
          La persona (o su representante) aceptó el uso de sus datos para agendar y avisar sobre sus
          citas. Aviso de privacidad: borrador, pendiente de revisión legal.
        </span>
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Guardando…" : "Registrar paciente"}
        </Button>
        {mensaje && (
          <span
            role={mensaje.ok ? "status" : "alert"}
            className={mensaje.ok ? "text-sm" : "text-sm text-destructive"}
          >
            {mensaje.texto}
          </span>
        )}
      </div>
    </form>
  );
}

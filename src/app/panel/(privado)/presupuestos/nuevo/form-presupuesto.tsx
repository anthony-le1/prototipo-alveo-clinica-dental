"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dinero } from "@/lib/sitio/datos";
import { crearPresupuesto } from "../actions";

type Opcion = { id: string; nombre: string };
type Trat = Opcion & { precio: number };
const campo = "h-9 w-full border bg-transparent px-2 text-sm";

export function FormPresupuesto({
  pacientes,
  tratamientos,
}: {
  pacientes: Opcion[];
  tratamientos: Trat[];
}) {
  const router = useRouter();
  const [pacienteId, setPacienteId] = useState("");
  const [dias, setDias] = useState("30");
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  const total = tratamientos.reduce((s, t) => s + t.precio * (cantidades[t.id] ?? 0), 0);

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const items = tratamientos
      .filter((t) => (cantidades[t.id] ?? 0) > 0)
      .map((t) => ({ tratamientoId: t.id, cantidad: cantidades[t.id] as number }));
    iniciarTransicion(async () => {
      const r = await crearPresupuesto({ pacienteId, dias, items });
      if ("error" in r) setError(r.error);
      else router.push("/panel/presupuestos");
    });
  }

  return (
    <form onSubmit={guardar} className="grid max-w-md gap-4" noValidate>
      <div className="grid gap-1">
        <Label htmlFor="b-pac">Paciente</Label>
        <select
          id="b-pac"
          className={campo}
          value={pacienteId}
          onChange={(e) => setPacienteId(e.target.value)}
        >
          <option value="">Elige…</option>
          {pacientes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Tratamientos</legend>
        {tratamientos.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-3 text-sm">
            <Label htmlFor={`q-${t.id}`} className="font-normal">
              {t.nombre} · {dinero(t.precio)}
            </Label>
            <Input
              id={`q-${t.id}`}
              type="number"
              min={0}
              max={32}
              className="w-20"
              value={cantidades[t.id] ?? 0}
              onChange={(e) =>
                setCantidades({
                  ...cantidades,
                  [t.id]: Math.max(0, Math.min(32, Number(e.target.value) || 0)),
                })
              }
            />
          </div>
        ))}
      </fieldset>
      <div className="grid gap-1">
        <Label htmlFor="b-dias">Vigencia (días)</Label>
        <Input
          id="b-dias"
          inputMode="numeric"
          value={dias}
          onChange={(e) => setDias(e.target.value)}
        />
      </div>
      <p className="text-sm" aria-live="polite">
        Total: <b>{dinero(total)}</b>
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Guardando…" : "Crear presupuesto"}
      </Button>
    </form>
  );
}

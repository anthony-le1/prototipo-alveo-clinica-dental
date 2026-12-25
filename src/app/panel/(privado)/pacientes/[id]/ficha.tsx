"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { agregarEvolucion, guardarFicha } from "./actions";

const campo = "w-full border bg-transparent p-2 text-sm";

export function Ficha({
  pacienteId,
  alergias,
  antecedentes,
}: {
  pacienteId: string;
  alergias: string;
  antecedentes: string;
}) {
  const [a, setA] = useState(alergias);
  const [b, setB] = useState(antecedentes);
  const [nota, setNota] = useState("");
  const [m1, setM1] = useState<{ ok: boolean; texto: string } | null>(null);
  const [m2, setM2] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  return (
    <div className="grid gap-6">
      <form
        className="grid gap-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          iniciarTransicion(async () => {
            const r = await guardarFicha({ pacienteId, alergias: a, antecedentes: b });
            setM1(
              "error" in r ? { ok: false, texto: r.error } : { ok: true, texto: "Ficha guardada." },
            );
          });
        }}
      >
        <div className="grid gap-1">
          <Label htmlFor="f-ale">Alergias</Label>
          <textarea
            id="f-ale"
            rows={2}
            className={campo}
            value={a}
            onChange={(e) => setA(e.target.value)}
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="f-ant">Antecedentes</Label>
          <textarea
            id="f-ant"
            rows={3}
            className={campo}
            value={b}
            onChange={(e) => setB(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-4">
          <Button type="submit" disabled={pendiente}>
            Guardar ficha
          </Button>
          {m1 && (
            <span
              role={m1.ok ? "status" : "alert"}
              className={m1.ok ? "text-sm" : "text-sm text-destructive"}
            >
              {m1.texto}
            </span>
          )}
        </div>
      </form>

      <form
        className="grid gap-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          iniciarTransicion(async () => {
            const r = await agregarEvolucion({ pacienteId, nota });
            if ("error" in r) return setM2({ ok: false, texto: r.error });
            setNota("");
            setM2({ ok: true, texto: "Nota agregada. No se puede editar ni borrar." });
          });
        }}
      >
        <div className="grid gap-1">
          <Label htmlFor="f-nota">Nueva evolución</Label>
          <textarea
            id="f-nota"
            rows={2}
            className={campo}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-4">
          <Button type="submit" variant="outline" disabled={pendiente}>
            Agregar nota
          </Button>
          {m2 && (
            <span
              role={m2.ok ? "status" : "alert"}
              className={m2.ok ? "text-sm" : "text-sm text-destructive"}
            >
              {m2.texto}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

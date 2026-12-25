"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ESTADOS_PIEZA, type PiezaMarcada } from "@/lib/schemas/ficha";
import { guardarOdontograma } from "./actions";

type Estado = (typeof ESTADOS_PIEZA)[number] | "sano";
const CICLO: Estado[] = ["sano", ...ESTADOS_PIEZA];
const ETIQUETA: Record<Estado, string> = {
  sano: "Sano",
  caries: "Caries",
  obturado: "Obturado",
  ausente: "Ausente",
  corona: "Corona",
  endodoncia: "Endodoncia",
  implante: "Implante",
};
// Cada estado se distingue por una letra y un trazo, no solo por el color
const SIGLA: Record<Estado, string> = {
  sano: "",
  caries: "C",
  obturado: "O",
  ausente: "×",
  corona: "Co",
  endodoncia: "E",
  implante: "I",
};

// Notación FDI en el orden en que se mira la boca: arriba 18→11 | 21→28; abajo 48→41 | 31→38
const ARRIBA = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const ABAJO = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

export function Odontograma({
  pacienteId,
  version,
  inicial,
}: {
  pacienteId: string;
  version: number;
  inicial: PiezaMarcada[];
}) {
  const [estados, setEstados] = useState<Record<number, Estado>>(
    Object.fromEntries(inicial.map((p) => [p.pieza, p.estado])),
  );
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  function girar(pieza: number) {
    setMensaje(null);
    const actual = estados[pieza] ?? "sano";
    setEstados({
      ...estados,
      [pieza]: CICLO[(CICLO.indexOf(actual) + 1) % CICLO.length] as Estado,
    });
  }

  function guardar() {
    setMensaje(null);
    const piezas = Object.entries(estados)
      .filter(([, e]) => e !== "sano")
      .map(([p, e]) => ({ pieza: Number(p), estado: e as PiezaMarcada["estado"] }));
    iniciarTransicion(async () => {
      const r = await guardarOdontograma({ pacienteId, piezas });
      setMensaje(
        "error" in r
          ? { ok: false, texto: r.error }
          : { ok: true, texto: "Versión nueva guardada. Las anteriores no cambian." },
      );
    });
  }

  const fila = (piezas: number[], etiqueta: string) => (
    <div
      role="group"
      aria-label={etiqueta}
      className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1"
    >
      {piezas.map((n) => {
        const e = estados[n] ?? "sano";
        return (
          <button
            key={n}
            type="button"
            onClick={() => girar(n)}
            aria-label={`Pieza ${n}: ${ETIQUETA[e]}. Tocar para cambiar`}
            className={`flex aspect-[3/4] flex-col items-center justify-between border p-0.5 text-[10px] leading-none ${
              e === "sano"
                ? "bg-muted/40"
                : e === "ausente"
                  ? "border-dashed bg-background"
                  : "bg-accent font-semibold"
            }`}
          >
            <span className="text-[9px] text-muted-foreground">{n}</span>
            <span className="text-sm">{SIGLA[e]}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">
        {version === 0 ? "Sin odontograma todavía." : `Versión vigente: ${version}.`} Toca una pieza
        para cambiar su estado; al guardar se crea una versión nueva.
      </p>
      <div className="grid gap-3 overflow-x-auto">
        <div className="grid min-w-[640px] gap-2">
          {fila(ARRIBA, "Arcada superior")}
          {fila(ABAJO, "Arcada inferior")}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        C caries · O obturado · × ausente · Co corona · E endodoncia · I implante
      </p>
      <div className="mt-4 flex items-center gap-4">
        <Button type="button" onClick={guardar} disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar nueva versión"}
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
    </div>
  );
}

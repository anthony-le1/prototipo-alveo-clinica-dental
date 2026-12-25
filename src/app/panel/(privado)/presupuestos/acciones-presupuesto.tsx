"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registrarAbono, responderPresupuesto } from "./actions";

export function AccionesPresupuesto({
  id,
  estado,
  rol,
  saldo,
}: {
  id: string;
  estado: string;
  rol: string;
  saldo: number;
}) {
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState<"efectivo" | "transferencia" | "tarjeta">("efectivo");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  const responder = (acepta: boolean) =>
    iniciarTransicion(async () => {
      const r = await responderPresupuesto(id, acepta);
      setError("error" in r ? r.error : null);
    });

  if (estado === "abierto") {
    return (
      <div className="grid justify-items-end gap-1">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={pendiente}
            onClick={() => responder(true)}
          >
            Aceptado
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pendiente}
            onClick={() => responder(false)}
          >
            Rechazado
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  if (estado === "aceptado" && saldo > 0 && rol !== "clinico") {
    return (
      <form
        noValidate
        className="grid justify-items-end gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          iniciarTransicion(async () => {
            const r = await registrarAbono({ id, monto, metodo });
            if ("error" in r) return setError(r.error);
            setError(null);
            setMonto("");
          });
        }}
      >
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Input
            aria-label="Monto del abono"
            inputMode="decimal"
            placeholder="Monto"
            className="w-24"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
          />
          <select
            aria-label="Método de pago"
            className="h-9 border bg-transparent px-2 text-sm"
            value={metodo}
            onChange={(e) => setMetodo(e.target.value as typeof metodo)}
          >
            <option value="efectivo">Efectivo</option>
            <option value="transferencia">Transferencia</option>
            <option value="tarjeta">Tarjeta</option>
          </select>
          <Button type="submit" disabled={pendiente}>
            Abonar
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
    );
  }
  return null;
}

"use client";

import { confirmarReserva } from "@/app/actions/reservas";
import { useState } from "react";
import { botonAprobado} from "@/app/lib/estilos";

export function BotonConfirmarReserva({ id }: { id: number }) {
    const [error, setError] = useState<string | null>(null);
    
    async function manejarClick() {
        const resultado = await confirmarReserva(id);
        if (!resultado.exito) {
            setError(resultado.mensaje ?? "Error desconocido.");
        }
    }

    return (
        <div className="text-right shrink-0 ml-4">
            <button onClick={manejarClick} className={botonAprobado}>
                Confirmar
            </button>
            {error && <p className="text-xs text mt-1">{error}</p>}
        </div>
    );
}
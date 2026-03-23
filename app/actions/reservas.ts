"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

// Esquema de validación para el formulario de reserva.
// servicioId llega como string desde el select y se convierte a número con z.coerce.

const EsquemaReserva = z.object({
    nombre: z.string().min(1, "El nombre es obligatorio."),
    correo: z.string().email("El correo no es válido."),
    fecha: z.string().min(1, "La fecha es obligatoria."),
    servicioId: z.coerce.number({ message: "Debe seleccionar un servicio." }),
});

async function verificarDisponibilidadServicio(fechaInicio: Date, servicioId: number) {
    const servicio = await prisma.servicio.findUnique({
        where: { id: servicioId }
    });

    if (!servicio) {
        throw new Error("El servicio seleccionado no existe.");
    }

    const fechaFin = new Date(fechaInicio);
    fechaFin.setMinutes(fechaFin.getMinutes() + servicio.duracion);

    const reservasExistentes = await prisma.reserva.findMany({
        where: { servicioId },
    });

    return reservasExistentes.some((reserva) => {
        const inicioExistente = new Date(reserva.fecha);
        const finExistente = new Date(inicioExistente);
        finExistente.setMinutes(finExistente.getMinutes() + servicio.duracion);

        return fechaInicio < finExistente && fechaFin > inicioExistente;
    });
}

// Crea una nueva reserva asociada a un servicio existente.
// La fecha se convierte a objeto Date antes de guardarse en la base de datos.
export async function crearReserva(_estadoPrevio: any, formData: FormData) {
    const campos = EsquemaReserva.safeParse({
        nombre: formData.get("nombre"),
        correo: formData.get("correo"),
        fecha: formData.get("fecha"),
        servicioId: formData.get("servicioId"),
    });

    // Si la validación falla, se retorna el objeto de errores al componente.
    if (!campos.success) {
        return {
            errores: campos.error.flatten().fieldErrors,
            mensaje: "Error de validación.",
        };
    }

    const fechaParseada = new Date(campos.data.fecha)
    const hayConflicto = await verificarDisponibilidadServicio(fechaParseada, campos.data.servicioId);

    if(hayConflicto){
        return {
            errores: { fecha: ["El servicio ya esta ocupado en ese horario y fecha"] },
            mensaje: "Conclicto en la fecha y hora",
        };
    }

    await prisma.reserva.create({
        data: {
            nombre: campos.data.nombre,
            correo: campos.data.correo,
            fecha: fechaParseada,
            servicioId: campos.data.servicioId,
        },
    });

    revalidatePath("/reservas");
    redirect("/reservas");
}

// Elimina una reserva por ID.
// Retorna un objeto de resultado para que el componente pueda mostrar un error si falla.
/*
export async function eliminarReserva(id: number) {
    try {
        await prisma.reserva.delete({ where: { id } });
        revalidatePath("/reservas");
        return { exito: true };
    } catch {
        return { exito: false, mensaje: "No se pudo eliminar la reserva." };
    }
}
    */

export async function cancelarReserva(id: number) {
    try {
        await prisma.reserva.update({
            where: { id: id },
            data: {
                estado: "cancelada",
            },
          });
        revalidatePath("/reservas");
        return { exito: true };
    } catch {
        return { exito: false, mensaje: "No se pudo cancelar la reserva." };
    }
}

export async function confirmarReserva(id: number) {
    try {
        await prisma.reserva.update({
            where: { id: id },
            data: {
                estado: "confirmada",
            },
          });
        revalidatePath("/reservas");
        return { exito: true };
    } catch {
        return { exito: false, mensaje: "No se pudo confirmar la reserva." };
    }
}
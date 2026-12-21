/**
 * Best-effort appointment notifications. Every function here swallows its own
 * errors so a Resend outage never fails a booking or status update request.
 */
import {
  sendAppointmentConfirmationEmail,
  sendAppointmentReminderEmail,
} from "./email";
import type { AppointmentStatus } from "@/components/emails/AppointmentConfirmation";

export type AppointmentForEmail = {
  id: string;
  date: Date;
  address: string | null;
  notes: string | null;
  stylistName: string;
  status: string;
  user: { name: string | null; email: string };
  stylist: {
    name: string | null;
    email: string;
    latitude: number | null;
    longitude: number | null;
  } | null;
};

function displayName(name: string | null, email: string): string {
  return name?.trim() || email.split("@")[0];
}

export function resolveAppointmentAddress(cita: AppointmentForEmail): string {
  if (cita.address?.trim()) return cita.address.trim();
  if (cita.stylist?.latitude != null && cita.stylist?.longitude != null) {
    return `Ubicación: ${cita.stylist.latitude.toFixed(4)}, ${cita.stylist.longitude.toFixed(4)}`;
  }
  return "Dirección por confirmar con la estilista";
}

function toStatus(status: string): AppointmentStatus {
  return status === "confirmed" || status === "cancelled" ? status : "pending";
}

export async function notifyAppointmentConfirmation(
  cita: AppointmentForEmail
): Promise<void> {
  try {
    const clientName = displayName(cita.user.name, cita.user.email);
    const stylistName = cita.stylistName || (cita.stylist ? displayName(cita.stylist.name, cita.stylist.email) : "Estilista");
    const address = resolveAppointmentAddress(cita);
    const status = toStatus(cita.status);

    const sends: Promise<unknown>[] = [
      sendAppointmentConfirmationEmail({
        to: cita.user.email,
        name: clientName,
        stylistName,
        date: cita.date,
        address,
        status,
        notes: cita.notes,
      }),
    ];

    if (cita.stylist?.email) {
      sends.push(
        sendAppointmentConfirmationEmail({
          to: cita.stylist.email,
          name: displayName(cita.stylist.name, cita.stylist.email),
          stylistName,
          date: cita.date,
          address,
          status,
          isStylist: true,
          clientName,
          notes: cita.notes,
        })
      );
    }

    await Promise.allSettled(sends);
  } catch (error) {
    console.error("[lib/appointmentEmails] notificar confirmación falló:", error);
  }
}

export async function notifyAppointmentReminder(
  cita: AppointmentForEmail
): Promise<void> {
  try {
    const clientName = displayName(cita.user.name, cita.user.email);
    const stylistName = cita.stylistName || (cita.stylist ? displayName(cita.stylist.name, cita.stylist.email) : "Estilista");
    const address = resolveAppointmentAddress(cita);

    const sends: Promise<unknown>[] = [
      sendAppointmentReminderEmail({
        to: cita.user.email,
        name: clientName,
        stylistName,
        date: cita.date,
        address,
        notes: cita.notes,
      }),
    ];

    if (cita.stylist?.email) {
      sends.push(
        sendAppointmentReminderEmail({
          to: cita.stylist.email,
          name: displayName(cita.stylist.name, cita.stylist.email),
          stylistName,
          date: cita.date,
          address,
          isStylist: true,
          clientName,
          notes: cita.notes,
        })
      );
    }

    await Promise.allSettled(sends);
  } catch (error) {
    console.error("[lib/appointmentEmails] notificar recordatorio falló:", error);
  }
}

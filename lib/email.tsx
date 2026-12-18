/**
 * lib/email.ts
 * Transactional email sending via Resend. Server-side only.
 * Each send* function swallows its own errors (logs and returns success:false)
 * so a failed email never breaks the registration/purchase/reset flow that triggered it.
 */
import React from "react";
import { Resend } from "resend";
import WelcomeEmail from "../components/emails/WelcomeEmail";
import PurchaseConfirmation from "../components/emails/PurchaseConfirmation";
import ResetPasswordEmail from "../components/emails/ResetPasswordEmail";
import AppointmentConfirmation, { type AppointmentStatus } from "../components/emails/AppointmentConfirmation";
import AppointmentReminder from "../components/emails/AppointmentReminder";

let resendClient: Resend | null = null;

function getResendClient(): Resend {
  if (!resendClient) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("RESEND_API_KEY no está configurado");
    }
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

function getEmailFrom(): string {
  return process.env.EMAIL_FROM || "RIZO <noreply@rizo.app>";
}

function getAppUrl(): string {
  return process.env.NEXTAUTH_URL || "http://localhost:3000";
}

import { getTxExplorerUrl } from "./stellarConfig";

type SendResult = { success: boolean; error?: string };

export async function sendWelcomeEmail(params: {
  to: string;
  name: string;
}): Promise<SendResult> {
  try {
    await getResendClient().emails.send({
      from: getEmailFrom(),
      to: params.to,
      subject: `¡Bienvenida a RIZO, ${params.name}!`,
      react: <WelcomeEmail name={params.name} appUrl={getAppUrl()} />,
    });

    return { success: true };
  } catch (error) {
    console.error("[lib/email] sendWelcomeEmail falló:", error);
    return { success: false, error: (error as Error).message };
  }
}

export async function sendPurchaseConfirmationEmail(params: {
  to: string;
  name: string;
  productName: string;
  precioUSDC: number;
  tokensGanados: number;
  stellarTxHash: string;
  purchaseId: string;
}): Promise<SendResult> {
  try {
    await getResendClient().emails.send({
      from: getEmailFrom(),
      to: params.to,
      subject: `Compra confirmada: ${params.productName}`,
      react: (
        <PurchaseConfirmation
          name={params.name}
          productName={params.productName}
          precioUSDC={params.precioUSDC}
          tokensGanados={params.tokensGanados}
          stellarTxHash={params.stellarTxHash}
          purchaseId={params.purchaseId}
          explorerUrl={getTxExplorerUrl(params.stellarTxHash)}
        />
      ),
    });

    return { success: true };
  } catch (error) {
    console.error("[lib/email] sendPurchaseConfirmationEmail falló:", error);
    return { success: false, error: (error as Error).message };
  }
}

// Appointment dates are stored as UTC instants. Show them in the platform's
// primary timezone (Mexico) so the email matches the time the client picked.
const APPOINTMENT_TIMEZONE = "America/Mexico_City";

export function formatAppointmentDate(date: Date): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: APPOINTMENT_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatAppointmentTime(date: Date): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: APPOINTMENT_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export async function sendAppointmentConfirmationEmail(params: {
  to: string;
  name: string;
  stylistName: string;
  date: Date;
  address: string;
  status: AppointmentStatus;
  isStylist?: boolean;
  clientName?: string;
  notes?: string | null;
}): Promise<SendResult> {
  try {
    const subjectByStatus: Record<AppointmentStatus, string> = {
      pending: params.isStylist ? "Nueva solicitud de cita en RIZO" : "Solicitud de cita recibida",
      confirmed: "Cita confirmada en RIZO",
      cancelled: "Cita cancelada en RIZO",
    };

    await getResendClient().emails.send({
      from: getEmailFrom(),
      to: params.to,
      subject: subjectByStatus[params.status],
      react: (
        <AppointmentConfirmation
          name={params.name}
          stylistName={params.stylistName}
          date={formatAppointmentDate(params.date)}
          time={formatAppointmentTime(params.date)}
          address={params.address}
          status={params.status}
          isStylist={params.isStylist}
          clientName={params.clientName}
          notes={params.notes}
          appUrl={getAppUrl()}
        />
      ),
    });

    return { success: true };
  } catch (error) {
    console.error("[lib/email] sendAppointmentConfirmationEmail falló:", error);
    return { success: false, error: (error as Error).message };
  }
}

export async function sendAppointmentReminderEmail(params: {
  to: string;
  name: string;
  stylistName: string;
  date: Date;
  address: string;
  isStylist?: boolean;
  clientName?: string;
  notes?: string | null;
}): Promise<SendResult> {
  try {
    await getResendClient().emails.send({
      from: getEmailFrom(),
      to: params.to,
      subject: "Recordatorio: tienes una cita en RIZO en 24 horas",
      react: (
        <AppointmentReminder
          name={params.name}
          stylistName={params.stylistName}
          date={formatAppointmentDate(params.date)}
          time={formatAppointmentTime(params.date)}
          address={params.address}
          isStylist={params.isStylist}
          clientName={params.clientName}
          notes={params.notes}
          appUrl={getAppUrl()}
        />
      ),
    });

    return { success: true };
  } catch (error) {
    console.error("[lib/email] sendAppointmentReminderEmail falló:", error);
    return { success: false, error: (error as Error).message };
  }
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<SendResult> {
  try {
    await getResendClient().emails.send({
      from: getEmailFrom(),
      to: params.to,
      subject: "Restablece tu contraseña de RIZO",
      react: <ResetPasswordEmail name={params.name} resetUrl={params.resetUrl} />,
    });

    return { success: true };
  } catch (error) {
    console.error("[lib/email] sendPasswordResetEmail falló:", error);
    return { success: false, error: (error as Error).message };
  }
}

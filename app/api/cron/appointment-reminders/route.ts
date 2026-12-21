import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ACTIVE_STATUSES } from "@/lib/citas";
import { notifyAppointmentReminder } from "@/lib/appointmentEmails";

export const dynamic = "force-dynamic";

/**
 * Sends a 24h reminder to the client and stylist for upcoming appointments.
 * Triggered hourly by Vercel Cron (see vercel.json).
 * Protected with `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is set.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60_000);

    const due = await prisma.appointment.findMany({
      where: {
        status: { in: ACTIVE_STATUSES },
        date: { gt: now, lte: in24h },
        reminderSentAt: null,
      },
      include: {
        user: { select: { name: true, email: true } },
        stylist: { select: { name: true, email: true, latitude: true, longitude: true } },
      },
      orderBy: { date: "asc" },
    });

    let sent = 0;
    for (const cita of due) {
      // Claim the row so overlapping cron runs do not send twice.
      const claim = await prisma.appointment.updateMany({
        where: { id: cita.id, reminderSentAt: null },
        data: { reminderSentAt: new Date() },
      });
      if (claim.count === 0) continue;

      await notifyAppointmentReminder(cita);
      sent += 1;
    }

    return NextResponse.json({ ok: true, due: due.length, sent });
  } catch (error) {
    console.error("[/api/cron/appointment-reminders GET]", error);
    return NextResponse.json(
      { error: "Error al enviar recordatorios" },
      { status: 500 }
    );
  }
}

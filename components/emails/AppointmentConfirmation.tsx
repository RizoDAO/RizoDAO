import EmailLayout, { EmailButton, RIZO_COLORS } from "./EmailLayout";

export type AppointmentStatus = "pending" | "confirmed" | "cancelled";

export type AppointmentConfirmationProps = {
  name: string;
  stylistName: string;
  date: string;
  time: string;
  address: string;
  status: AppointmentStatus;
  isStylist?: boolean;
  clientName?: string;
  notes?: string | null;
  appUrl: string;
};

const STATUS_COPY: Record<
  AppointmentStatus,
  { title: string; intro: string; preheader: string; badge: string }
> = {
  pending: {
    title: "Solicitud de cita recibida",
    intro: "Recibimos tu solicitud de cita. Te avisaremos cuando sea confirmada.",
    preheader: "Recibimos tu solicitud de cita en RIZO.",
    badge: "Pendiente de confirmación",
  },
  confirmed: {
    title: "¡Tu cita está confirmada!",
    intro: "Tu cita fue confirmada. Te esperamos.",
    preheader: "Tu cita en RIZO fue confirmada.",
    badge: "Confirmada",
  },
  cancelled: {
    title: "Tu cita fue cancelada",
    intro: "Tu cita fue cancelada. Si fue un error, puedes agendar de nuevo.",
    preheader: "Tu cita en RIZO fue cancelada.",
    badge: "Cancelada",
  },
};

export default function AppointmentConfirmation({
  name,
  stylistName,
  date,
  time,
  address,
  status,
  isStylist = false,
  clientName,
  notes,
  appUrl,
}: AppointmentConfirmationProps) {
  const copy = STATUS_COPY[status];

  const intro = isStylist
    ? status === "pending"
      ? `${clientName || name} solicitó una cita contigo. Revísala en tu agenda.`
      : status === "confirmed"
        ? `La cita con ${clientName || name} fue confirmada.`
        : `La cita con ${clientName || name} fue cancelada.`
    : copy.intro;

  return (
    <EmailLayout preheader={copy.preheader}>
      <h1
        style={{
          margin: "0 0 12px",
          fontSize: 22,
          fontWeight: 700,
          color: RIZO_COLORS.purpleDark,
        }}
      >
        {copy.title}
      </h1>
      <p style={{ margin: "0 0 8px", fontSize: 14, lineHeight: 1.6, color: RIZO_COLORS.ink }}>
        Hola {name},
      </p>
      <p style={{ margin: "0 0 20px", fontSize: 14, lineHeight: 1.6, color: RIZO_COLORS.ink }}>
        {intro}
      </p>

      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{
          backgroundColor: RIZO_COLORS.background,
          borderRadius: 12,
          padding: "16px 20px",
        }}
      >
        <tbody>
          {[
            ["Estado", copy.badge],
            ["Fecha", date],
            ["Hora", time],
            ["Estilista", stylistName],
            ["Dirección", address],
            ...(clientName && isStylist ? [["Clienta", clientName]] : []),
            ...(notes ? [["Notas", notes]] : []),
          ].map(([label, value]) => (
            <tr key={label}>
              <td style={{ padding: "4px 0", fontSize: 12, color: RIZO_COLORS.muted, width: 110, verticalAlign: "top" }}>
                {label}
              </td>
              <td style={{ padding: "4px 0", fontSize: 13, fontWeight: 600, color: RIZO_COLORS.ink }}>
                {value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <EmailButton href={`${appUrl}/agenda`}>Ver mi agenda</EmailButton>

      <p style={{ margin: 0, fontSize: 12, color: RIZO_COLORS.muted }}>
        Si necesitas cambiar o cancelar tu cita, hazlo desde tu agenda en RIZO.
      </p>
    </EmailLayout>
  );
}

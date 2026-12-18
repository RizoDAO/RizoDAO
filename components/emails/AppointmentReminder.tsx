import EmailLayout, { EmailButton, RIZO_COLORS } from "./EmailLayout";

export type AppointmentReminderProps = {
  name: string;
  stylistName: string;
  date: string;
  time: string;
  address: string;
  isStylist?: boolean;
  clientName?: string;
  notes?: string | null;
  appUrl: string;
};

export default function AppointmentReminder({
  name,
  stylistName,
  date,
  time,
  address,
  isStylist = false,
  clientName,
  notes,
  appUrl,
}: AppointmentReminderProps) {
  return (
    <EmailLayout preheader={`Recordatorio: tu cita es el ${date} a las ${time}.`}>
      <h1
        style={{
          margin: "0 0 12px",
          fontSize: 22,
          fontWeight: 700,
          color: RIZO_COLORS.purpleDark,
        }}
      >
        Recordatorio de cita
      </h1>
      <p style={{ margin: "0 0 8px", fontSize: 14, lineHeight: 1.6, color: RIZO_COLORS.ink }}>
        Hola {name},
      </p>
      <p style={{ margin: "0 0 20px", fontSize: 14, lineHeight: 1.6, color: RIZO_COLORS.ink }}>
        {isStylist
          ? `Te recordamos que tienes una cita con ${clientName || name} en aproximadamente 24 horas.`
          : "Te recordamos que tienes una cita en aproximadamente 24 horas."}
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
        Si no puedes asistir, cancela tu cita desde tu agenda en RIZO.
      </p>
    </EmailLayout>
  );
}

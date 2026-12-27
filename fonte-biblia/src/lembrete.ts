// Lembrete diário por arquivo de agenda (.ics): toca mesmo com o app fechado, em Android, iPhone e computador, sem servidor.
const z = (n: number) => String(n).padStart(2, "0");
export function criarICS(hora: string, plano: string, agora = new Date()): string {
  const [h, m] = hora.split(":").map(Number), d = new Date(agora); d.setHours(h, m, 0, 0); if (d <= agora) d.setDate(d.getDate() + 1);
  const local = (x: Date) => `${x.getFullYear()}${z(x.getMonth() + 1)}${z(x.getDate())}T${z(x.getHours())}${z(x.getMinutes())}00`, fim = new Date(+d + 15 * 6e4);
  const esc = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RBC//Biblia e Harpa//PT", "BEGIN:VEVENT", "UID:leitura-diaria@roberiobc.github.io", `DTSTAMP:${agora.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART:${local(d)}`, `DTEND:${local(fim)}`, "RRULE:FREQ=DAILY", `SUMMARY:${esc("Leitura da Bíblia")}`, `DESCRIPTION:${esc(plano + "\nhttps://roberiobc.github.io/biblia-concordancia/#plano")}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", `DESCRIPTION:${esc("Hora da leitura da Bíblia")}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}

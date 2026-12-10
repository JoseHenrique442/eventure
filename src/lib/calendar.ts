interface CalendarEvent { id: string; name: string; description?: string | null; location?: string | null; start_date: string; end_date: string }

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (v: string) => v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

export const buildIcs = (e: CalendarEvent) => [
  "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Eventure//PT-BR", "BEGIN:VEVENT",
  `UID:${e.id}@eventure`, `DTSTAMP:${stamp(new Date().toISOString())}`,
  `DTSTART:${stamp(e.start_date)}`, `DTEND:${stamp(e.end_date)}`,
  `SUMMARY:${esc(e.name)}`,
  ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
  ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []),
  "END:VEVENT", "END:VCALENDAR",
].join("\r\n");

export const downloadIcs = (e: CalendarEvent) => {
  const url = URL.createObjectURL(new Blob([buildIcs(e)], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${e.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
  a.click();
  URL.revokeObjectURL(url);
};

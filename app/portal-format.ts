// Ein gemeinsamer Formatierer (24.12.2026, 600 Unterlagen): `new Intl.DateTimeFormat` kostet je Aufruf rund eine Millisekunde – je Zeile einmal
// gebaut war das am Kalender mit Fristen eine ganze Sekunde.
const TAG = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

export const fmtDate = (value: string | null) => value ? TAG.format(new Date(`${value}T12:00:00Z`)) : "ohne Dokumentdatum";

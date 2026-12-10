import { describe, expect, it } from "vitest";
import { defaultFilters, filterEvents } from "@/lib/eventFilters";

const now = new Date("2027-01-01T00:00:00Z");
const events = [
  { name: "Show", event_type: "presencial", start_date: "2027-02-01", end_date: "2027-02-02", min_price: 100, has_celebrity: 1 },
  { name: "Webinar", event_type: "online", start_date: "2026-05-01", end_date: "2026-05-01", min_price: 0, has_celebrity: 0 },
  { name: "Congresso", event_type: "hibrido", start_date: "2027-03-01", end_date: "2027-03-03", min_price: 50, has_celebrity: 0 },
];
const names = (f: Partial<typeof defaultFilters>) => filterEvents(events, { ...defaultFilters, ...f }, now).map((e) => e.name);

describe("filterEvents", () => {
  it("filtra por tipo", () => expect(names({ type: "online" })).toEqual(["Webinar"]));
  it("mostra só eventos que ainda não terminaram", () => expect(names({ period: "proximos" })).toEqual(["Show", "Congresso"]));
  it("mostra só eventos encerrados", () => expect(names({ period: "encerrados" })).toEqual(["Webinar"]));
  it("filtra pelo menor preço de ingresso", () => expect(names({ maxPrice: 50 })).toEqual(["Webinar", "Congresso"]));
  it("filtra eventos com celebridades", () => expect(names({ celebritiesOnly: true })).toEqual(["Show"]));
});

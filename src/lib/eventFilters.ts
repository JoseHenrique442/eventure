export interface FilterableEvent {
  name: string;
  description?: string | null;
  location?: string | null;
  event_type: string;
  start_date: string;
  end_date: string;
  min_price?: number | null;
  has_celebrity?: number | boolean | null;
}

export interface EventFilters {
  search: string;
  type: "todos" | "presencial" | "online" | "hibrido";
  period: "todos" | "proximos" | "encerrados";
  maxPrice: number | null; // null = qualquer preço
  celebritiesOnly: boolean;
}

export const defaultFilters: EventFilters = {
  search: "", type: "todos", period: "todos", maxPrice: null, celebritiesOnly: false,
};

export const filterEvents = <T extends FilterableEvent>(events: T[], f: EventFilters, now = new Date()): T[] => {
  const term = f.search.toLowerCase().trim();
  return events.filter((e) => {
    if (term && ![e.name, e.description, e.location, e.event_type].some((v) => v?.toLowerCase().includes(term))) return false;
    if (f.type !== "todos" && e.event_type !== f.type) return false;
    if (f.period === "proximos" && new Date(e.end_date) < now) return false;
    if (f.period === "encerrados" && new Date(e.end_date) >= now) return false;
    if (f.maxPrice !== null && (e.min_price == null || Number(e.min_price) > f.maxPrice)) return false;
    if (f.celebritiesOnly && !e.has_celebrity) return false;
    return true;
  });
};

import { useQuery } from "@tanstack/react-query";
import { eventsApi } from "@/lib/api";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { EventCard } from "@/components/EventCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import eventureLogoUrl from "@/assets/eventure-logo.png";
import { useEventSearch } from "@/hooks/useEventSearch";
import { useMemo, useState } from "react";
import { defaultFilters, filterEvents, type EventFilters, type FilterableEvent } from "@/lib/eventFilters";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";

type HomeEvent = FilterableEvent & { id: string; image_url?: string | null; event_type: "presencial" | "online" | "hibrido" };

const Index = () => {
  const { searchTerm, setSearchTerm } = useEventSearch();
  
  const { data: events, isLoading } = useQuery({
    queryKey: ["events"],
    queryFn: () => eventsApi.getAll(),
  });

  const [filters, setFilters] = useState<Omit<EventFilters, "search">>(defaultFilters);
  const filtersActive = filters.type !== "todos" || filters.period !== "todos" || filters.maxPrice !== null || filters.celebritiesOnly;
  const update = (patch: Partial<typeof filters>) => setFilters((f) => ({ ...f, ...patch }));

  const filteredEvents = useMemo(
    () => filterEvents((events ?? []) as HomeEvent[], { ...filters, search: searchTerm }),
    [events, filters, searchTerm]
  );
  const clearAll = () => { setSearchTerm(''); setFilters(defaultFilters); };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <Hero />
      
      <main className="flex-1">
        <section className="container py-16" id="eventos-section">
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-3xl md:text-4xl font-bold">
                {searchTerm 
                  ? `Resultados para "${searchTerm}"` 
                  : "Eventos em Destaque"
                }
              </h2>
              {searchTerm && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSearchTerm('')}
                  className="gap-2"
                >
                  <X className="w-4 h-4" />
                  Limpar busca
                </Button>
              )}
            </div>
            <p className="text-lg text-muted-foreground">
              {searchTerm || filtersActive
                ? `${filteredEvents.length} evento${filteredEvents.length !== 1 ? 's' : ''} encontrado${filteredEvents.length !== 1 ? 's' : ''}`
                : "Descubra os eventos mais populares e comece sua jornada"
              }
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-4 mb-8 p-4 rounded-lg border bg-card">
            <div className="space-y-1">
              <Label>Tipo</Label>
              <Select value={filters.type} onValueChange={(v) => update({ type: v as EventFilters["type"] })}>
                <SelectTrigger className="w-40" aria-label="Tipo"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="presencial">Presencial</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="hibrido">Híbrido</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Quando</Label>
              <Select value={filters.period} onValueChange={(v) => update({ period: v as EventFilters["period"] })}>
                <SelectTrigger className="w-40" aria-label="Quando"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Qualquer data</SelectItem>
                  <SelectItem value="proximos">Próximos</SelectItem>
                  <SelectItem value="encerrados">Encerrados</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Preço</Label>
              <Select value={filters.maxPrice === null ? "todos" : String(filters.maxPrice)}
                onValueChange={(v) => update({ maxPrice: v === "todos" ? null : Number(v) })}>
                <SelectTrigger className="w-40" aria-label="Preço"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Qualquer preço</SelectItem>
                  <SelectItem value="0">Grátis</SelectItem>
                  <SelectItem value="50">Até R$ 50</SelectItem>
                  <SelectItem value="100">Até R$ 100</SelectItem>
                  <SelectItem value="200">Até R$ 200</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 h-10">
              <Switch id="f-celeb" checked={filters.celebritiesOnly} onCheckedChange={(c) => update({ celebritiesOnly: c })} />
              <Label htmlFor="f-celeb">Com celebridades</Label>
            </div>
            {(filtersActive || searchTerm) && (
              <Button variant="ghost" size="sm" onClick={clearAll} className="gap-1"><X className="w-4 h-4" />Limpar filtros</Button>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="space-y-4">
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-8 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </div>
          ) : filteredEvents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <EventCard
                  key={event.id}
                  id={event.id}
                  name={event.name}
                  description={event.description || ""}
                  startDate={event.start_date}
                  endDate={event.end_date}
                  location={event.location || ""}
                  eventType={event.event_type}
                  imageUrl={event.image_url || undefined}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-xl text-muted-foreground mb-4">
                {searchTerm ? `Nenhum evento encontrado para "${searchTerm}"` : "Nenhum evento com esses filtros"}
              </p>
              <p className="text-muted-foreground mb-6">
                Tente buscar por outros termos ou explore todos os eventos disponíveis
              </p>
              <Button 
                variant="outline"
                onClick={clearAll}
              >
                Ver todos os eventos
              </Button>
            </div>
          )}
        </section>

        <section className="bg-muted/30 py-16">
          <div className="container">
            <div className="text-center max-w-3xl mx-auto space-y-6">
              <h2 className="text-3xl md:text-4xl font-bold">
                Organize seu próximo evento
              </h2>
              <p className="text-lg text-muted-foreground">
                Crie, gerencie e acompanhe seus eventos com nossa plataforma completa
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <button className="px-8 py-3 rounded-lg gradient-primary text-white font-medium hover:shadow-glow transition-all">
                  Criar Evento
                </button>
                <button className="px-8 py-3 rounded-lg border border-primary text-primary font-medium hover:bg-primary/10 transition-all">
                  Saiba Mais
                </button>
              </div>
            </div>
          </div>
        </section>

        <footer className="border-t py-12 mt-16">
          <div className="container">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <img 
                src={eventureLogoUrl} 
                alt="Eventure" 
                className="h-8 w-auto"
              />
              <p className="text-sm text-muted-foreground">
                © 2025 Eventure. Todos os direitos reservados.
              </p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Index;

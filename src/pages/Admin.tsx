import { Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { adminApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const brl = (v: number | null | undefined) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const date = (d: string) => new Date(d).toLocaleDateString("pt-BR");

const toCsv = (rows: Record<string, string | number | null>[]) => {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(";"), ...rows.map((r) => cols.map((c) => esc(r[c])).join(";"))].join("\n");
};

const Admin = () => {
  const { user, loading } = useAuth();
  const { data: role, isLoading: roleLoading } = useUserRole(user?.id);
  const { toast } = useToast();
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => adminApi.stats(),
    enabled: role === "admin",
  });

  if (!loading && !user) return <Navigate to="/auth" replace />;
  if (!roleLoading && role && role !== "admin") return <Navigate to="/" replace />;

  const exportCsv = async (id: string, name: string) => {
    try {
      const rows = await adminApi.eventEnrollments(id);
      if (!rows.length) return toast({ title: "Nenhum inscrito neste evento" });
      const blob = new Blob(["\ufeff" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `inscritos-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      toast({ title: "Erro ao exportar", description: (e as Error).message, variant: "destructive" });
    }
  };

  const t = data?.totals;
  const cards = t ? [
    ["Inscrições", t.total_enrollments],
    ["Confirmadas", t.confirmed_enrollments],
    ["Pendentes", t.pending_enrollments],
    ["Check-ins", t.total_checkins],
    ["Receita", brl(t.total_revenue)],
  ] : [];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-10 space-y-8">
        <h1 className="text-3xl font-bold">Painel do administrador</h1>
        {isLoading || roleLoading ? (
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        ) : error ? (
          <p className="text-destructive">{(error as Error).message}</p>
        ) : data && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {cards.map(([label, value]) => (
                <Card key={label as string}>
                  <CardContent className="pt-6">
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="text-2xl font-bold">{value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader><CardTitle>Por evento</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-muted-foreground">
                    <tr><th className="py-2">Evento</th><th>Data</th><th>Inscrições</th><th>Confirmadas</th><th>Receita</th><th /></tr>
                  </thead>
                  <tbody>
                    {data.byEvent.map((e) => (
                      <tr key={e.id} className="border-t">
                        <td className="py-2 font-medium">{e.name}</td>
                        <td>{date(e.start_date)}</td>
                        <td>{e.enrollments}</td>
                        <td>{e.confirmed}</td>
                        <td>{brl(e.revenue)}</td>
                        <td className="text-right">
                          <Button size="sm" variant="outline" onClick={() => exportCsv(e.id, e.name)}>
                            <Download className="h-4 w-4 mr-1" /> CSV
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-3 gap-6">
              <Card>
                <CardHeader><CardTitle>Ingressos vendidos</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {data.byTicket.map((b) => (
                    <div key={b.ticket_type} className="flex justify-between capitalize">
                      <span>{b.ticket_type}</span><span className="font-semibold">{b.sold}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card className="md:col-span-2">
                <CardHeader><CardTitle>Pagamentos pendentes</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {data.pending.length === 0 && <p className="text-muted-foreground">Nenhum pagamento pendente.</p>}
                  {data.pending.map((p) => (
                    <div key={p.id} className="flex justify-between gap-4 border-b pb-2 text-sm">
                      <div>
                        <p className="font-medium">{p.participant_name}</p>
                        <p className="text-muted-foreground">{p.participant_email} · {p.event_name}</p>
                      </div>
                      <div className="text-right">
                        <p className="capitalize">{p.ticket_type ?? "—"}</p>
                        <p className="font-semibold">{brl(p.price)}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Admin;

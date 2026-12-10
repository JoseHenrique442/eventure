import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Award, Printer, ShieldCheck } from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { certificatesApi } from "@/lib/api";
import logo from "@/assets/eventure-logo.png";

const fmt = (d: string) => format(new Date(d), "dd 'de' MMMM 'de' yyyy", { locale: ptBR });

const Certificado = () => {
  const { codigo = "" } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["certificate", codigo],
    queryFn: () => certificatesApi.getByCode(codigo),
    retry: false,
  });

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="print:hidden"><Header /></div>
      <main className="container mx-auto px-4 py-10 max-w-4xl">
        {isLoading ? (
          <Skeleton className="h-96 w-full" />
        ) : error || !data ? (
          <div className="text-center py-20 space-y-4">
            <h1 className="text-2xl font-bold">Certificado indisponível</h1>
            <p className="text-muted-foreground">{(error as Error)?.message}</p>
            <Button asChild variant="outline"><Link to="/">Voltar para eventos</Link></Button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden">
              <p className="flex items-center gap-2 text-sm text-green-700">
                <ShieldCheck className="h-4 w-4" /> Certificado válido e autêntico
              </p>
              <Button onClick={() => window.print()} className="gradient-primary text-white">
                <Printer className="h-4 w-4 mr-2" /> Imprimir / salvar em PDF
              </Button>
            </div>
            <article className="bg-white border-8 border-double border-primary/40 rounded-lg p-8 sm:p-14 text-center space-y-6 shadow-lg print:shadow-none">
              <img src={logo} alt="Eventure" className="h-10 mx-auto" />
              <Award className="h-12 w-12 mx-auto text-primary" />
              <h1 className="text-3xl sm:text-4xl font-bold tracking-wide uppercase">Certificado de participação</h1>
              <p className="text-muted-foreground">Certificamos que</p>
              <p className="text-2xl sm:text-3xl font-semibold text-primary">{data.participant_name}</p>
              <p className="max-w-2xl mx-auto leading-relaxed">
                participou do evento <strong>{data.event_name}</strong>, realizado de {fmt(data.start_date)} a {fmt(data.end_date)}
                {data.location ? <>, em {data.location}</> : null}.
              </p>
              <div className="pt-6 text-xs text-muted-foreground space-y-1">
                <p>Código de validação: <span className="font-mono text-foreground">{data.code}</span></p>
                <p>Valide em {window.location.origin}/certificado/{data.code}</p>
              </div>
            </article>
          </>
        )}
      </main>
    </div>
  );
};

export default Certificado;

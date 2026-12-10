import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Camera, CheckCircle2, Loader2, ScanLine, XCircle } from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { checkinApi } from "@/lib/api";

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
const getDetector = (): Detector | null => {
  const D = (window as unknown as { BarcodeDetector?: new (o: object) => Detector }).BarcodeDetector;
  return D ? new D({ formats: ["qr_code"] }) : null;
};

const CheckIn = () => {
  const { user, loading } = useAuth();
  const { data: role, isLoading: roleLoading } = useUserRole(user?.id);
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mutation = useMutation({ mutationFn: (c: string) => checkinApi.checkIn(c) });
  const canScan = typeof window !== "undefined" && !!getDetector();

  useEffect(() => {
    if (!scanning) return;
    let stream: MediaStream | null = null;
    let stop = false;
    const detector = getDetector();
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!videoRef.current || !detector) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        while (!stop) {
          const found = await detector.detect(videoRef.current).catch(() => []);
          if (found[0]?.rawValue) {
            setCode(found[0].rawValue);
            mutation.mutate(found[0].rawValue);
            setScanning(false);
            break;
          }
          await new Promise((r) => setTimeout(r, 300));
        }
      } catch {
        setScanning(false);
      }
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  if (!loading && !user) return <Navigate to="/auth" replace />;
  if (!roleLoading && role && role !== "admin") return <Navigate to="/" replace />;

  const result = mutation.data;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-10 max-w-xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ScanLine className="h-5 w-5" /> Check-in de participantes</CardTitle>
            <CardDescription>Leia o QR code do ingresso ou digite o código de confirmação.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="space-y-3"
              onSubmit={(e) => { e.preventDefault(); if (code.trim()) mutation.mutate(code.trim()); }}
            >
              <Label htmlFor="checkin-code">Código do ingresso</Label>
              <div className="flex gap-2">
                <Input id="checkin-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ex.: DEMO-EVENTURE-001" />
                <Button type="submit" disabled={mutation.isPending || !code.trim()} className="gradient-primary text-white">
                  {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Validar"}
                </Button>
              </div>
            </form>
            {canScan && (
              <Button variant="outline" className="w-full" onClick={() => setScanning((s) => !s)}>
                <Camera className="h-4 w-4 mr-2" /> {scanning ? "Parar câmera" : "Ler QR code com a câmera"}
              </Button>
            )}
            {scanning && <video ref={videoRef} className="w-full rounded-lg bg-black" muted playsInline />}
          </CardContent>
        </Card>

        {result && (
          <Card className={result.ok ? "border-green-500" : "border-destructive"} role="status">
            <CardContent className="pt-6 flex gap-3">
              {result.ok ? <CheckCircle2 className="h-8 w-8 text-green-600 shrink-0" /> : <XCircle className="h-8 w-8 text-destructive shrink-0" />}
              <div className="space-y-1">
                <p className="font-semibold">{result.ok ? "Check-in realizado" : result.data.error}</p>
                {result.data.participant_name && <p>{result.data.participant_name}</p>}
                {result.data.event_name && (
                  <p className="text-sm text-muted-foreground">
                    {result.data.event_name}{result.data.ticket_type ? ` · ingresso ${result.data.ticket_type}` : ""}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default CheckIn;

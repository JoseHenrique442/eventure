import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { activitiesApi, speakersApi } from "@/lib/api";
import { ConfirmDelete } from "./ConfirmDelete";
import { fromLocalInput, toLocalInput } from "./dates";

interface Activity {
  id: string; title: string; description?: string | null; activity_date: string; duration: number; location?: string | null;
}

export const ActivityAdminActions = ({ activity, onChange }: { activity: Activity; onChange: () => void }) => {
  const { toast } = useToast();
  const fail = (e: unknown) => toast({ title: "Erro", description: (e as Error).message, variant: "destructive" });
  const remove = async () => {
    try { await activitiesApi.delete(activity.id); toast({ title: "Atividade excluída" }); onChange(); } catch (e) { fail(e); }
  };
  return (
    <div className="flex gap-1">
      <EditActivity activity={activity} onChange={onChange} />
      <SpeakersDialog activityId={activity.id} onChange={onChange} />
      <ConfirmDelete
        trigger={<Button variant="ghost" size="icon" aria-label="Excluir atividade"><Trash2 className="h-4 w-4 text-destructive" /></Button>}
        title="Excluir esta atividade?"
        description="A atividade e suas avaliações serão apagadas."
        onConfirm={remove}
      />
    </div>
  );
};

const EditActivity = ({ activity, onChange }: { activity: Activity; onChange: () => void }) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: activity.title, description: activity.description ?? "", location: activity.location ?? "",
    activity_date: toLocalInput(activity.activity_date), duration: String(activity.duration),
  });
  const { toast } = useToast();
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const save = async () => {
    if (form.title.trim().length < 3 || !form.activity_date || !(Number(form.duration) > 0)) {
      return toast({ title: "Preencha título, data e duração", variant: "destructive" });
    }
    try {
      await activitiesApi.update(activity.id, {
        title: form.title, description: form.description || null, location: form.location || null,
        activity_date: fromLocalInput(form.activity_date), duration: Number(form.duration),
      });
      toast({ title: "Atividade atualizada" });
      setOpen(false);
      onChange();
    } catch (e) {
      toast({ title: "Erro ao salvar", description: (e as Error).message, variant: "destructive" });
    }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Editar atividade"><Pencil className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Editar atividade</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label htmlFor="ac-title">Título</Label><Input id="ac-title" value={form.title} onChange={set("title")} /></div>
          <div><Label htmlFor="ac-desc">Descrição</Label><Textarea id="ac-desc" value={form.description} onChange={set("description")} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="ac-date">Data e hora</Label><Input id="ac-date" type="datetime-local" value={form.activity_date} onChange={set("activity_date")} /></div>
            <div><Label htmlFor="ac-dur">Duração (min)</Label><Input id="ac-dur" type="number" min={1} value={form.duration} onChange={set("duration")} /></div>
          </div>
          <div><Label htmlFor="ac-loc">Local</Label><Input id="ac-loc" value={form.location} onChange={set("location")} /></div>
        </div>
        <DialogFooter><Button onClick={save}>Salvar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const SpeakersDialog = ({ activityId, onChange }: { activityId: string; onChange: () => void }) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const [novo, setNovo] = useState({ name: "", speaker_type: "especialista" as "especialista" | "celebridade", area: "", bio: "" });
  const qc = useQueryClient();
  const { toast } = useToast();
  const all = useQuery({ queryKey: ["all-speakers"], queryFn: () => speakersApi.getWithDetails(), enabled: open });
  const linked = useQuery({ queryKey: ["activity-speakers", activityId], queryFn: () => speakersApi.getByActivity(activityId), enabled: open });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["all-speakers"] });
    qc.invalidateQueries({ queryKey: ["activity-speakers", activityId] });
    qc.invalidateQueries({ queryKey: ["event-speakers"] });
    onChange();
  };
  const run = async (fn: () => Promise<unknown>, msg: string) => {
    try { await fn(); toast({ title: msg }); refresh(); } catch (e) {
      toast({ title: "Erro", description: (e as Error).message, variant: "destructive" });
    }
  };
  const create = () => {
    if (!novo.name.trim() || !novo.area.trim()) return toast({ title: "Informe nome e área", variant: "destructive" });
    run(async () => {
      const { id } = await speakersApi.create(novo) as { id: string };
      await speakersApi.link(id, activityId);
      setNovo({ ...novo, name: "", area: "", bio: "" });
    }, "Palestrante cadastrado e vinculado");
  };
  const linkedIds = new Set((linked.data ?? []).map((s) => s.id));
  const available = (all.data ?? []).filter((s: { id: string }) => !linkedIds.has(s.id));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Palestrantes da atividade"><Users className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Palestrantes da atividade</DialogTitle></DialogHeader>
        <div className="space-y-2">
          {(linked.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">Nenhum palestrante vinculado.</p>}
          {(linked.data ?? []).map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded border px-3 py-2 text-sm">
              <span>{s.name} <span className="text-muted-foreground">· {s.speaker_type}</span></span>
              <Button variant="ghost" size="icon" aria-label={`Remover ${s.name}`}
                onClick={() => run(() => speakersApi.unlink(s.id, activityId), "Palestrante removido")}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        {available.length > 0 && (
          <div className="flex gap-2">
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger aria-label="Palestrante existente"><SelectValue placeholder="Escolher palestrante cadastrado" /></SelectTrigger>
              <SelectContent>
                {available.map((s: { id: string; name: string }) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button disabled={!selected} onClick={() => run(async () => { await speakersApi.link(selected, activityId); setSelected(""); }, "Palestrante vinculado")}>
              Vincular
            </Button>
          </div>
        )}
        <div className="space-y-3 border-t pt-4">
          <p className="font-medium">Novo palestrante</p>
          <div><Label htmlFor="sp-name">Nome</Label><Input id="sp-name" value={novo.name} onChange={(e) => setNovo({ ...novo, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tipo</Label>
              <Select value={novo.speaker_type} onValueChange={(v) => setNovo({ ...novo, speaker_type: v as typeof novo.speaker_type })}>
                <SelectTrigger aria-label="Tipo do palestrante"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="especialista">Especialista</SelectItem>
                  <SelectItem value="celebridade">Celebridade</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="sp-area">{novo.speaker_type === "especialista" ? "Área de atuação" : "Área de fama"}</Label>
              <Input id="sp-area" value={novo.area} onChange={(e) => setNovo({ ...novo, area: e.target.value })} />
            </div>
          </div>
          <div><Label htmlFor="sp-bio">Biografia</Label><Textarea id="sp-bio" value={novo.bio} onChange={(e) => setNovo({ ...novo, bio: e.target.value })} /></div>
          <Button onClick={create} className="w-full">Cadastrar e vincular</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

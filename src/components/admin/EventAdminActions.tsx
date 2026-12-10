import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { eventsApi } from "@/lib/api";
import type { EventInput } from "@/lib/api-types";
import { ConfirmDelete } from "./ConfirmDelete";
import { fromLocalInput, toLocalInput } from "./dates";

type EventData = EventInput & { id: string };

export const EventAdminActions = ({ event }: { event: EventData }) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: event.name, description: event.description ?? "", location: event.location ?? "",
    event_type: event.event_type, image_url: event.image_url ?? "",
    start_date: toLocalInput(event.start_date), end_date: toLocalInput(event.end_date),
  });
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const save = async () => {
    if (form.name.trim().length < 3 || !form.start_date || !form.end_date) {
      return toast({ title: "Preencha nome, início e fim", variant: "destructive" });
    }
    if (form.end_date < form.start_date) {
      return toast({ title: "O fim deve ser depois do início", variant: "destructive" });
    }
    setSaving(true);
    try {
      await eventsApi.update(event.id, {
        ...form, start_date: fromLocalInput(form.start_date), end_date: fromLocalInput(form.end_date),
        description: form.description || null, location: form.location || null, image_url: form.image_url || null,
      });
      await qc.invalidateQueries({ queryKey: ["event", event.id] });
      qc.invalidateQueries({ queryKey: ["events"] });
      toast({ title: "Evento atualizado" });
      setOpen(false);
    } catch (e) {
      toast({ title: "Erro ao salvar", description: (e as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await eventsApi.delete(event.id);
      qc.invalidateQueries({ queryKey: ["events"] });
      toast({ title: "Evento excluído" });
      navigate("/");
    } catch (e) {
      toast({ title: "Erro ao excluir", description: (e as Error).message, variant: "destructive" });
    }
  };

  return (
    <div className="flex gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="secondary" size="sm"><Pencil className="h-4 w-4 mr-1" /> Editar evento</Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Editar evento</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label htmlFor="ev-name">Nome</Label><Input id="ev-name" value={form.name} onChange={set("name")} /></div>
            <div><Label htmlFor="ev-desc">Descrição</Label><Textarea id="ev-desc" value={form.description} onChange={set("description")} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="ev-start">Início</Label><Input id="ev-start" type="datetime-local" value={form.start_date} onChange={set("start_date")} /></div>
              <div><Label htmlFor="ev-end">Fim</Label><Input id="ev-end" type="datetime-local" value={form.end_date} onChange={set("end_date")} /></div>
            </div>
            <div><Label htmlFor="ev-loc">Local</Label><Input id="ev-loc" value={form.location} onChange={set("location")} /></div>
            <div>
              <Label>Tipo</Label>
              <Select value={form.event_type} onValueChange={(v) => setForm({ ...form, event_type: v as EventInput["event_type"] })}>
                <SelectTrigger aria-label="Tipo do evento"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="presencial">Presencial</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="hibrido">Híbrido</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label htmlFor="ev-img">URL da imagem</Label><Input id="ev-img" value={form.image_url} onChange={set("image_url")} /></div>
          </div>
          <DialogFooter><Button onClick={save} disabled={saving}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDelete
        trigger={<Button variant="destructive" size="sm"><Trash2 className="h-4 w-4 mr-1" /> Excluir evento</Button>}
        title="Excluir este evento?"
        description="O evento, suas atividades, ingressos e inscrições serão apagados. Isso não pode ser desfeito."
        onConfirm={remove}
      />
    </div>
  );
};

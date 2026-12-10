import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { evaluationsApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Props {
  activityId: string;
  existing?: { rating: number; comment: string | null };
}

export const ActivityRating = ({ activityId, existing }: Props) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutation = useMutation({
    mutationFn: () => evaluationsApi.create({ activity_id: activityId, rating, comment }),
    onSuccess: () => {
      toast({ title: "Avaliação enviada", description: "Obrigado pela sua opinião!" });
      queryClient.invalidateQueries({ queryKey: ["my-evaluations"] });
      queryClient.invalidateQueries({ queryKey: ["activities-ranking"] });
    },
    onError: (e: Error) => toast({ title: "Não foi possível avaliar", description: e.message, variant: "destructive" }),
  });

  if (existing) {
    return (
      <div className="flex items-center gap-1 text-sm text-muted-foreground">
        Sua nota:
        {[1, 2, 3, 4, 5].map(n => (
          <Star key={n} className={`h-4 w-4 ${n <= existing.rating ? "fill-primary text-primary" : ""}`} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Nota da atividade">
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} type="button" role="radio" aria-checked={rating === n}
            aria-label={`${n} estrela${n > 1 ? "s" : ""}`} onClick={() => setRating(n)}>
            <Star className={`h-5 w-5 ${n <= rating ? "fill-primary text-primary" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>
      {rating > 0 && (
        <>
          <Textarea placeholder="Comentário (opcional)" value={comment} maxLength={1000}
            onChange={e => setComment(e.target.value)} />
          <Button size="sm" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            Enviar avaliação
          </Button>
        </>
      )}
    </div>
  );
};

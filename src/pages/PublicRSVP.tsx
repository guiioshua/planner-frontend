import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useRsvpBySlug, useConfirmRsvp } from "@/hooks/useRsvpBySlug";
import { RSVPStatus } from "@/types";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { addGuestToInvitation, errorMessage } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { RSVPSuccessScreen } from "@/components/public/RSVPSuccessScreen";
import { RsvpInvitationView } from "@/components/public/RsvpInvitationView";

export default function PublicRSVP() {
  const { slug } = useParams<{ slug: string }>();
  const { mutateAsync: confirmRSVP } = useConfirmRsvp(slug);
  const { data: invitation, isLoading, error } = useRsvpBySlug(slug);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [statuses, setStatuses] = useState<Record<string, RSVPStatus>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pre-populate switches with saved DB values so returning guests see their prior answers
  useEffect(() => {
    if (invitation) {
      const initial: Record<string, RSVPStatus> = {};
      invitation.people.forEach((p) => {
        initial[p.id] = p.status;
      });
      setStatuses(initial);
    }
  }, [invitation?.id]); // run once when the invitation is first loaded

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground font-serif text-xl">Convite não encontrado.</p>
      </div>
    );
  }

  function handleToggle(personId: string, confirmed: boolean) {
    setStatuses((prev) => ({ ...prev, [personId]: confirmed ? "confirmed" : "declined" }));
  }

  async function handleSubmit() {
    setIsSubmitting(true);
    try {
      await confirmRSVP(statuses);
      setSubmitted(true);
      toast.success("Presença confirmada!");
    } catch (err) {
      console.error(err);
      toast.error(errorMessage(err, "Erro ao confirmar presença"));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddGuest(guest: { fullName: string; phone: string; isChild: boolean }) {
    await addGuestToInvitation(slug!, { ...guest, status: "confirmed" });
    await queryClient.invalidateQueries({ queryKey: ["invitation", slug] });
  }

  if (submitted) {
    return <RSVPSuccessScreen slug={slug!} onEdit={() => setSubmitted(false)} />;
  }

  return (
    <RsvpInvitationView
      className="min-h-screen"
      invitation={invitation}
      statuses={statuses}
      isSubmitting={isSubmitting}
      onToggle={handleToggle}
      onSubmit={handleSubmit}
      onAddGuest={handleAddGuest}
      onViewGifts={() => navigate(`/gifts/${slug}`)}
    />
  );
}

import type { RsvpInvitation, RSVPStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { BotanicalAccent } from "@/components/BotanicalAccent";
import { Gift, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { CoverImageViewer } from "@/components/public/CoverImageViewer";
import { RSVPPersonRow } from "@/components/public/RSVPPersonRow";
import { AddGuestForm } from "@/components/public/AddGuestForm";

interface RsvpInvitationViewProps {
    invitation: RsvpInvitation;
    statuses: Record<string, RSVPStatus>;
    isSubmitting: boolean;
    className?: string;
    onToggle: (personId: string, confirmed: boolean) => void;
    onSubmit: () => void;
    onAddGuest: (guest: { fullName: string; phone: string; isChild: boolean }) => Promise<void>;
    onViewGifts: () => void;
}

export function RsvpInvitationView({
    invitation, statuses, isSubmitting, className, onToggle, onSubmit, onAddGuest, onViewGifts,
}: RsvpInvitationViewProps) {
    return (
        <div className={cn("flex flex-col items-center py-12 px-6", className)}>
            <BotanicalAccent variant="corner" className="w-16 mb-6 opacity-30 self-start" />

            {invitation.coverImageUrl && (
                <CoverImageViewer imageUrl={invitation.coverImageUrl} />
            )}

            <h1 className="font-serif text-3xl mb-2 text-center">{invitation.familyName}</h1>
            <p className="text-muted-foreground text-center max-w-md mb-10 leading-relaxed">
                {invitation.familyName}, temos um convite especial para você 💌
            </p>

            <div className="w-full max-w-md space-y-4 mb-10">
                <h2 className="font-serif text-lg mb-2">Confirme a presença</h2>
                {invitation.people.map((p) => (
                    <RSVPPersonRow
                        key={p.id}
                        person={p}
                        isConfirmed={(statuses[p.id] ?? p.status) === "confirmed"}
                        onToggle={onToggle}
                    />
                ))}

                <div className="pt-4 border-t border-border/10">
                    <p className="text-sm text-muted-foreground mb-3">Se alguém faltou, adicione o nome:</p>
                    <AddGuestForm onAdd={onAddGuest} />
                </div>
            </div>

            <Button onClick={onSubmit} className="px-10" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Confirmar
            </Button>

            {invitation.people.some((p) => p.status === "confirmed") && (
                <Button variant="outline" className="border-foreground/20 mt-4" onClick={onViewGifts}>
                    <Gift className="h-4 w-4 mr-2" /> Ver Lista de Presentes
                </Button>
            )}

            <BotanicalAccent variant="branch" className="w-48 mt-16 opacity-20" />
        </div>
    );
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { confirmRsvp, getInvitationBySlug } from "@/lib/api";
import { mapRsvpInvitation } from "@/lib/mappers";
import type { RSVPStatus } from "@/types";

export function useConfirmRsvp(slug: string | undefined) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (statuses: Record<string, RSVPStatus>) => confirmRsvp(slug!, statuses),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["invitation", slug] });
        },
    });
}

export function useRsvpBySlug(slug: string | undefined) {
    return useQuery({
        queryKey: ["invitation", slug],
        queryFn: async () => {
            if (!slug) throw new Error("Slug is required");
            const data = await getInvitationBySlug(slug);
            return mapRsvpInvitation(data);
        },
        enabled: !!slug,
        retry: 1,
    });
}

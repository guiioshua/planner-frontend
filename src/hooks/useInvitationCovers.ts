import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    deleteInvitationCover,
    getInvitationCovers,
    uploadInvitationCover,
    type CoverType,
} from "@/lib/api";
import { mapInvitationCovers } from "@/lib/mappers";
import type { InvitationCovers } from "@/types";

const COVERS_KEY = ["invitationCovers"];
const PUBLIC_INVITATION_KEY = ["invitation"];

export function useInvitationCovers() {
    const queryClient = useQueryClient();

    const coversQuery = useQuery({
        queryKey: COVERS_KEY,
        queryFn: async () => mapInvitationCovers(await getInvitationCovers()),
    });

    const uploadMutation = useMutation({
        mutationFn: (args: { type: CoverType; file: File }) =>
            uploadInvitationCover(args.type, args.file).then(mapInvitationCovers),
        onSuccess: (covers) => {
            queryClient.setQueryData<InvitationCovers>(COVERS_KEY, covers);
            queryClient.invalidateQueries({ queryKey: PUBLIC_INVITATION_KEY });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (type: CoverType) => deleteInvitationCover(type),
        onSuccess: (_, type) => {
            queryClient.setQueryData<InvitationCovers>(COVERS_KEY, (prev) =>
                prev && { ...prev, [type === "standard" ? "standardUrl" : "godparentUrl"]: "" }
            );
            queryClient.invalidateQueries({ queryKey: PUBLIC_INVITATION_KEY });
        },
    });

    return {
        covers: coversQuery.data ?? { standardUrl: "", godparentUrl: "" },
        isLoading: coversQuery.isLoading,
        isSaving: uploadMutation.isPending || deleteMutation.isPending,
        uploadCover: (type: CoverType, file: File) => uploadMutation.mutateAsync({ type, file }),
        deleteCover: (type: CoverType) => deleteMutation.mutateAsync(type),
    };
}

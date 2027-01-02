import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import type { RsvpInvitation, RSVPStatus } from "@/types";
import { RsvpInvitationView } from "@/components/public/RsvpInvitationView";
import { resolveUploadUrl } from "@/lib/api";
import { PREVIEW_MESSAGE_SOURCE, type PreviewMessage } from "@/lib/constants";

const SAMPLE_PEOPLE: RsvpInvitation["people"] = [
    { id: "sample-1", name: "Maria Exemplo", phone: "", status: "pending", isChild: false },
    { id: "sample-2", name: "João Exemplo", phone: "", status: "pending", isChild: false },
    { id: "sample-3", name: "Pedro Exemplo", phone: "", status: "pending", isChild: true },
];

const PREVIEW_NOTICE = "Pré-visualização: nada é gravado.";

const UPLOADS_PREFIX = "/uploads/";
const SAFE_UPLOAD_NAME = /^[A-Za-z0-9._-]+$/;

function parseCoverPath(value: string | null): string {
    if (!value || !value.startsWith(UPLOADS_PREFIX)) return "";
    const name = value.slice(UPLOADS_PREFIX.length);
    if (!SAFE_UPLOAD_NAME.test(name) || name.includes("..")) return "";
    return resolveUploadUrl(value);
}

export default function InvitationPreview() {
    const [searchParams] = useSearchParams();
    const [type, setType] = useState<PreviewMessage["tipo"]>(
        searchParams.get("tipo") === "godparent" ? "godparent" : "standard",
    );
    const [coverImageUrl, setCoverImageUrl] = useState(() => parseCoverPath(searchParams.get("capa")));
    const [people, setPeople] = useState(SAMPLE_PEOPLE);
    const [statuses, setStatuses] = useState<Record<string, RSVPStatus>>({});

    useEffect(() => {
        function onMessage(event: MessageEvent) {
            if (event.origin !== window.location.origin) return;
            const data = event.data as Partial<PreviewMessage> | null;
            if (!data || data.source !== PREVIEW_MESSAGE_SOURCE) return;
            if (data.tipo !== "standard" && data.tipo !== "godparent") return;
            setType(data.tipo);
            setCoverImageUrl(parseCoverPath(typeof data.capa === "string" ? data.capa : null));
        }
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, []);

    const invitation: RsvpInvitation = {
        id: "sample",
        slug: "sample",
        familyName: "Família Exemplo",
        type,
        coverImageUrl,
        categories: [],
        people,
    };

    async function handleAddGuest(guest: { fullName: string; phone: string; isChild: boolean }) {
        setPeople((prev) => [
            ...prev,
            { id: `sample-${prev.length + 1}`, name: guest.fullName, phone: "", status: "pending", isChild: guest.isChild },
        ]);
    }

    return (
        <RsvpInvitationView
            className="min-h-screen"
            invitation={invitation}
            statuses={statuses}
            isSubmitting={false}
            onToggle={(id, confirmed) =>
                setStatuses((prev) => ({ ...prev, [id]: confirmed ? "confirmed" : "declined" }))
            }
            onSubmit={() => toast.info(PREVIEW_NOTICE)}
            onAddGuest={handleAddGuest}
            onViewGifts={() => toast.info(PREVIEW_NOTICE)}
        />
    );
}

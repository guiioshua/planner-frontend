import { useEffect, useRef, useState } from "react";
import { Loader2, Monitor, Smartphone } from "lucide-react";
import type { InvitationCovers, InvitationType } from "@/types";
import { resolveUploadUrl } from "@/lib/api";
import { PREVIEW_MESSAGE_SOURCE, type PreviewMessage } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

type Device = "mobile" | "desktop";

const DEVICES: Record<Device, { label: string; width: number; height: number; frameBorder: number; frameRadius: number }> = {
    mobile: { label: "Celular", width: 390, height: 844, frameBorder: 10, frameRadius: 36 },
    desktop: { label: "Computador", width: 1280, height: 800, frameBorder: 2, frameRadius: 8 },
};

const DEVICE_OPTIONS: { device: Device; Icon: typeof Smartphone }[] = [
    { device: "mobile", Icon: Smartphone },
    { device: "desktop", Icon: Monitor },
];

const DEFAULT_DEVICE: Device = "mobile";
const DIALOG_CHROME_HEIGHT = 260;
const PREVIEW_PATH = "/convites/previa";
const UPLOADS_PATH_PREFIX = "/uploads/";
const UPLOADS_URL_PREFIX = resolveUploadUrl(UPLOADS_PATH_PREFIX);
const IFRAME_TITLE = "Pré-visualização da página do convite";

interface InvitationPreviewDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    covers: InvitationCovers;
}

export function InvitationPreviewDialog({ open, onOpenChange, covers }: InvitationPreviewDialogProps) {
    const [type, setType] = useState<InvitationType>("standard");
    const [device, setDevice] = useState<Device>(DEFAULT_DEVICE);
    const [stage, setStage] = useState<HTMLDivElement | null>(null);
    const [stageWidth, setStageWidth] = useState(0);
    const [windowHeight, setWindowHeight] = useState(window.innerHeight);
    const [loaded, setLoaded] = useState(false);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    const hasGodparentCover = covers.godparentUrl !== "";
    const activeType = hasGodparentCover ? type : "standard";
    const tipo = activeType === "godparent" ? "godparent" : "standard";
    const coverUrl = tipo === "godparent" ? covers.godparentUrl || covers.standardUrl : covers.standardUrl;
    const coverPath = coverUrl.startsWith(UPLOADS_URL_PREFIX)
        ? UPLOADS_PATH_PREFIX + coverUrl.slice(UPLOADS_URL_PREFIX.length)
        : "";
    const src = `${PREVIEW_PATH}?tipo=${tipo}${coverPath ? `&capa=${encodeURIComponent(coverPath)}` : ""}`;

    useEffect(() => {
        if (!stage) return;
        const observer = new ResizeObserver(([entry]) => setStageWidth(entry.contentRect.width));
        observer.observe(stage);
        setStageWidth(stage.clientWidth);
        return () => observer.disconnect();
    }, [stage]);

    useEffect(() => {
        const onResize = () => setWindowHeight(window.innerHeight);
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    const initialSrcRef = useRef(src);
    if (!open) initialSrcRef.current = src;

    useEffect(() => {
        setLoaded(false);
    }, [open]);

    useEffect(() => {
        if (!loaded) return;
        const message: PreviewMessage = { source: PREVIEW_MESSAGE_SOURCE, tipo, capa: coverPath };
        iframeRef.current?.contentWindow?.postMessage(message, window.location.origin);
    }, [loaded, tipo, coverPath]);

    function handleOpenChange(next: boolean) {
        if (!next) {
            setType("standard");
            setDevice(DEFAULT_DEVICE);
        }
        onOpenChange(next);
    }

    const spec = DEVICES[device];
    const outerWidth = spec.width + spec.frameBorder * 2;
    const outerHeight = spec.height + spec.frameBorder * 2;
    const availableHeight = Math.max(windowHeight - DIALOG_CHROME_HEIGHT, 1);
    const widthScale = stageWidth > 0 ? stageWidth / outerWidth : 1;
    const heightScale = availableHeight / outerHeight;
    const scale = Math.min(1, widthScale, heightScale);

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="w-[95vw] max-w-[1400px] max-h-[95vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="font-serif">Pré-visualização do convite</DialogTitle>
                    <DialogDescription>
                        O convidado verá a página assim:
                    </DialogDescription>
                </DialogHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                        {hasGodparentCover && (
                            <>
                                <Button
                                    size="sm"
                                    variant={activeType === "standard" ? "default" : "outline"}
                                    className={activeType !== "standard" ? "border-foreground/20" : ""}
                                    onClick={() => setType("standard")}
                                >
                                    Convidado
                                </Button>
                                <Button
                                    size="sm"
                                    variant={activeType === "godparent" ? "default" : "outline"}
                                    className={activeType !== "godparent" ? "border-foreground/20" : ""}
                                    onClick={() => setType("godparent")}
                                >
                                    Padrinho
                                </Button>
                            </>
                        )}
                    </div>
                    <div className="flex gap-2">
                        {DEVICE_OPTIONS.map(({ device: option, Icon }) => (
                            <Button
                                key={option}
                                size="icon"
                                variant={device === option ? "default" : "outline"}
                                className={device !== option ? "border-foreground/20" : ""}
                                aria-label={DEVICES[option].label}
                                aria-pressed={device === option}
                                title={DEVICES[option].label}
                                onClick={() => setDevice(option)}
                            >
                                <Icon className="h-4 w-4" />
                            </Button>
                        ))}
                    </div>
                </div>
                <div ref={setStage} className="w-full flex justify-center">
                    <div
                        className="relative"
                        style={{ width: outerWidth * scale, height: outerHeight * scale }}
                    >
                        <div
                            className="absolute left-0 top-0 overflow-hidden bg-background border-foreground/80"
                            style={{
                                width: outerWidth,
                                height: outerHeight,
                                borderWidth: spec.frameBorder,
                                borderRadius: spec.frameRadius,
                                borderStyle: "solid",
                                boxSizing: "border-box",
                                transform: `scale(${scale})`,
                                transformOrigin: "top left",
                            }}
                        >
                            {!loaded && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                                </div>
                            )}
                            {open && (
                                <iframe
                                    title={IFRAME_TITLE}
                                    ref={iframeRef}
                                    src={initialSrcRef.current}
                                    width={spec.width}
                                    height={spec.height}
                                    className="block border-0"
                                    onLoad={() => setLoaded(true)}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

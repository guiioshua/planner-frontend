import { useState, type ClipboardEvent } from "react";
import { toast } from "sonner";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useInvitationCovers } from "@/hooks/useInvitationCovers";
import { errorMessage, type CoverType } from "@/lib/api";
import { imageFromClipboard } from "@/lib/utils";
import { ImageUploadArea } from "@/components/invitations/ImageUploadArea";
import { InvitationPreviewDialog } from "@/components/invitations/InvitationPreviewDialog";

interface InvitationCoversDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function InvitationCoversDialog({ open, onOpenChange }: InvitationCoversDialogProps) {
    const { covers, isSaving, uploadCover, deleteCover } = useInvitationCovers();
    const [godparentRequested, setGodparentRequested] = useState(false);
    const [confirmingRemoval, setConfirmingRemoval] = useState(false);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [busyType, setBusyType] = useState<CoverType | null>(null);

    const hasGodparentCover = covers.godparentUrl !== "";
    const godparentEnabled = godparentRequested || hasGodparentCover;

    async function handleUpload(type: CoverType, file: File) {
        setBusyType(type);
        try {
            await uploadCover(type, file);
            toast.success("Imagem salva");
        } catch (error) {
            console.error(error);
            toast.error(errorMessage(error, "Não foi possível enviar a imagem."));
        } finally {
            setBusyType(null);
        }
    }

    async function handleRemove(type: CoverType) {
        setBusyType(type);
        try {
            await deleteCover(type);
            toast.success("Imagem removida");
        } catch (error) {
            console.error(error);
            toast.error(errorMessage(error, "Não foi possível remover a imagem."));
        } finally {
            setBusyType(null);
        }
    }

    function handleGodparentToggle(checked: boolean) {
        if (checked) {
            setGodparentRequested(true);
        } else if (hasGodparentCover) {
            setConfirmingRemoval(true);
        } else {
            setGodparentRequested(false);
        }
    }

    async function confirmGodparentRemoval() {
        setConfirmingRemoval(false);
        await handleRemove("godparent");
        setGodparentRequested(false);
    }

    function handlePaste(e: ClipboardEvent) {
        const file = imageFromClipboard(e);
        if (file) {
            e.preventDefault();
            handleUpload("standard", file);
        }
    }

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" onPaste={handlePaste}>
                    <DialogHeader>
                        <DialogTitle className="font-serif">Imagem do convite</DialogTitle>
                        <DialogDescription>
                            A imagem aparece no topo da página de confirmação de todos os convites. Sem imagem, a página é exibida sem capa.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <ImageUploadArea
                            label="Imagem geral"
                            previewUrl={covers.standardUrl}
                            isBusy={busyType === "standard"}
                            onFileChange={(file) => handleUpload("standard", file)}
                            onClear={() => handleRemove("standard")}
                        />

                        <div className="flex items-center justify-between gap-4">
                            <Label htmlFor="godparent-covers">Os convites de padrinhos são diferentes?</Label>
                            <Switch
                                id="godparent-covers"
                                checked={godparentEnabled}
                                disabled={isSaving}
                                onCheckedChange={handleGodparentToggle}
                            />
                        </div>

                        {godparentEnabled && (
                            <ImageUploadArea
                                label="Imagem dos padrinhos"
                                previewUrl={covers.godparentUrl}
                                isBusy={busyType === "godparent"}
                                onFileChange={(file) => handleUpload("godparent", file)}
                                onClear={() => setConfirmingRemoval(true)}
                            />
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setPreviewOpen(true)}>
                            <Eye className="h-4 w-4 mr-2" /> Pré-visualizar
                        </Button>
                        <Button onClick={() => onOpenChange(false)}>Fechar</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={confirmingRemoval} onOpenChange={setConfirmingRemoval}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="font-serif">Remover imagem dos padrinhos?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Os convites de padrinhos passarão a usar a imagem geral.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmGodparentRemoval}>Remover</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <InvitationPreviewDialog open={previewOpen} onOpenChange={setPreviewOpen} covers={covers} />
        </>
    );
}

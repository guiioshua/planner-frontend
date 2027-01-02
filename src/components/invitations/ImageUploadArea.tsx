import { useRef, type ClipboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { imageFromClipboard } from "@/lib/utils";
import { Loader2, X, Image as ImageIcon } from "lucide-react";

const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp";

interface ImageUploadAreaProps {
    label: string;
    previewUrl: string;
    isBusy?: boolean;
    onFileChange: (file: File) => void;
    onClear: () => void;
}

export function ImageUploadArea({ label, previewUrl, isBusy = false, onFileChange, onClear }: ImageUploadAreaProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        if (e.target.files && e.target.files[0]) {
            onFileChange(e.target.files[0]);
            e.target.value = "";
        }
    }

    function handlePaste(e: ClipboardEvent) {
        const file = imageFromClipboard(e);
        if (file) {
            onFileChange(file);
            e.preventDefault();
            e.stopPropagation();
        }
    }

    return (
        <div>
            <Label>{label}</Label>
            <div
                tabIndex={0}
                className="mt-1 border-2 border-dashed border-border/50 rounded-md p-4 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
                onClick={() => fileInputRef.current?.click()}
                onPaste={handlePaste}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept={ACCEPTED_IMAGE_TYPES}
                    onChange={handleFileChange}
                    onClick={(e) => e.stopPropagation()}
                />

                {previewUrl ? (
                    <div className="relative w-full aspect-video rounded overflow-hidden mb-2">
                        <img src={previewUrl} alt={label} className="w-full h-full object-cover" />
                        {isBusy && (
                            <div className="absolute inset-0 flex items-center justify-center bg-background/60">
                                <Loader2 className="h-6 w-6 animate-spin" />
                            </div>
                        )}
                        <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 right-2 h-6 w-6"
                            disabled={isBusy}
                            onClick={(e) => {
                                e.stopPropagation();
                                onClear();
                            }}
                        >
                            <X className="h-3 w-3" />
                        </Button>
                    </div>
                ) : (
                    <div className="flex flex-col items-center py-4 text-muted-foreground">
                        {isBusy ? (
                            <Loader2 className="h-8 w-8 mb-2 animate-spin" />
                        ) : (
                            <ImageIcon className="h-8 w-8 mb-2 opacity-50" />
                        )}
                        <p className="text-sm text-center">Clique para enviar ou selecione a área e use Ctrl+V</p>
                        <p className="text-[10px]">JPEG, PNG ou WebP, até 10 MB</p>
                    </div>
                )}
            </div>
        </div>
    );
}

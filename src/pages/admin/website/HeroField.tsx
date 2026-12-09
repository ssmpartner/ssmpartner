import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import MediaPickerModal from "@/components/MediaPickerModal";
import ImageCropModal from "@/components/ImageCropModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FolderOpen, Upload, Crop, ImageIcon } from "lucide-react";

/** One image slot: pick from Mediathek or upload, crop, then hand the new URL back (saved by the caller). */
const HeroField = ({ label, imageUrl, altText, onImage, onAlt, aspect = 21 / 9, folder = "heroes", slotKey }: {
  label: string; imageUrl: string; altText?: string; onImage: (url: string) => void; onAlt?: (alt: string) => void;
  aspect?: number; folder?: string; slotKey: string;
}) => {
  const [picker, setPicker] = useState(false);
  const [crop, setCrop] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (blob: Blob) => {
    setBusy(true);
    try {
      const path = `${folder}/${slotKey}-${Date.now()}.jpg`;
      const { error } = await supabase.storage.from("site-images").upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      onImage(supabase.storage.from("site-images").getPublicUrl(path).data.publicUrl);
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); setCrop(null); }
  };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => setCrop(r.result as string); r.readAsDataURL(f); e.target.value = "";
  };
  return (
    <div className="grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-[240px_1fr]">
      <div className="relative overflow-hidden rounded-lg bg-[hsl(var(--admin-hover))]" style={{ aspectRatio: String(aspect) }}>
        {imageUrl ? <img src={imageUrl} alt={altText || label} className="h-full w-full object-cover" />
          : <div className="flex h-full flex-col items-center justify-center text-xs text-muted-foreground"><ImageIcon className="mb-1 h-5 w-5" />Kein Bild</div>}
      </div>
      <div className="space-y-3">
        <p className="font-semibold">{label}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="h-10" onClick={() => setPicker(true)}><FolderOpen className="mr-1 h-4 w-4" />Aus Mediathek</Button>
          <Button type="button" variant="outline" className="h-10" asChild>
            <label className="cursor-pointer"><Upload className="mr-1 h-4 w-4" />{busy ? "Lädt hoch …" : "Hochladen"}<input type="file" accept="image/*" className="hidden" onChange={onFile} disabled={busy} /></label>
          </Button>
          {imageUrl && <Button type="button" variant="ghost" className="h-10" onClick={() => setCrop(imageUrl)}><Crop className="mr-1 h-4 w-4" />Zuschneiden</Button>}
        </div>
        {onAlt && (
          <div className="space-y-1.5">
            <Label htmlFor={`alt-${slotKey}`}>Alt-Text (Bildbeschreibung)</Label>
            <Input id={`alt-${slotKey}`} className="h-10" value={altText ?? ""} onChange={(e) => onAlt(e.target.value)} placeholder="Was ist auf dem Bild zu sehen?" />
          </div>
        )}
      </div>
      <MediaPickerModal open={picker} onClose={() => setPicker(false)} onSelect={(u) => setCrop(u)} accept="image" title="Bild aus Mediathek wählen" />
      <ImageCropModal open={!!crop} imageSrc={crop || ""} aspect={aspect} onClose={() => setCrop(null)} onCropDone={upload} />
    </div>
  );
};
export default HeroField;

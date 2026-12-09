import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SortableList, saveSortOrder } from "@/components/admin/ui/SortableList";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import MediaPickerModal from "@/components/MediaPickerModal";
import ImageCropModal from "@/components/ImageCropModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Crop, FolderOpen, Pencil, Plus, Smartphone, Trash2, Check } from "lucide-react";

type Slide = { id: string; image_url: string; mobile_image_url: string | null; alt_text: string | null; headline: string | null; subline: string | null; active: boolean; sort_order: number };

/** Start page slider: drag & drop order, on/off switch, texts, desktop + mobile crop. Changes save immediately. */
const SliderList = () => {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin-slider"],
    queryFn: async () => {
      const { data, error } = await supabase.from("slider_images").select("*").order("sort_order");
      if (error) throw error;
      return data as Slide[];
    },
  });
  const [items, setItems] = useState<Slide[]>([]);
  useEffect(() => setItems(data), [data]);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ headline: "", subline: "", alt_text: "" });
  const [trash, setTrash] = useState<Slide | null>(null);
  const [picker, setPicker] = useState(false);
  const [crop, setCrop] = useState<{ src: string; id?: string; mobile?: boolean } | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-slider"] }); qc.invalidateQueries({ queryKey: ["slider-images"] }); };

  const patch = useMutation({
    mutationFn: async ({ id, p }: { id: string; p: Partial<Slide> }) => {
      const { error } = await supabase.from("slider_images").update(p as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh, onError: (e: any) => toast.error(e.message),
  });

  const reorder = async (next: Slide[]) => {
    setItems(next);
    try { await saveSortOrder("slider_images", next.map((s) => s.id)); refresh(); toast.success("Reihenfolge gespeichert"); }
    catch (e: any) { toast.error(e.message); refresh(); }
  };

  const onCropped = async (blob: Blob) => {
    if (!crop) return;
    try {
      const path = `slider/${Date.now()}${crop.mobile ? "-mobile" : ""}.jpg`;
      const { error } = await supabase.storage.from("site-images").upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      const url = supabase.storage.from("site-images").getPublicUrl(path).data.publicUrl;
      if (crop.id) {
        const { error: e2 } = await supabase.from("slider_images").update(crop.mobile ? { mobile_image_url: url } as any : { image_url: url }).eq("id", crop.id);
        if (e2) throw e2;
      } else {
        const { error: e3 } = await supabase.from("slider_images").insert({ image_url: url, sort_order: items.length });
        if (e3) throw e3;
      }
      refresh(); toast.success("Bild gespeichert");
    } catch (e: any) { toast.error(e.message); } finally { setCrop(null); }
  };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => setCrop({ src: r.result as string }); r.readAsDataURL(f); e.target.value = "";
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold">Slider-Bilder (Startseite)</h3>
          <p className="text-xs text-muted-foreground">Ziehen zum Sortieren. Änderungen hier werden sofort gespeichert.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="h-10" onClick={() => setPicker(true)}><FolderOpen className="mr-1 h-4 w-4" />Aus Mediathek</Button>
          <Button variant="outline" className="h-10" asChild><label className="cursor-pointer"><Plus className="mr-1 h-4 w-4" />Hochladen<input type="file" accept="image/*" className="hidden" onChange={onFile} /></label></Button>
        </div>
      </div>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">Noch keine Slider-Bilder.</p> : (
        <SortableList items={items} onReorder={reorder} className="space-y-2" renderItem={(s, handle, idx) => (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-2.5">
            {handle}
            <span className="w-6 text-xs text-muted-foreground">#{idx + 1}</span>
            <img src={s.image_url} alt={s.alt_text || ""} className={`h-14 w-24 shrink-0 rounded-md object-cover ${s.active ? "" : "opacity-40"}`} />
            <div className="min-w-0 flex-1">
              {editId === s.id ? (
                <div className="grid gap-1.5">
                  <Input className="h-9" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Überschrift" aria-label="Überschrift" />
                  <Input className="h-9" value={form.subline} onChange={(e) => setForm({ ...form, subline: e.target.value })} placeholder="Untertitel" aria-label="Untertitel" />
                  <Input className="h-9" value={form.alt_text} onChange={(e) => setForm({ ...form, alt_text: e.target.value })} placeholder="Alt-Text" aria-label="Alt-Text" />
                </div>
              ) : (
                <>
                  <p className="truncate text-sm font-semibold">{s.headline || <span className="font-normal italic text-muted-foreground">Ohne Titel</span>}</p>
                  {s.subline && <p className="truncate text-xs text-muted-foreground">{s.subline}</p>}
                </>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {editId === s.id ? (
                <Button size="sm" className="h-9" onClick={() => { patch.mutate({ id: s.id, p: form }); setEditId(null); }}><Check className="mr-1 h-4 w-4" />Übernehmen</Button>
              ) : (
                <Button size="icon" variant="ghost" className="h-9 w-9" title="Texte bearbeiten" onClick={() => { setEditId(s.id); setForm({ headline: s.headline || "", subline: s.subline || "", alt_text: s.alt_text || "" }); }}><Pencil className="h-4 w-4" /></Button>
              )}
              <Button size="icon" variant="ghost" className="h-9 w-9" title="Desktop-Zuschnitt (16:9)" onClick={() => setCrop({ src: s.image_url, id: s.id })}><Crop className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" className="h-9 w-9" title="Mobile-Zuschnitt (9:16)" onClick={() => setCrop({ src: s.mobile_image_url || s.image_url, id: s.id, mobile: true })}><Smartphone className="h-4 w-4" /></Button>
              <label className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground">
                <Switch checked={s.active} onCheckedChange={(v) => patch.mutate({ id: s.id, p: { active: v } })} aria-label="Aktiv" />{s.active ? "Aktiv" : "Inaktiv"}
              </label>
              <Button size="icon" variant="ghost" className="h-9 w-9" title="In den Papierkorb" onClick={() => setTrash(s)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        )} />
      )}
      <MediaPickerModal open={picker} onClose={() => setPicker(false)} onSelect={(u) => setCrop({ src: u })} accept="image" title="Bild aus Mediathek wählen" />
      <ImageCropModal open={!!crop} imageSrc={crop?.src || ""} aspect={crop?.mobile ? 9 / 16 : 16 / 9} onClose={() => setCrop(null)} onCropDone={onCropped} />
      {trash && <MoveToTrashDialog open onOpenChange={(o) => !o && setTrash(null)} table="slider_images" recordId={trash.id} label={trash.headline || "Slider-Bild"} />}
    </div>
  );
};
export default SliderList;

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SortableList, saveSortOrder } from "@/components/admin/ui/SortableList";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";

type NavItem = { id: string; label_de: string; label_fr: string | null; label_it: string | null; label_en: string | null; url: string; active: boolean; sort_order: number };
const LANGS = [["de", "Deutsch"], ["fr", "Französisch"], ["it", "Italienisch"], ["en", "Englisch"]] as const;
const empty = { label_de: "", label_fr: "", label_it: "", label_en: "", url: "" };

/** Website menu: drag & drop order, on/off, labels per language. The menu has one level. */
const MenuEditor = () => {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin-nav"],
    queryFn: async () => {
      const { data, error } = await supabase.from("nav_items").select("*").order("sort_order");
      if (error) throw error;
      return data as NavItem[];
    },
  });
  const [items, setItems] = useState<NavItem[]>([]);
  useEffect(() => setItems(data), [data]);
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [trash, setTrash] = useState<NavItem | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-nav"] }); qc.invalidateQueries({ queryKey: ["nav-items"] }); qc.invalidateQueries({ queryKey: ["nav_items"] }); };

  const save = useMutation({
    mutationFn: async ({ id, p }: { id?: string; p: Partial<NavItem> }) => {
      const { error } = id ? await supabase.from("nav_items").update(p).eq("id", id)
        : await supabase.from("nav_items").insert({ ...(p as any), sort_order: items.length });
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Gespeichert"); setOpen(null); },
    onError: (e: any) => toast.error(e.message),
  });
  const reorder = async (next: NavItem[]) => {
    setItems(next);
    try { await saveSortOrder("nav_items", next.map((n) => n.id)); refresh(); toast.success("Reihenfolge gespeichert"); }
    catch (e: any) { toast.error(e.message); refresh(); }
  };
  const openItem = (n: NavItem | "new") => {
    if (open === (n === "new" ? "new" : n.id)) return setOpen(null);
    setOpen(n === "new" ? "new" : n.id);
    setForm(n === "new" ? empty : { label_de: n.label_de, label_fr: n.label_fr || "", label_it: n.label_it || "", label_en: n.label_en || "", url: n.url });
  };
  const fields = (id?: string) => (
    <div className="space-y-3 border-t border-border p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {LANGS.map(([l, name]) => (
          <div key={l} className="space-y-1.5">
            <Label htmlFor={`nav-${id ?? "new"}-${l}`}>Bezeichnung {name}</Label>
            <Input id={`nav-${id ?? "new"}-${l}`} className="h-10" value={(form as any)[`label_${l}`]} onChange={(e) => setForm({ ...form, [`label_${l}`]: e.target.value })} />
          </div>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`nav-${id ?? "new"}-url`}>Ziel (Pfad oder Link)</Label>
        <Input id={`nav-${id ?? "new"}-url`} className="h-10" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="/karriere" />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" className="h-10" onClick={() => setOpen(null)}>Abbrechen</Button>
        <Button className="h-10" disabled={!form.label_de.trim() || !form.url.trim() || save.isPending} onClick={() => save.mutate({ id, p: form })}>Speichern</Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Menü & Navigation</h2>
          <p className="text-sm text-muted-foreground">Menüpunkte der Website. Ziehen zum Sortieren, Klick zum Bearbeiten. Änderungen werden sofort gespeichert.</p>
        </div>
        <Button className="h-10" onClick={() => openItem("new")}><Plus className="mr-1 h-4 w-4" />Neuer Menüpunkt</Button>
      </div>
      {open === "new" && <div className="rounded-xl border border-border bg-card"><p className="px-4 pt-3 font-semibold">Neuer Menüpunkt</p>{fields()}</div>}
      <SortableList items={items} onReorder={reorder} className="space-y-2" renderItem={(n, handle) => (
        <div className="rounded-xl border border-border bg-card">
          <div className="flex items-center gap-2 p-2">
            {handle}
            <button className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[hsl(var(--admin-hover))]" onClick={() => openItem(n)}>
              {open === n.id ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
              <span className={`truncate font-semibold ${n.active ? "" : "text-muted-foreground"}`}>{n.label_de}</span>
              <span className="truncate text-xs text-muted-foreground">{n.url}</span>
            </button>
            <label className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground">
              <Switch checked={n.active} onCheckedChange={(v) => save.mutate({ id: n.id, p: { active: v } })} aria-label={`${n.label_de} aktiv`} />{n.active ? "Sichtbar" : "Ausgeblendet"}
            </label>
            <Button size="icon" variant="ghost" className="h-9 w-9" title="In den Papierkorb" onClick={() => setTrash(n)}><Trash2 className="h-4 w-4" /></Button>
          </div>
          {open === n.id && fields(n.id)}
        </div>
      )} />
      {trash && <MoveToTrashDialog open onOpenChange={(o) => !o && setTrash(null)} table="nav_items" recordId={trash.id} label={trash.label_de} />}
    </div>
  );
};
export default MenuEditor;

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import TabHub from "@/components/admin/ui/TabHub";
import ListDetailLayout from "@/components/admin/ui/ListDetailLayout";
import EmptyState from "@/components/admin/ui/EmptyState";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bot, Plus, Trash2 } from "lucide-react";
import AdminChatLogs from "../AdminChatLogs";
import AdminOnlineCheck from "../AdminOnlineCheck";

type Entry = { id: string; category: string; question: string; answer: string; active: boolean; sort_order: number };
const CATEGORIES = [
  { value: "general", label: "Allgemein" }, { value: "karriere", label: "Karriere" }, { value: "agenturen", label: "Agenturen" },
  { value: "services", label: "Dienstleistungen" }, { value: "unternehmen", label: "Unternehmen" }, { value: "bewerbung", label: "Bewerbung" },
];
const catLabel = (c: string) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

function Wissen() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("all");
  const [sel, setSel] = useState<string | null>(null);
  const [form, setForm] = useState({ category: "general", question: "", answer: "", active: true });
  const [trash, setTrash] = useState(false);
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["chatbot-knowledge"],
    queryFn: async () => {
      const { data, error } = await supabase.from("chatbot_knowledge").select("*").order("sort_order").order("created_at");
      if (error) throw error;
      return data as Entry[];
    },
  });
  const current = entries.find((e) => e.id === sel);
  useEffect(() => {
    if (sel === "new") setForm({ category: "general", question: "", answer: "", active: true });
    else if (current) setForm({ category: current.category, question: current.question, answer: current.answer, active: current.active });
  }, [sel, current]);
  const shown = useMemo(() => entries.filter((e) => (cat === "all" || e.category === cat) &&
    (!search || `${e.question} ${e.answer}`.toLowerCase().includes(search.toLowerCase()))), [entries, cat, search]);
  const dirty = sel === "new" ? !!(form.question || form.answer) : !!current &&
    (form.category !== current.category || form.question !== current.question || form.answer !== current.answer || form.active !== current.active);

  const save = useMutation({
    mutationFn: async () => {
      if (sel === "new") {
        const { data, error } = await supabase.from("chatbot_knowledge").insert({ ...form, sort_order: entries.length }).select("id").single();
        if (error) throw error;
        return data.id as string;
      }
      const { error } = await supabase.from("chatbot_knowledge").update(form).eq("id", sel!);
      if (error) throw error;
      return sel!;
    },
    onSuccess: (id) => { qc.invalidateQueries({ queryKey: ["chatbot-knowledge"] }); setSel(id); toast.success("Gespeichert"); },
    onError: (e: any) => toast.error("Speichern fehlgeschlagen: " + e.message),
  });

  return (
    <>
      <div className="mb-4 flex justify-end"><Button className="h-10" onClick={() => setSel("new")}><Plus className="mr-1 h-4 w-4" />Neuer Eintrag</Button></div>
      <ListDetailLayout search={search} onSearch={setSearch} searchPlaceholder="Frage oder Antwort suchen …"
        filters={
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className="h-10" aria-label="Kategorie filtern"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">Alle Kategorien</SelectItem>{CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
          </Select>
        }
        list={isLoading ? <p className="p-4 text-sm text-muted-foreground">Lädt …</p> : shown.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Keine Einträge.</p> : (
          <ul className="divide-y divide-border">
            {shown.map((e) => (
              <li key={e.id}>
                <button onClick={() => setSel(e.id)} className={`w-full px-4 py-3 text-left hover:bg-[hsl(var(--admin-hover))] ${sel === e.id ? "bg-[hsl(var(--admin-hover))]" : ""}`}>
                  <span className="flex items-center gap-2">
                    <span className="rounded-full bg-[#EEEFE7] px-2 py-0.5 text-[11px] font-semibold text-[#6A7C76]">{catLabel(e.category)}</span>
                    {!e.active && <span className="text-[11px] text-muted-foreground">Inaktiv</span>}
                  </span>
                  <span className="mt-1 block truncate text-sm font-semibold">{e.question}</span>
                  <span className="block truncate text-xs text-muted-foreground">{e.answer}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        detail={sel ? (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">{sel === "new" ? "Neuer Wissenseintrag" : "Eintrag bearbeiten"}</h2>
            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1.5">
                <Label>Kategorie</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger className="h-10" aria-label="Kategorie"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm"><Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />Aktiv</label>
            </div>
            <div className="space-y-1.5"><Label htmlFor="kn-q">Frage / Thema</Label><Input id="kn-q" className="h-10" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="kn-a">Antwort / Information</Label><Textarea id="kn-a" rows={10} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} /></div>
            <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4">
              {sel !== "new" ? <Button variant="outline" className="h-10" onClick={() => setTrash(true)}><Trash2 className="mr-1 h-4 w-4" />In den Papierkorb</Button> : <span />}
              <Button className="h-10" disabled={!dirty || !form.question.trim() || !form.answer.trim() || save.isPending} onClick={() => save.mutate()}>Speichern</Button>
            </div>
            {current && <MoveToTrashDialog open={trash} onOpenChange={setTrash} table="chatbot_knowledge" recordId={current.id} label={current.question} onDone={() => setSel(null)} />}
          </div>
        ) : undefined}
        emptyDetail={<EmptyState icon={Bot} title="Eintrag wählen" description="Links einen Eintrag anklicken oder einen neuen anlegen. Der KI-Chat nutzt dieses Wissen für seine Antworten." />}
      />
    </>
  );
}

const AdminKiChatPage = () => (
  <TabHub title="KI-Chat & Beratung" subtitle="Wissen, Gespräche und Online-Check" tabs={[
    { value: "wissen", label: "Wissen", render: () => <Wissen /> },
    { value: "gespraeche", label: "Gespräche", render: () => <AdminChatLogs embedded /> },
    { value: "onlinecheck", label: "Online-Check", render: () => <AdminOnlineCheck embedded /> },
  ]} />
);
export default AdminKiChatPage;

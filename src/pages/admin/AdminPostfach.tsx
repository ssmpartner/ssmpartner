import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import PageHeader from "@/components/admin/ui/PageHeader";
import ListDetailLayout from "@/components/admin/ui/ListDetailLayout";
import EmptyState from "@/components/admin/ui/EmptyState";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Inbox, Mail, Phone, Reply, Trash2, Building2, CheckCheck, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { INQUIRY_STATUS, inquiryKind, replyMailto } from "@/lib/inquiryKinds";

type Inquiry = {
  id: string; name: string; email: string; phone: string | null; subject: string | null; message: string;
  source: string; status: string; notes: string | null; assigned_to: string | null; created_at: string;
  agency_name: string | null; recipient_name: string | null;
};
const TABS = [{ value: "new", label: "Neu" }, { value: "in_progress", label: "In Bearbeitung" }, { value: "done", label: "Erledigt" }, { value: "all", label: "Alle" }];
const NONE = "__none";
const fmt = (iso: string) => new Date(iso).toLocaleString("de-CH", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

const AdminPostfach = () => {
  const qc = useQueryClient();
  const { user, profile } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get("status") ?? "new";
  const kind = params.get("art") ?? "all";
  const selectedId = params.get("id");
  const [search, setSearch] = useState("");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [bulkTrash, setBulkTrash] = useState(false);
  const toggleChecked = (id: string) => setChecked((c) => { const n = new Set(c); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const setParam = (k: string, v: string | null) => setParams((p) => { const n = new URLSearchParams(p); v ? n.set(k, v) : n.delete(k); return n; }, { replace: true });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["postfach"],
    queryFn: async () => {
      const { data, error } = await supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return data as Inquiry[];
    },
  });

  const { data: users = [] } = useQuery({
    queryKey: ["postfach_assignees"],
    queryFn: async () => {
      const { data: roles } = await supabase.from("user_roles").select("user_id");
      const ids = Array.from(new Set((roles ?? []).map((r) => r.user_id)));
      if (!ids.length) return [];
      const { data } = await supabase.from("profiles").select("id, display_name").in("id", ids).order("display_name");
      return (data ?? []).filter((p) => p.display_name);
    },
  });
  const assignees = useMemo(() => {
    const list = [...users];
    if (user && !list.some((u) => u.id === user.id)) list.unshift({ id: user.id, display_name: profile?.display_name || user.email || "Ich" });
    return list;
  }, [users, user, profile]);

  const kinds = useMemo(() => Array.from(new Set(items.map((i) => inquiryKind(i.source)))).sort(), [items]);
  const counts = useMemo(() => ({
    new: items.filter((i) => i.status === "new").length,
    in_progress: items.filter((i) => i.status === "in_progress").length,
    done: items.filter((i) => i.status === "done").length,
    all: items.length,
  }), [items]);
  const shown = items.filter((i) =>
    (tab === "all" || i.status === tab) &&
    (kind === "all" || inquiryKind(i.source) === kind) &&
    (!search || `${i.name} ${i.email} ${i.subject ?? ""} ${i.message}`.toLowerCase().includes(search.toLowerCase())));
  const allShownChecked = shown.length > 0 && shown.every((i) => checked.has(i.id));
  const selected = items.find((i) => i.id === selectedId) ?? null;

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Inquiry> }) => {
      const { error } = await supabase.from("inquiries").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["postfach"] });
      qc.invalidateQueries({ queryKey: ["admin_badge_new_inquiries"] });
      qc.invalidateQueries({ queryKey: ["admin_start"] });
    },
    onError: (e: any) => toast.error("Speichern fehlgeschlagen: " + e.message),
  });
  const bulk = useMutation({
    mutationFn: async (patch: Partial<Inquiry>) => {
      const { error } = await supabase.from("inquiries").update(patch).in("id", Array.from(checked));
      if (error) throw error;
    },
    onSuccess: (_d, patch) => {
      toast.success(`${checked.size} Anfrage${checked.size === 1 ? "" : "n"} aktualisiert`);
      if (patch.status) setChecked(new Set());
      qc.invalidateQueries({ queryKey: ["postfach"] });
      qc.invalidateQueries({ queryKey: ["admin_badge_new_inquiries"] });
      qc.invalidateQueries({ queryKey: ["admin_start"] });
    },
    onError: (e: any) => toast.error("Speichern fehlgeschlagen: " + e.message),
  });

  return (
    <div>
      <PageHeader title="Postfach" subtitle="Alle Anfragen von der Website an einem Ort" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(v) => setParam("status", v)}>
          <TabsList className="h-auto bg-[hsl(var(--admin-hover))] p-1">
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className="min-h-[36px] gap-2 px-4">
                {t.label}<span className="rounded-full bg-[#DADBCF] px-1.5 text-[11px] font-semibold">{counts[t.value as keyof typeof counts]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Select value={kind} onValueChange={(v) => setParam("art", v === "all" ? null : v)}>
          <SelectTrigger className="h-10 w-[220px] bg-card" aria-label="Art filtern"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle Arten</SelectItem>
            {kinds.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {checked.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5">
          <span className="mr-2 text-sm font-semibold">{checked.size} ausgewählt</span>
          <Button variant="outline" className="h-10" disabled={bulk.isPending} onClick={() => bulk.mutate({ status: "done" })}>
            <CheckCheck className="mr-1 h-4 w-4" />Als erledigt markieren
          </Button>
          <Select value="" onValueChange={(v) => bulk.mutate({ assigned_to: v === NONE ? null : v })}>
            <SelectTrigger className="h-10 w-[200px]" aria-label="Zuständig setzen"><SelectValue placeholder="Zuständig setzen" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Niemand</SelectItem>
              {assignees.map((u) => <SelectItem key={u.id} value={u.id}>{u.display_name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" className="h-10" onClick={() => setBulkTrash(true)}><Trash2 className="mr-1 h-4 w-4" />In den Papierkorb</Button>
          <Button variant="ghost" className="ml-auto h-10" onClick={() => setChecked(new Set())}><X className="mr-1 h-4 w-4" />Auswahl aufheben</Button>
        </div>
      )}
      <MoveToTrashDialog open={bulkTrash} onOpenChange={setBulkTrash} table="inquiries" recordIds={Array.from(checked)}
        label={`${checked.size} Anfrage${checked.size === 1 ? "" : "n"}`}
        onDone={() => { if (selectedId && checked.has(selectedId)) setParam("id", null); setChecked(new Set()); }} />

      <ListDetailLayout
        search={search} onSearch={setSearch} searchPlaceholder="Name, E-Mail oder Text suchen …"
        filters={shown.length > 0 ? (
          <label className="flex items-center gap-2 px-1 text-sm text-muted-foreground">
            <Checkbox checked={allShownChecked} aria-label="Alle auswählen"
              onCheckedChange={(v) => setChecked((c) => { const n = new Set(c); shown.forEach((i) => v ? n.add(i.id) : n.delete(i.id)); return n; })} />
            Alle auswählen
          </label>
        ) : undefined}
        list={isLoading ? <p className="p-4 text-sm text-muted-foreground">Lädt …</p> : shown.length === 0 ? (
          <div className="p-4"><EmptyState icon={Inbox} title="Keine Anfragen" description="In dieser Ansicht ist gerade nichts." /></div>
        ) : (
          <ul className="divide-y divide-border">
            {shown.map((i) => {
              const unread = i.status === "new";
              return (
                <li key={i.id} className="flex items-start">
                  <span className="pl-4 pt-3.5"><Checkbox checked={checked.has(i.id)} onCheckedChange={() => toggleChecked(i.id)} aria-label={`${i.name} auswählen`} /></span>
                  <button onClick={() => setParam("id", i.id)}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-[hsl(var(--admin-hover))] ${selectedId === i.id ? "bg-[hsl(var(--admin-hover))]" : ""}`}>
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${unread ? "bg-[#B3B69C]" : "bg-transparent"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${unread ? "font-bold" : ""}`}>{i.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{new Date(i.created_at).toLocaleDateString("de-CH")}</span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className="shrink-0 rounded-full bg-[#EEEFE7] px-2 py-0.5 text-[11px] font-semibold text-[#6A7C76]">{inquiryKind(i.source)}</span>
                        <span className={`truncate text-xs ${unread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{i.subject || i.message.split("\n")[0]}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        detail={selected ? <InquiryDetail key={selected.id} inq={selected} assignees={assignees}
          onPatch={(patch) => update.mutate({ id: selected.id, patch })} onTrashed={() => setParam("id", null)} /> : undefined}
        emptyDetail={<EmptyState icon={Mail} title="Wähle eine Anfrage" description="Links eine Anfrage anklicken, um sie hier zu lesen und zu bearbeiten." />}
      />
    </div>
  );
};

function InquiryDetail({ inq, assignees, onPatch, onTrashed }: {
  inq: Inquiry; assignees: { id: string; display_name: string }[];
  onPatch: (p: Partial<Inquiry>) => void; onTrashed: () => void;
}) {
  const [note, setNote] = useState(inq.notes ?? "");
  const [trashOpen, setTrashOpen] = useState(false);
  useEffect(() => setNote(inq.notes ?? ""), [inq.notes]);
  const statusValue = INQUIRY_STATUS.some((s) => s.value === inq.status) ? inq.status : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{inq.name}</h2>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <a href={`mailto:${inq.email}`} className="inline-flex items-center gap-1.5 underline-offset-2 hover:underline"><Mail className="h-4 w-4" />{inq.email}</a>
            {inq.phone && <a href={`tel:${inq.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 underline-offset-2 hover:underline"><Phone className="h-4 w-4" />{inq.phone}</a>}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {fmt(inq.created_at)} · {inquiryKind(inq.source)}
            {(inq.agency_name || inq.recipient_name) && <> · <Building2 className="inline h-3 w-3" /> {[inq.agency_name, inq.recipient_name].filter(Boolean).join(" – ")}</>}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild className="h-10"><a href={replyMailto(inq.email, inq.name, inq.subject)}><Reply className="mr-1 h-4 w-4" />Antworten</a></Button>
          <Button variant="outline" className="h-10" onClick={() => setTrashOpen(true)}><Trash2 className="mr-1 h-4 w-4" />In den Papierkorb</Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={statusValue} onValueChange={(v) => onPatch({ status: v })}>
            <SelectTrigger className="h-10" aria-label="Status"><SelectValue placeholder={inq.status === "archived" ? "Archiviert" : "Status wählen"} /></SelectTrigger>
            <SelectContent>{INQUIRY_STATUS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Zuständig</Label>
          <Select value={inq.assigned_to ?? NONE} onValueChange={(v) => onPatch({ assigned_to: v === NONE ? null : v })}>
            <SelectTrigger className="h-10" aria-label="Zuständig"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Niemand</SelectItem>
              {assignees.map((u) => <SelectItem key={u.id} value={u.id}>{u.display_name}</SelectItem>)}
              {inq.assigned_to && !assignees.some((u) => u.id === inq.assigned_to) && <SelectItem value={inq.assigned_to}>Anderer Benutzer</SelectItem>}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        {inq.subject && <p className="mb-2 font-semibold">{inq.subject}</p>}
        <div className="whitespace-pre-wrap rounded-lg border border-border bg-background p-4 text-sm leading-relaxed">{inq.message}</div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="inq-note">Interne Notiz</Label>
        <Textarea id="inq-note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nur fürs Team sichtbar" />
        <div className="flex justify-end">
          <Button variant="outline" className="h-10" disabled={note === (inq.notes ?? "")}
            onClick={() => { onPatch({ notes: note || null }); toast.success("Notiz gespeichert"); }}>Notiz speichern</Button>
        </div>
      </div>

      <MoveToTrashDialog open={trashOpen} onOpenChange={setTrashOpen} table="inquiries" recordId={inq.id}
        label={`Anfrage von ${inq.name}`} onDone={onTrashed} />
    </div>
  );
}

export default AdminPostfach;

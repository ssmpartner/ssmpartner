import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BarChart3, ExternalLink, Image as ImageIcon, Plus, Trash2, Video, Archive, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import MediaPickerModal from "@/components/MediaPickerModal";
import RichTextEditor from "@/components/RichTextEditor";
import StatusChip from "@/components/admin/ui/StatusChip";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import UnsavedChangesGuard from "@/components/admin/ui/UnsavedChangesGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { newsStatus, VISIBILITY_LABEL } from "@/lib/newsStatus";

const APP_ROLES = ["superadmin","admin","backoffice","analyst","teamleiter","controlling","geschaeftsleitung","hr","agency_manager","vertriebsleiter","agenturleiter","finanzcoach","trainee","verkaufsleiter"] as const;
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const toLocal = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

type Form = {
  title: string; slug: string; excerpt: string; content: string; cover_image_url: string; cover_video_url: string; media_urls: string[];
  category_id: string; tags: string; contact_person_id: string; visibility: "all" | "roles" | "agencies" | "mixed";
  is_important: boolean; is_urgent_banner: boolean; is_highlight: boolean; comments_enabled: boolean;
  selected_roles: string[]; selected_agencies: string[]; schedule: string;
};
const EMPTY: Form = { title: "", slug: "", excerpt: "", content: "", cover_image_url: "", cover_video_url: "", media_urls: [], category_id: "", tags: "", contact_person_id: "",
  visibility: "all", is_important: false, is_urgent_banner: false, is_highlight: false, comments_enabled: true, selected_roles: [], selected_agencies: [], schedule: "" };

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="rounded-xl border border-border bg-card p-4"><h3 className="mb-3 text-sm font-bold">{title}</h3><div className="space-y-3">{children}</div></div>
);

const AdminNewsEditor = () => {
  const { id } = useParams();
  const isNew = !id || id === "neu";
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [form, setForm] = useState<Form>(EMPTY);
  const [dirty, setDirty] = useState(false);
  const [picker, setPicker] = useState<null | "cover_image" | "cover_video" | "media">(null);
  const [trash, setTrash] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setDirty(true); };

  const { data: post, isLoading, error } = useQuery({
    queryKey: ["admin-news-post", id],
    enabled: !isNew,
    queryFn: async () => {
      const [{ data, error }, roles, ags] = await Promise.all([
        supabase.from("news_posts").select("*").eq("id", id!).maybeSingle(),
        supabase.from("news_visibility_roles").select("role").eq("post_id", id!),
        supabase.from("news_visibility_agencies").select("agency_id").eq("post_id", id!),
      ]);
      if (error) throw error;
      return data ? { ...data, roles: (roles.data ?? []).map((r: any) => r.role), agencies: (ags.data ?? []).map((a: any) => a.agency_id) } : null;
    },
  });
  const { data: categories = [] } = useQuery({ queryKey: ["news-categories"], queryFn: async () => (await supabase.from("news_categories").select("*").order("sort_order")).data ?? [] });
  const { data: agencies = [] } = useQuery({ queryKey: ["all-agencies-min"], queryFn: async () => (await supabase.from("agencies").select("id, name").order("name")).data ?? [] });
  const { data: team = [] } = useQuery({ queryKey: ["team-members-min"], queryFn: async () => (await supabase.from("team_members").select("id, name, image_url, role_de").eq("active", true).order("name")).data ?? [] });

  // Load once per post; background refreshes never overwrite what is being typed.
  useEffect(() => {
    if (isNew) { setForm(EMPTY); setDirty(false); return; }
    if (!post || dirty) return;
    setForm({
      title: post.title, slug: post.slug, excerpt: post.excerpt ?? "", content: post.content ?? "", cover_image_url: post.cover_image_url ?? "",
      cover_video_url: post.cover_video_url ?? "", media_urls: post.media_urls ?? [], category_id: post.category_id ?? "", tags: (post.tags ?? []).join(", "),
      contact_person_id: post.contact_person_id ?? "", visibility: post.visibility as Form["visibility"], is_important: post.is_important,
      is_urgent_banner: post.is_urgent_banner, is_highlight: post.is_highlight, comments_enabled: post.comments_enabled,
      selected_roles: post.roles, selected_agencies: post.agencies, schedule: toLocal(post.published_at),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post?.id, isNew]);

  const save = useMutation({
    mutationFn: async (mode: "draft" | "publish" | "archive" | "unarchive") => {
      if (!form.title.trim()) throw new Error("Bitte einen Titel eingeben");
      const scheduled = form.schedule ? new Date(form.schedule).toISOString() : null;
      const published = mode === "publish" ? true : mode === "draft" ? false : !!post?.published;
      const payload: any = {
        title: form.title.trim(), slug: form.slug || slugify(form.title), excerpt: form.excerpt || null, content: form.content,
        cover_image_url: form.cover_image_url || null, cover_video_url: form.cover_video_url || null, media_urls: form.media_urls,
        category_id: form.category_id || null, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean), contact_person_id: form.contact_person_id || null,
        visibility: form.visibility, is_important: form.is_important, is_urgent_banner: form.is_urgent_banner, is_highlight: form.is_highlight,
        comments_enabled: form.comments_enabled, published,
        published_at: published ? (scheduled ?? post?.published_at ?? new Date().toISOString()) : scheduled,
      };
      if (mode === "archive") payload.archived_at = new Date().toISOString();
      if (mode === "unarchive" || mode === "publish") payload.archived_at = null;
      let postId = isNew ? null : id!;
      if (postId) {
        const { error } = await supabase.from("news_posts").update(payload).eq("id", postId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("news_posts").insert({ ...payload, author_id: user?.id }).select("id").single();
        if (error) throw error;
        postId = data.id;
      }
      await supabase.from("news_visibility_roles").delete().eq("post_id", postId);
      await supabase.from("news_visibility_agencies").delete().eq("post_id", postId);
      if ((form.visibility === "roles" || form.visibility === "mixed") && form.selected_roles.length)
        await supabase.from("news_visibility_roles").insert(form.selected_roles.map((r) => ({ post_id: postId!, role: r as any })));
      if ((form.visibility === "agencies" || form.visibility === "mixed") && form.selected_agencies.length)
        await supabase.from("news_visibility_agencies").insert(form.selected_agencies.map((a) => ({ post_id: postId!, agency_id: a })));
      return { postId, mode };
    },
    onSuccess: ({ postId, mode }) => {
      setDirty(false);
      qc.invalidateQueries({ queryKey: ["admin-news-posts"] });
      qc.invalidateQueries({ queryKey: ["admin-news-post"] });
      qc.invalidateQueries({ queryKey: ["admin_command_palette"] });
      toast.success({ draft: "Als Entwurf gespeichert", publish: form.schedule && new Date(form.schedule) > new Date() ? "Veröffentlichung geplant" : "Veröffentlicht", archive: "Archiviert", unarchive: "Wiederhergestellt" }[mode]);
      if (isNew) navigate(`/admin/news/${postId}`, { replace: true });
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (!isNew && isLoading) return <p className="text-sm text-muted-foreground">Lädt …</p>;
  if (!isNew && (error || !post)) return (
    <div className="space-y-3"><p className="font-semibold">Diese News gibt es nicht (mehr).</p><Button asChild variant="outline" className="h-10"><Link to="/admin/news">Zur Übersicht</Link></Button></div>
  );

  const status = isNew ? "draft" : newsStatus({ published: !!post!.published, published_at: post!.published_at, archived_at: post!.archived_at });
  const future = form.schedule && new Date(form.schedule) > new Date();
  const toggle = (k: "selected_roles" | "selected_agencies", v: string) => set(k, form[k].includes(v) ? form[k].filter((x) => x !== v) : [...form[k], v]);

  return (
    <div>
      <UnsavedChangesGuard when={dirty} />
      <div className="mb-4 flex items-center gap-2">
        <Button asChild variant="ghost" className="h-10 px-2"><Link to="/admin/news"><ArrowLeft className="mr-1 h-4 w-4" />Alle News</Link></Button>
        {dirty && <span className="text-xs text-muted-foreground">Ungespeicherte Änderungen</span>}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <input value={form.title} onChange={(e) => { const t = e.target.value; setForm((f) => ({ ...f, title: t, slug: isNew ? slugify(t) : f.slug })); setDirty(true); }}
            placeholder="Titel der News" aria-label="Titel" className="w-full rounded-xl border border-border bg-card px-4 py-3 text-2xl font-bold outline-none focus:ring-2 focus:ring-ring" />
          <div className="rounded-xl border border-border bg-card p-4">
            <Label className="mb-2 block">Titelbild</Label>
            {form.cover_image_url ? (
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-border bg-muted">
                <img src={form.cover_image_url} alt="Titelbild" className="h-full w-full object-cover" />
                <div className="absolute right-3 top-3 flex gap-2">
                  <Button size="sm" variant="outline" className="bg-card" onClick={() => setPicker("cover_image")}>Ersetzen</Button>
                  <Button size="sm" variant="outline" className="bg-card" onClick={() => set("cover_image_url", "")} aria-label="Bild entfernen"><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setPicker("cover_image")} className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-muted-foreground hover:bg-[hsl(var(--admin-hover))]">
                <ImageIcon className="h-8 w-8" /><span className="text-sm font-semibold">Bild aus der Mediathek wählen</span>
              </button>
            )}
          </div>
          <div className="space-y-1.5"><Label>Inhalt</Label><RichTextEditor value={form.content} onChange={(v) => set("content", v)} placeholder="Schreib hier den Inhalt der News …" /></div>
          <div className="rounded-xl border border-border bg-card p-4 space-y-4">
            <h3 className="text-sm font-bold">Weitere Angaben</h3>
            <div className="space-y-1.5"><Label htmlFor="n-ex">Kurzbeschreibung</Label><Textarea id="n-ex" rows={2} value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="n-slug">Adresse (Slug)</Label><Input id="n-slug" value={form.slug} onChange={(e) => set("slug", e.target.value)} className="font-mono text-sm" /></div>
              <div className="space-y-1.5"><Label>Kategorie</Label>
                <Select value={form.category_id || "none"} onValueChange={(v) => set("category_id", v === "none" ? "" : v)}>
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="none">Keine</SelectItem>{categories.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label htmlFor="n-tags">Tags (mit Komma getrennt)</Label><Input id="n-tags" value={form.tags} onChange={(e) => set("tags", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Ansprechperson</Label>
                <Select value={form.contact_person_id || "none"} onValueChange={(v) => set("contact_person_id", v === "none" ? "" : v)}>
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="none">Keine</SelectItem>{team.map((m: any) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-2"><Video className="h-4 w-4" />Titelvideo (optional, ersetzt das Bild)</Label>
              {form.cover_video_url ? (
                <div className="flex items-center gap-2"><video src={form.cover_video_url} className="h-20 rounded-lg" /><Button size="sm" variant="outline" onClick={() => setPicker("cover_video")}>Ersetzen</Button><Button size="sm" variant="outline" onClick={() => set("cover_video_url", "")}>Entfernen</Button></div>
              ) : <Button variant="outline" className="h-10" onClick={() => setPicker("cover_video")}>Video wählen</Button>}
            </div>
            <div className="space-y-1.5">
              <Label>Weitere Bilder und Videos (Galerie)</Label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {form.media_urls.map((u, i) => (
                  <div key={u + i} className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
                    {/\.(mp4|webm|mov)$/i.test(u) ? <video src={u} className="h-full w-full object-cover" /> : <img src={u} alt="" className="h-full w-full object-cover" />}
                    <button type="button" aria-label="Entfernen" onClick={() => set("media_urls", form.media_urls.filter((_, j) => j !== i))} className="absolute right-1 top-1 rounded bg-card p-1"><Trash2 className="h-3 w-3" /></button>
                  </div>
                ))}
                <button type="button" onClick={() => setPicker("media")} className="flex aspect-square flex-col items-center justify-center rounded-lg border-2 border-dashed border-border text-xs text-muted-foreground"><Plus className="h-4 w-4" />Hinzufügen</button>
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <Card title="Veröffentlichen">
            <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Status</span><StatusChip status={status} /></div>
            <div className="space-y-1.5">
              <Label htmlFor="n-when">Datum und Uhrzeit</Label>
              <Input id="n-when" type="datetime-local" value={form.schedule} onChange={(e) => set("schedule", e.target.value)} className="h-10" />
              <p className="text-xs text-muted-foreground">Leer = sofort. Liegt das Datum in der Zukunft, erscheint die News erst dann im Portal.</p>
            </div>
            <div className="grid gap-2">
              <Button className="h-10" disabled={save.isPending} onClick={() => save.mutate("publish")}>{future ? "Veröffentlichung planen" : status === "published" ? "Aktualisieren" : "Veröffentlichen"}</Button>
              <Button variant="outline" className="h-10" disabled={save.isPending} onClick={() => save.mutate("draft")}>Als Entwurf speichern</Button>
              {!isNew && (status === "archived"
                ? <Button variant="outline" className="h-10" onClick={() => save.mutate("unarchive")}><RotateCcw className="mr-1 h-4 w-4" />Aus dem Archiv holen</Button>
                : <Button variant="outline" className="h-10" onClick={() => save.mutate("archive")}><Archive className="mr-1 h-4 w-4" />Archivieren</Button>)}
              {!isNew && <Button variant="ghost" className="h-10 text-[#B23A2D]" onClick={() => setTrash(true)}><Trash2 className="mr-1 h-4 w-4" />In den Papierkorb</Button>}
            </div>
          </Card>
          <Card title="Sichtbarkeit">
            <Select value={form.visibility} onValueChange={(v) => set("visibility", v as Form["visibility"])}>
              <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(VISIBILITY_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
            </Select>
            {(form.visibility === "roles" || form.visibility === "mixed") && (
              <div><p className="mb-1.5 text-xs text-muted-foreground">Rollen</p><div className="flex flex-wrap gap-1.5">
                {APP_ROLES.map((r) => <Chip key={r} on={form.selected_roles.includes(r)} onClick={() => toggle("selected_roles", r)}>{r}</Chip>)}
              </div></div>
            )}
            {(form.visibility === "agencies" || form.visibility === "mixed") && (
              <div><p className="mb-1.5 text-xs text-muted-foreground">Agenturen</p><div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
                {agencies.map((a: any) => <Chip key={a.id} on={form.selected_agencies.includes(a.id)} onClick={() => toggle("selected_agencies", a.id)}>{a.name}</Chip>)}
              </div></div>
            )}
          </Card>
          <Card title="Wichtigkeit">
            <Toggle label="Lesebestätigung" hint="Als wichtig markiert, alle müssen das Lesen bestätigen" on={form.is_important} set={(v) => set("is_important", v)} />
            <Toggle label="Banner oben im Portal" on={form.is_urgent_banner} set={(v) => set("is_urgent_banner", v)} />
            <Toggle label="Highlight (angepinnt)" on={form.is_highlight} set={(v) => set("is_highlight", v)} />
            <Toggle label="Kommentare erlauben" on={form.comments_enabled} set={(v) => set("comments_enabled", v)} />
          </Card>
          <Card title="Vorschau">
            {isNew ? <p className="text-xs text-muted-foreground">Speichere zuerst, dann kannst du die News im Portal ansehen.</p> : <>
              <Button asChild variant="outline" className="h-10 w-full"><a href={`/portal/news/${post!.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="mr-1 h-4 w-4" />Im Portal ansehen</a></Button>
              <Button asChild variant="ghost" className="h-10 w-full"><Link to={`/admin/news?tab=statistik&post=${id}`}><BarChart3 className="mr-1 h-4 w-4" />Statistik & Lesebestätigungen</Link></Button>
            </>}
          </Card>
        </aside>
      </div>

      {picker && (
        <MediaPickerModal open onClose={() => setPicker(null)} accept={picker === "cover_video" ? "video" : picker === "media" ? "all" : "image"}
          title={picker === "cover_video" ? "Titelvideo wählen" : picker === "media" ? "Medien hinzufügen" : "Titelbild wählen"}
          onSelect={(url: string) => {
            if (picker === "cover_image") set("cover_image_url", url);
            else if (picker === "cover_video") set("cover_video_url", url);
            else set("media_urls", [...form.media_urls, url]);
            setPicker(null);
          }} />
      )}
      {!isNew && <MoveToTrashDialog open={trash} onOpenChange={setTrash} table="news_posts" recordId={id} label={form.title} onDone={() => navigate("/admin/news")} />}
    </div>
  );
};

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className={`rounded-full px-2.5 py-1.5 text-xs ${on ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground"}`}>{children}</button>
);
const Toggle = ({ label, hint, on, set }: { label: string; hint?: string; on: boolean; set: (v: boolean) => void }) => (
  <label className="flex items-start justify-between gap-3 text-sm"><span><span className="font-semibold">{label}</span>{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span><Switch checked={on} onCheckedChange={set} /></label>
);
export default AdminNewsEditor;

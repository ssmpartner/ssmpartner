import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import StatusChip from "@/components/admin/ui/StatusChip";
import EmptyState from "@/components/admin/ui/EmptyState";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import { Button } from "@/components/ui/button";

/** Tiny SVG sketch of a chart from the stored node positions and edges. */
const Thumb = ({ nodes, edges }: { nodes: any[]; edges: any[] }) => {
  if (!nodes?.length) return <div className="flex h-full items-center justify-center text-xs text-muted-foreground">Leer</div>;
  const W = 224, H = 72;
  const xs = nodes.map((n) => n.position?.x ?? 0), ys = nodes.map((n) => n.position?.y ?? 0);
  const minX = Math.min(...xs), minY = Math.min(...ys), maxX = Math.max(...xs) + W, maxY = Math.max(...ys) + H;
  const pos = new Map(nodes.map((n) => [n.id, n.position]));
  return (
    <svg viewBox={`${minX - 40} ${minY - 40} ${maxX - minX + 80} ${maxY - minY + 80}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      {(edges ?? []).map((e: any) => { const a = pos.get(e.source), b = pos.get(e.target); return a && b ? <line key={e.id} x1={a.x + W / 2} y1={a.y + H / 2} x2={b.x + W / 2} y2={b.y + H / 2} stroke="#8A938E" strokeWidth={6} /> : null; })}
      {nodes.map((n) => <rect key={n.id} x={n.position?.x} y={n.position?.y} width={W} height={H} rx={18} fill={n.type === "unit" ? (n.data?.color || "#324642") : "#fff"} stroke={n.data?.color || "#DADBCF"} strokeWidth={4} strokeDasharray={n.type === "staff" ? "16 10" : undefined} />)}
    </svg>
  );
};

const OrgChartOverview = () => {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<any>(null);
  const { data: charts = [], isLoading } = useQuery({
    queryKey: ["org-charts"],
    queryFn: async () => { const { data, error } = await supabase.from("org_charts").select("*").order("updated_at", { ascending: false }); if (error) throw error; return data; },
  });
  const create = async (from?: any) => {
    setBusy(true);
    const { data, error } = await supabase.from("org_charts").insert({
      title: from ? `${from.title} (Kopie)` : `Organigramm ${new Date().toLocaleDateString("de-CH")}`,
      nodes: from?.nodes ?? [], edges: from?.edges ?? [], created_by: user?.id,
    }).select("id").single();
    setBusy(false);
    if (error) return toast.error("Entwurf konnte nicht erstellt werden");
    qc.invalidateQueries({ queryKey: ["org-charts"] });
    navigate(`/admin/dokumente/organigramm/${data.id}`);
  };
  if (isLoading) return <p className="text-sm text-muted-foreground">Lädt …</p>;
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button className="h-10" disabled={busy} onClick={() => create()}><Plus className="mr-1 h-4 w-4" />Neuer Entwurf</Button></div>
      {!charts.length ? <EmptyState title="Noch kein Organigramm" description="Erstelle einen Entwurf und zieh Personen auf die Fläche." /> : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {charts.map((c) => (
            <div key={c.id} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
              <Link to={`/admin/dokumente/organigramm/${c.id}`} className="block h-40 border-b border-border bg-[#F7F7F3] p-3"><Thumb nodes={c.nodes as any[]} edges={c.edges as any[]} /></Link>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><p className="truncate font-bold">{c.title}</p><p className="text-xs text-muted-foreground">Stand {new Date(c.updated_at).toLocaleString("de-CH", { dateStyle: "short", timeStyle: "short" })} · {(c.nodes as any[])?.length ?? 0} Knoten</p></div>
                  {c.is_published ? <StatusChip status="published" /> : <StatusChip status="draft" />}
                </div>
                <div className="mt-auto flex gap-2">
                  <Button asChild className="h-10 flex-1"><Link to={`/admin/dokumente/organigramm/${c.id}`}><Pencil className="mr-1 h-4 w-4" />Bearbeiten</Link></Button>
                  <Button variant="outline" className="h-10" disabled={busy} onClick={() => create(c)} title="Als neuen Entwurf duplizieren"><Copy className="h-4 w-4" /></Button>
                  <Button variant="outline" className="h-10" onClick={() => setDel(c)} aria-label="In den Papierkorb"><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {del && <MoveToTrashDialog open onOpenChange={(o) => !o && setDel(null)} table="org_charts" recordId={del.id} label={del.title} onDone={() => setDel(null)} />}
    </div>
  );
};
export default OrgChartOverview;

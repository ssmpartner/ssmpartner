import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ReactFlow, ReactFlowProvider, Background, BackgroundVariant, MiniMap, addEdge, useNodesState, useEdgesState,
  useReactFlow, ConnectionMode, ViewportPortal, type Connection, type Edge, type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { toast } from "sonner";
import {
  ArrowLeft, Building2, CopyPlus, Download, Eye, EyeOff, FileDown, LayoutGrid, Maximize, Minus, Plus, Redo2, Search, Send, Trash2, Undo2, User, Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { nodeTypes, OrgEditorContext } from "@/components/orgchart/OrgNodes";
import { exportPdf, exportPng } from "@/components/orgchart/exportOrgChart";
import StatusChip from "@/components/admin/ui/StatusChip";
import UnsavedChangesGuard from "@/components/admin/ui/UnsavedChangesGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const edgeDefaults = { type: "smoothstep", style: { strokeWidth: 2 } };
const CI_COLORS = [
  { v: "#324642", l: "Dunkelgrün" }, { v: "#6A7C76", l: "Salbeigrün" }, { v: "#B3B69C", l: "Olivbeige" }, { v: "#8A938E", l: "Warmgrau" }, { v: "#4F7A5F", l: "Grün" },
];
const TYPE_LABEL: Record<string, string> = { unit: "Einheit / Abteilung", person: "Person", staff: "Stabsstelle" };
const BLOCKS = [
  { type: "unit", label: "Einheit / Abteilung", icon: Building2 },
  { type: "person", label: "Person", icon: User },
  { type: "staff", label: "Stabsstelle", icon: Users },
] as const;

function autoLayout(nodes: Node[], edges: Edge[]): Node[] {
  const children = new Map<string, string[]>(); const hasParent = new Set<string>();
  edges.forEach((e) => { children.set(e.source, [...(children.get(e.source) || []), e.target]); hasParent.add(e.target); });
  const pos = new Map<string, { x: number; y: number }>(); let cursor = 0; const W = 260, H = 150;
  const place = (id: string, depth: number, seen: Set<string>): number => {
    if (seen.has(id)) return pos.get(id)?.x ?? 0;
    seen.add(id);
    const kids = (children.get(id) || []).filter((k) => !seen.has(k));
    let x: number;
    if (!kids.length) { x = cursor; cursor += W; } else { const xs = kids.map((k) => place(k, depth + 1, seen)); x = (xs[0] + xs[xs.length - 1]) / 2; }
    pos.set(id, { x, y: depth * H }); return x;
  };
  const seen = new Set<string>();
  nodes.filter((n) => !hasParent.has(n.id)).forEach((r) => place(r.id, 0, seen));
  nodes.forEach((n) => { if (!pos.has(n.id)) place(n.id, 0, seen); });
  return nodes.map((n) => ({ ...n, position: pos.get(n.id)! }));
}
const newNode = (type: string, position: { x: number; y: number }): Node => ({
  id: `${type[0]}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, type, position,
  data: type === "unit" ? { label: "Neue Einheit" } : type === "staff" ? { label: "Neue Stabsstelle" } : { name: "Neue Person", role: "" },
});

const Editor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const rf = useReactFlow();
  const wrap = useRef<HTMLDivElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [title, setTitle] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [search, setSearch] = useState("");

  const { data: chart, isLoading } = useQuery({
    queryKey: ["org-chart", id],
    queryFn: async () => { const { data, error } = await supabase.from("org_charts").select("*").eq("id", id!).maybeSingle(); if (error) throw error; return data; },
  });
  const { data: members = [] } = useQuery({
    queryKey: ["org-team-pool"],
    queryFn: async () => { const { data, error } = await supabase.from("team_members").select("id,name,image_url,role_de,badge,agency_id,agencies(name)").eq("active", true).order("name"); if (error) throw error; return data as any[]; },
  });

  useEffect(() => {
    if (!chart) return;
    setTitle(chart.title); setNodes((chart.nodes as any) || []);
    setEdges(((chart.edges as any[]) || []).map((e) => ({ ...e, sourceHandle: e.sourceHandle ?? "b", targetHandle: e.targetHandle ?? "t" })));
    setDirty(false); history.current = []; future.current = []; setHist([0, 0]);
    setTimeout(() => rf.fitView({ padding: 0.2 }), 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart?.id]);

  // Undo / redo: debounced snapshots of nodes + edges.
  const history = useRef<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const future = useRef<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const restoring = useRef(false);
  const dragRef = useRef<{ start: { x: number; y: number }; ids: Map<string, { x: number; y: number }> } | null>(null);
  const [hist, setHist] = useState<[number, number]>([0, 0]);
  const strip = (ns: Node[], es: Edge[]) => JSON.stringify([ns.map(({ id, type, position, data }) => ({ id, type, position, data })), es.map(({ id, source, target, sourceHandle, targetHandle }) => ({ id, source, target, sourceHandle, targetHandle }))]);
  useEffect(() => {
    if (restoring.current) { restoring.current = false; return; }
    const t = setTimeout(() => {
      if (dragRef.current) return;
      const last = history.current[history.current.length - 1];
      if (last && strip(last.nodes, last.edges) === strip(nodes, edges)) return;
      history.current.push({ nodes: nodes.map((n) => ({ ...n, selected: false })), edges });
      if (history.current.length > 100) history.current.shift();
      if (last) future.current = [];
      setHist([history.current.length, future.current.length]);
    }, 300);
    return () => clearTimeout(t);
  }, [nodes, edges]);
  const undo = () => {
    if (history.current.length < 2) return;
    future.current.push(history.current.pop()!);
    const prev = history.current[history.current.length - 1];
    restoring.current = true; setNodes(prev.nodes); setEdges(prev.edges); setDirty(true);
    setHist([history.current.length, future.current.length]);
  };
  const redo = () => {
    const next = future.current.pop(); if (!next) return;
    history.current.push(next);
    restoring.current = true; setNodes(next.nodes); setEdges(next.edges); setDirty(true);
    setHist([history.current.length, future.current.length]);
  };

  const selected = nodes.filter((n) => n.selected);
  const one = selected.length === 1 ? selected[0] : null;
  const updateNode = (nid: string, patch: Record<string, unknown>, type?: string) => {
    setNodes((ns) => ns.map((n) => (n.id === nid ? { ...n, ...(type ? { type } : {}), data: { ...n.data, ...patch } } : n))); setDirty(true);
  };
  const setColorSel = (color?: string) => { setNodes((ns) => ns.map((n) => (n.selected ? { ...n, data: { ...n.data, color } } : n))); setDirty(true); };
  const removeSel = () => {
    const ids = new Set(selected.map((n) => n.id));
    setNodes((ns) => ns.filter((n) => !ids.has(n.id))); setEdges((es) => es.filter((e) => !ids.has(e.source) && !ids.has(e.target))); setDirty(true);
  };
  const duplicateSel = () => {
    if (!selected.length) return; const stamp = Date.now();
    const copies = selected.map((n, i) => ({ ...n, id: `${n.id.split("-dup")[0]}-dup${stamp}${i}`, selected: true, position: { x: n.position.x + 40, y: n.position.y + 40 }, data: { ...n.data } }));
    setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), ...copies]); setDirty(true);
  };
  const usedCount = useMemo(() => { const m = new Map<string, number>(); nodes.forEach((n) => { const mid = (n.data as any)?.memberId; if (mid) m.set(mid, (m.get(mid) || 0) + 1); }); return m; }, [nodes]);
  const memberData = (m: any) => ({ memberId: m.id, name: m.name, image: m.image_url, role: m.role_de, agency: m.agencies?.name });

  const addChild = useCallback((parentId: string) => {
    setNodes((ns) => {
      const p = ns.find((n) => n.id === parentId); if (!p) return ns;
      const kids = edges.filter((e) => e.source === parentId).length;
      const child = { ...newNode("person", { x: p.position.x + kids * 250, y: p.position.y + 150 }), selected: true };
      setEdges((es) => [...es, { id: `e-${parentId}-${child.id}`, source: parentId, target: child.id, sourceHandle: "b", targetHandle: "t", ...edgeDefaults }]);
      return [...ns.map((n) => ({ ...n, selected: false })), child];
    });
    setDirty(true);
  }, [edges, setNodes, setEdges]);

  // Subtree drag + alignment guides (same behaviour as before).
  const descendants = (rootIds: string[]) => {
    const out = new Set<string>(); const stack = [...rootIds]; const roots = new Set(rootIds);
    while (stack.length) { const cur = stack.pop()!; edges.forEach((e) => { if (e.source === cur && !out.has(e.target) && !roots.has(e.target)) { out.add(e.target); stack.push(e.target); } }); }
    return out;
  };
  const onNodeDragStart = (_: any, node: Node) => {
    const dragged = node.selected ? selected.map((n) => n.id) : [node.id];
    const ids = new Map<string, { x: number; y: number }>();
    descendants(dragged).forEach((d) => { const n = nodes.find((x) => x.id === d); if (n && !n.selected) ids.set(d, { ...n.position }); });
    dragRef.current = { start: { ...node.position }, ids };
  };
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({});
  const size = (n: Node) => ({ w: n.measured?.width ?? 224, h: n.measured?.height ?? 72 });
  const onNodeDrag = (_: any, node: Node) => {
    const d = dragRef.current; const moving = new Set([node.id, ...(d ? d.ids.keys() : [])]); const { w, h } = size(node);
    let { x, y } = node.position; let gx: number | undefined, gy: number | undefined; const T = 6;
    for (const o of nodes) {
      if (moving.has(o.id) || o.selected) continue;
      const s2 = size(o);
      for (const off of [0, w / 2, w]) for (const ox of [o.position.x, o.position.x + s2.w / 2, o.position.x + s2.w]) if (gx === undefined && Math.abs(node.position.x + off - ox) < T) { x = ox - off; gx = ox; }
      for (const off of [0, h / 2, h]) for (const oy of [o.position.y, o.position.y + s2.h / 2, o.position.y + s2.h]) if (gy === undefined && Math.abs(node.position.y + off - oy) < T) { y = oy - off; gy = oy; }
    }
    setGuides({ x: gx, y: gy });
    const snapped = gx !== undefined || gy !== undefined; const dx = d ? x - d.start.x : 0, dy = d ? y - d.start.y : 0;
    if (!snapped && (!d || !d.ids.size)) return;
    setNodes((ns) => ns.map((n) => { if (n.id === node.id && snapped) return { ...n, position: { x, y } }; const p = d?.ids.get(n.id); return p ? { ...n, position: { x: p.x + dx, y: p.y + dy } } : n; }));
  };
  const onNodeDragStop = () => { dragRef.current = null; setGuides({}); };

  const [gap, setGap] = useState(40);
  const arrange = (mode: "top" | "middle" | "left" | "center" | "row" | "col") => {
    const sel = selected; if (sel.length < 2) return; const pos = new Map<string, { x: number; y: number }>();
    if (mode === "top") { const v = Math.min(...sel.map((n) => n.position.y)); sel.forEach((n) => pos.set(n.id, { x: n.position.x, y: v })); }
    if (mode === "left") { const v = Math.min(...sel.map((n) => n.position.x)); sel.forEach((n) => pos.set(n.id, { x: v, y: n.position.y })); }
    if (mode === "middle") { const v = sel.reduce((a, n) => a + n.position.y + size(n).h / 2, 0) / sel.length; sel.forEach((n) => pos.set(n.id, { x: n.position.x, y: v - size(n).h / 2 })); }
    if (mode === "center") { const v = sel.reduce((a, n) => a + n.position.x + size(n).w / 2, 0) / sel.length; sel.forEach((n) => pos.set(n.id, { x: v - size(n).w / 2, y: n.position.y })); }
    if (mode === "row") { let c = Math.min(...sel.map((n) => n.position.x)); [...sel].sort((a, b) => a.position.x - b.position.x).forEach((n) => { pos.set(n.id, { x: c, y: n.position.y }); c += size(n).w + gap; }); }
    if (mode === "col") { let c = Math.min(...sel.map((n) => n.position.y)); [...sel].sort((a, b) => a.position.y - b.position.y).forEach((n) => { pos.set(n.id, { x: n.position.x, y: c }); c += size(n).h + gap; }); }
    setNodes((ns) => ns.map((n) => (pos.has(n.id) ? { ...n, position: pos.get(n.id)! } : n))); setDirty(true);
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select,[role=combobox]")) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); duplicateSel(); }
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  });

  const onConnect = useCallback((c: Connection) => { setEdges((es) => addEdge({ ...c, ...edgeDefaults }, es)); setDirty(true); }, [setEdges]);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const pos = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    const block = e.dataTransfer.getData("application/org-block");
    if (block) { setNodes((ns) => [...ns, newNode(block, pos)]); setDirty(true); return; }
    const m = members.find((x) => x.id === e.dataTransfer.getData("application/org-member")); if (!m) return;
    // Dropped on an existing person/staff box: assign the person to it; otherwise create a new box.
    const target = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest(".react-flow__node")?.getAttribute("data-id");
    const t = nodes.find((n) => n.id === target);
    if (t && t.type !== "unit") { updateNode(t.id, memberData(m)); toast.success(`${m.name} zugeordnet`); return; }
    setNodes((ns) => [...ns, { id: `p-${m.id}-${Date.now()}`, type: "person", position: pos, data: memberData(m) }]); setDirty(true);
  };

  const save = async (): Promise<boolean> => {
    if (!chart) return false;
    setBusy(true);
    const { error } = await supabase.from("org_charts").update({ title: title.trim() || chart.title, nodes: nodes.map(({ selected: _s, ...n }) => n) as any, edges: edges as any, updated_at: new Date().toISOString() }).eq("id", chart.id);
    setBusy(false);
    if (error) { toast.error("Speichern fehlgeschlagen"); return false; }
    setDirty(false); qc.invalidateQueries({ queryKey: ["org-charts"] }); qc.invalidateQueries({ queryKey: ["org-chart", id] }); return true;
  };
  const publish = async () => {
    if (!chart || !(await save())) return; // never switch the published version when saving failed
    setBusy(true);
    await supabase.from("org_charts").update({ is_published: false }).eq("is_published", true).neq("id", chart.id);
    const { error } = await supabase.from("org_charts").update({ is_published: true }).eq("id", chart.id);
    setBusy(false);
    if (error) return toast.error("Veröffentlichen fehlgeschlagen");
    qc.invalidateQueries({ queryKey: ["org-charts"] }); qc.invalidateQueries({ queryKey: ["org-chart", id] }); qc.invalidateQueries({ queryKey: ["portal-org-chart"] });
    toast.success("Im Portal veröffentlicht");
  };
  const doExport = async (kind: "png" | "pdf") => {
    if (!nodes.length) return toast.error("Das Organigramm ist leer");
    try { setBusy(true); kind === "png" ? await exportPng(nodes, title) : await exportPdf(nodes, title); } catch { toast.error("Export fehlgeschlagen"); } finally { setBusy(false); }
  };

  if (isLoading) return <p className="p-8 text-sm text-muted-foreground">Lädt …</p>;
  if (!chart) return <div className="space-y-3 p-8"><p className="font-semibold">Dieses Organigramm gibt es nicht (mehr).</p><Button asChild variant="outline" className="h-10"><Link to="/admin/dokumente?tab=organigramm">Zur Übersicht</Link></Button></div>;

  const pool = members.filter((m) => m.name.toLowerCase().includes(search.toLowerCase()));
  const conns = one ? edges.filter((e) => e.source === one.id || e.target === one.id) : [];
  const label = (nid: string) => { const n = nodes.find((x) => x.id === nid); return n ? ((n.data as any).label || (n.data as any).name || "Knoten") : "?"; };
  const tb = "h-9 w-9 p-0";

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <UnsavedChangesGuard when={dirty} />
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-4 py-2">
        <Button variant="ghost" className="h-9 px-2" onClick={() => navigate("/admin/dokumente?tab=organigramm")}><ArrowLeft className="h-4 w-4" /></Button>
        <Input value={title} onChange={(e) => { setTitle(e.target.value); setDirty(true); }} className="h-9 w-64 font-semibold" aria-label="Name des Organigramms" />
        {chart.is_published ? <StatusChip status="published" /> : <StatusChip status="draft" />}
        {dirty && <span className="text-xs text-muted-foreground">Ungespeichert</span>}
        <div className="mx-2 h-6 w-px bg-border" />
        <Button variant="outline" className={tb} onClick={() => rf.zoomOut()} title="Verkleinern"><Minus className="h-4 w-4" /></Button>
        <Button variant="outline" className={tb} onClick={() => rf.zoomIn()} title="Vergrössern"><Plus className="h-4 w-4" /></Button>
        <Button variant="outline" className={tb} onClick={() => rf.fitView({ padding: 0.2 })} title="Einpassen"><Maximize className="h-4 w-4" /></Button>
        <Button variant="outline" className={tb} onClick={undo} disabled={hist[0] < 2} title="Rückgängig (Strg+Z)"><Undo2 className="h-4 w-4" /></Button>
        <Button variant="outline" className={tb} onClick={redo} disabled={!hist[1]} title="Wiederholen (Strg+Y)"><Redo2 className="h-4 w-4" /></Button>
        <Button variant="outline" className={tb} onClick={() => { setNodes((ns) => autoLayout(ns, edges)); setDirty(true); setTimeout(() => rf.fitView({ padding: 0.2 }), 50); }} title="Automatisch anordnen"><LayoutGrid className="h-4 w-4" /></Button>
        <Button variant="outline" className={tb} onClick={() => doExport("png")} disabled={busy} title="Als PNG exportieren"><Download className="h-4 w-4" /></Button>
        <Button variant="outline" className={tb} onClick={() => doExport("pdf")} disabled={busy} title="Als PDF exportieren"><FileDown className="h-4 w-4" /></Button>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" className="h-9" onClick={() => setPreview((p) => !p)}>{preview ? <EyeOff className="mr-1 h-4 w-4" /> : <Eye className="mr-1 h-4 w-4" />}{preview ? "Bearbeiten" : "Vorschau"}</Button>
          <Button variant="outline" className="h-9" disabled={busy || !dirty} onClick={async () => { if (await save()) toast.success("Als Entwurf gespeichert"); }}>Als Entwurf speichern</Button>
          <Button className="h-9" disabled={busy} onClick={publish}><Send className="mr-1 h-4 w-4" />Veröffentlichen</Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {!preview && (
          <aside className="flex w-[240px] shrink-0 flex-col border-r border-border bg-card">
            <div className="border-b border-border p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bausteine</p>
              <div className="space-y-1.5">
                {BLOCKS.map((b) => (
                  <button key={b.type} draggable onDragStart={(e) => e.dataTransfer.setData("application/org-block", b.type)}
                    onClick={() => { const r = wrap.current?.getBoundingClientRect(); setNodes((ns) => [...ns, newNode(b.type, rf.screenToFlowPosition({ x: (r?.left ?? 0) + (r?.width ?? 600) / 2, y: (r?.top ?? 0) + (r?.height ?? 400) / 2 }))]); setDirty(true); }}
                    className="flex min-h-[40px] w-full cursor-grab items-center gap-2 rounded-lg border border-border px-3 text-sm hover:bg-[hsl(var(--admin-hover))]">
                    <b.icon className="h-4 w-4 text-muted-foreground" />{b.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex min-h-0 flex-1 flex-col p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Personen ({pool.length})</p>
              <div className="relative mb-2"><Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Suchen …" className="h-9 pl-8" /></div>
              <div className="flex-1 space-y-0.5 overflow-y-auto">
                {pool.map((m) => (
                  <div key={m.id} draggable onDragStart={(e) => e.dataTransfer.setData("application/org-member", m.id)}
                    className="flex cursor-grab items-center gap-2 rounded-lg p-1.5 hover:bg-[hsl(var(--admin-hover))]" title="Auf die Fläche oder auf einen Knoten ziehen">
                    {m.image_url ? <img src={m.image_url} alt="" className="h-7 w-7 rounded-full object-cover" /> : <div className="h-7 w-7 rounded-full bg-[hsl(var(--admin-hover))]" />}
                    <div className="min-w-0"><p className="truncate text-sm font-semibold">{m.name}{usedCount.get(m.id) ? <span className="ml-1 text-xs text-muted-foreground">({usedCount.get(m.id)}×)</span> : null}</p>
                      <p className="truncate text-xs text-muted-foreground">{m.agencies?.name || m.role_de}</p></div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">Person auf einen Knoten ziehen = zuordnen, auf die freie Fläche = neuer Knoten.</p>
            </div>
          </aside>
        )}

        <div ref={wrap} className="min-w-0 flex-1 bg-[#F7F7F3]" style={{ colorScheme: "light" }} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
          <OrgEditorContext.Provider value={preview ? null : { addChild }}>
            <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} defaultEdgeOptions={edgeDefaults}
              onNodesChange={(c) => { onNodesChange(c); if (([] as any[]).concat(c as unknown as any).some((x) => x.type !== "select" && x.type !== "dimensions")) setDirty(true); }}
              onEdgesChange={(c) => { onEdgesChange(c); if (([] as any[]).concat(c as unknown as any).some((x) => x.type !== "select")) setDirty(true); }}
              onConnect={onConnect} connectionMode={ConnectionMode.Loose} onNodeDragStart={onNodeDragStart} onNodeDrag={onNodeDrag} onNodeDragStop={onNodeDragStop}
              nodesDraggable={!preview} nodesConnectable={!preview} elementsSelectable={!preview}
              fitView snapToGrid snapGrid={[10, 10]} deleteKeyCode={preview ? null : ["Delete", "Backspace"]} proOptions={{ hideAttribution: true }}>
              <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="#C9CCBF" />
              <MiniMap pannable zoomable />
              <ViewportPortal>
                {guides.x !== undefined && <div className="pointer-events-none absolute border-l border-dashed border-[#B23A2D]" style={{ left: guides.x, top: -100000, height: 200000 }} />}
                {guides.y !== undefined && <div className="pointer-events-none absolute border-t border-dashed border-[#B23A2D]" style={{ top: guides.y, left: -100000, width: 200000 }} />}
              </ViewportPortal>
            </ReactFlow>
          </OrgEditorContext.Provider>
        </div>

        {!preview && (
          <aside className="w-[300px] shrink-0 overflow-y-auto border-l border-border bg-card p-4">
            {!selected.length ? (
              <div className="text-sm text-muted-foreground"><p className="mb-2 font-semibold text-foreground">Eigenschaften</p>Wähle einen Knoten aus, um ihn zu bearbeiten. Mehrere mit Strg-Klick oder Shift-Ziehen auswählen, um sie auszurichten.</div>
            ) : one ? (
              <div className="space-y-4">
                <p className="font-bold">Eigenschaften</p>
                <div className="space-y-1.5"><Label>Typ</Label>
                  <Select value={one.type ?? "person"} onValueChange={(t) => updateNode(one.id, t === "unit" ? { label: (one.data as any).label || (one.data as any).name || "Einheit" } : t === "staff" ? { label: (one.data as any).label || (one.data as any).role || "Stabsstelle" } : { name: (one.data as any).name || (one.data as any).label || "Person" }, t)}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(TYPE_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                {one.type === "person" ? (
                  <div className="space-y-1.5"><Label htmlFor="oc-n">Name</Label><Input id="oc-n" value={(one.data as any).name || ""} onChange={(e) => updateNode(one.id, { name: e.target.value })} className="h-10" /></div>
                ) : (
                  <div className="space-y-1.5"><Label htmlFor="oc-l">Bezeichnung</Label><Input id="oc-l" value={(one.data as any).label || ""} onChange={(e) => updateNode(one.id, { label: e.target.value })} className="h-10" /></div>
                )}
                {one.type !== "unit" && (
                  <>
                    <div className="space-y-1.5"><Label>Person zuordnen</Label>
                      <Select value={(one.data as any).memberId || "none"} onValueChange={(v) => { if (v === "none") updateNode(one.id, { memberId: undefined, image: null, agency: null, ...(one.type === "staff" ? { name: undefined } : {}) }); else { const m = members.find((x) => x.id === v); if (m) updateNode(one.id, memberData(m)); } }}>
                        <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                        <SelectContent className="max-h-72"><SelectItem value="none">Keine Person</SelectItem>{members.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5"><Label htmlFor="oc-r">Funktion</Label><Input id="oc-r" value={(one.data as any).role || ""} onChange={(e) => updateNode(one.id, { role: e.target.value })} placeholder="z. B. Teamleiter" className="h-10" /></div>
                  </>
                )}
                <ColorPicker value={(one.data as any).color} onChange={setColorSel} />
                <div className="space-y-1.5">
                  <Label>Verbindungen ({conns.length})</Label>
                  {!conns.length && <p className="text-xs text-muted-foreground">Zieh eine Linie von einem Punkt am Rand zu einem anderen Knoten.</p>}
                  {conns.map((e) => (
                    <div key={e.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-2 py-1.5 text-sm">
                      <span className="truncate">{e.source === one.id ? "→ " : "← "}{label(e.source === one.id ? e.target : e.source)}</span>
                      <button className="text-muted-foreground hover:text-foreground" aria-label="Verbindung entfernen" onClick={() => { setEdges((es) => es.filter((x) => x.id !== e.id)); setDirty(true); }}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="h-10 w-full" onClick={duplicateSel}><CopyPlus className="mr-1 h-4 w-4" />Duplizieren (Strg+D)</Button>
                <Button variant="outline" className="h-10 w-full text-[#B23A2D]" onClick={removeSel}><Trash2 className="mr-1 h-4 w-4" />Knoten entfernen</Button>
                <p className="text-[11px] text-muted-foreground">Entfernt nur das Kästchen aus dem Organigramm. Die Person bleibt unter Personen erhalten.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="font-bold">{selected.length} Knoten ausgewählt</p>
                <ColorPicker value={undefined} onChange={setColorSel} />
                <div className="space-y-1.5"><Label>Ausrichten</Label>
                  <div className="grid grid-cols-2 gap-1">
                    <Button size="sm" variant="outline" onClick={() => arrange("top")}>Oben</Button><Button size="sm" variant="outline" onClick={() => arrange("middle")}>Mitte waagr.</Button>
                    <Button size="sm" variant="outline" onClick={() => arrange("left")}>Links</Button><Button size="sm" variant="outline" onClick={() => arrange("center")}>Mitte senkr.</Button>
                  </div>
                </div>
                <div className="space-y-1.5"><Label>Abstand (px)</Label>
                  <div className="flex gap-1"><Input type="number" min={0} step={10} value={gap} onChange={(e) => setGap(Number(e.target.value) || 0)} className="h-9 w-20" />
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => arrange("row")}>Nebeneinander</Button><Button size="sm" variant="outline" className="flex-1" onClick={() => arrange("col")}>Untereinander</Button></div>
                </div>
                <Button variant="outline" className="h-10 w-full" onClick={duplicateSel}><CopyPlus className="mr-1 h-4 w-4" />Duplizieren (Strg+D)</Button>
                <Button variant="outline" className="h-10 w-full text-[#B23A2D]" onClick={removeSel}><Trash2 className="mr-1 h-4 w-4" />Knoten entfernen</Button>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};

const ColorPicker = ({ value, onChange }: { value?: string; onChange: (c?: string) => void }) => (
  <div className="space-y-1.5"><Label>Farbe</Label>
    <div className="flex flex-wrap items-center gap-2">
      {CI_COLORS.map((c) => <button key={c.v} title={c.l} aria-label={c.l} onClick={() => onChange(c.v)} className={`h-7 w-7 rounded-full border border-border ${value === c.v ? "ring-2 ring-offset-2 ring-[#324642]" : ""}`} style={{ backgroundColor: c.v }} />)}
      <button onClick={() => onChange(undefined)} className="text-xs text-muted-foreground underline">Standard</button>
    </div>
  </div>
);

const OrgChartEditor = () => <ReactFlowProvider><Editor /></ReactFlowProvider>;
export default OrgChartEditor;

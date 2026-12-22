import { useState } from "react";
import PortalShell, { portalContainer } from "@/components/portal/PortalShell";
import PortalPageHeader from "@/components/portal/PortalPageHeader";
import { portalCard, portalSectionTitle, portalHeroButton } from "@/components/portal/portalStyles";
import { useQuery } from "@tanstack/react-query";
import { ReactFlow, ReactFlowProvider, ConnectionMode, Background, Controls } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Download, FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { nodeTypes } from "@/components/orgchart/OrgNodes";
import { exportPdf, exportPng } from "@/components/orgchart/exportOrgChart";

const PortalOrgChart = () => {
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const { data: chart, isLoading } = useQuery({
    queryKey: ["org-chart-published"],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("org_charts").select("*").eq("is_published", true).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (loading || !user) return <PortalShell>{null}</PortalShell>;
  const nodes = (chart?.nodes as any[]) || [];
  const run = async (k: "png" | "pdf") => {
    try { setBusy(true); k === "png" ? await exportPng(nodes, chart!.title) : await exportPdf(nodes, chart!.title); }
    catch { toast.error("Export fehlgeschlagen"); } finally { setBusy(false); }
  };
  return (
    <PortalShell>
      <PortalPageHeader overline="Organigramm" title="Unser" accent="Team" subtitle="So sind wir aufgebaut. Hier siehst du, wer wofür zuständig ist.">
        {chart && <div className="flex gap-2">
          <button className={portalHeroButton} disabled={busy} onClick={() => run("png")}><Download className="h-4 w-4" />PNG</button>
          <button className={portalHeroButton} disabled={busy} onClick={() => run("pdf")}><FileDown className="h-4 w-4" />PDF</button>
        </div>}
      </PortalPageHeader>
      <div className={`${portalContainer} py-8 md:py-10`}>
        {chart && <h2 className={`${portalSectionTitle} mb-4`}>{chart.title}</h2>}
        {isLoading ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : !chart ? (
          <div className={`${portalCard} p-10 text-center text-muted-foreground`}>Es ist noch kein Organigramm veröffentlicht.</div>
        ) : (
          <div className={`${portalCard} h-[78vh] overflow-hidden`} style={{ colorScheme: "light" }}>
            <ReactFlowProvider>
              <ReactFlow nodes={nodes} edges={((chart.edges as any[]) || []).map((e: any) => ({ ...e, sourceHandle: e.sourceHandle ?? "b", targetHandle: e.targetHandle ?? "t" }))} connectionMode={ConnectionMode.Loose} nodeTypes={nodeTypes} fitView
                nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} proOptions={{ hideAttribution: true }}>
                <Background gap={20} color="#c3ccc6" /><Controls showInteractive={false} />
              </ReactFlow>
            </ReactFlowProvider>
          </div>
        )}
      </div>
    </PortalShell>
  );
};
export default PortalOrgChart;

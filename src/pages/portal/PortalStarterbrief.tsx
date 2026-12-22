import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Share2 } from "lucide-react";
import PortalShell, { portalContainer } from "@/components/portal/PortalShell";
import PortalPageHeader from "@/components/portal/PortalPageHeader";
import { portalCard, portalSectionTitle, portalHeroButton } from "@/components/portal/portalStyles";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { PdfFlipbook } from "@/components/starterbrief/PdfFlipbook";
import { signedStarterbriefUrl } from "@/lib/starterbrief";

const PortalStarterbrief = () => {
  const { user, loading } = useAuth();
  const [selected, setSelected] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  const { data: editions = [], isLoading } = useQuery({
    queryKey: ["starterbrief-editions", !!user],
    enabled: !loading,
    queryFn: async () => {
      const { data, error } = await supabase.from("starterbrief_editions").select("*")
        .order("is_published", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const active = editions.find(e => e.id === selected) || editions.find(e => e.is_published);
  useEffect(() => {
    setUrl(null);
    if (!active) return;
    if (user) signedStarterbriefUrl(active.pdf_url).then(setUrl).catch(() => setUrl(null));
    else supabase.functions.invoke("starterbrief-public").then(({ data }) => setUrl(data?.url ?? null));
  }, [active?.id, user?.id]);

  if (loading) return <PortalShell allowGuest>{null}</PortalShell>;
  const archive = !user ? [] : editions.filter(e => e.id !== active?.id && (e.is_published || e.published_at));

  return (
    <PortalShell allowGuest>
      <PortalPageHeader overline="Starterbrief" title="Dein" accent="Starterbrief" subtitle="Die SSM Academy begleitet dich mit allem, was du für deinen Start brauchst.">
        <button onClick={() => { navigator.clipboard.writeText("https://ssmpartner.ch/portal/starterbrief"); toast.success("Öffentlicher Link kopiert"); }} className={portalHeroButton}><Share2 className="h-4 w-4" /> Link teilen</button>
      </PortalPageHeader>
      <div className={`${portalContainer} py-8 md:py-10`}>
        {active && <h2 className={`${portalSectionTitle} mb-4`}>{active.title}{active.description ? <span className="text-portal-sage"> – {active.description}</span> : null}</h2>}
        {isLoading ? <div className="h-96 rounded-[18px] bg-muted animate-pulse" />
          : !active ? <p className={`${portalCard} py-20 text-center text-muted-foreground`}>Im Moment ist kein Starterbrief veröffentlicht.</p>
          : url ? <div className={`${portalCard} p-4 md:p-6`}><PdfFlipbook url={url} title={active.title} /></div> : <div className="h-96 rounded-[18px] bg-muted animate-pulse" />}
        {archive.length > 0 && (
          <div className="mt-10">
            <h2 className={`${portalSectionTitle} mb-4`}>Frühere <span className="text-portal-sage">Ausgaben</span></h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {archive.map(e => (
                <button key={e.id} onClick={() => { setSelected(e.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  className={`${portalCard} border border-transparent p-4 text-left transition-colors hover:border-portal-sage`}>
                  <p className="font-semibold">{e.title}</p>
                  <p className="text-sm text-muted-foreground">{e.published_at ? new Date(e.published_at).toLocaleDateString("de-CH") : ""}{e.is_published ? " · Aktuell" : ""}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
};
export default PortalStarterbrief;

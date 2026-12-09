import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PageHeader from "./PageHeader";

export type HubTab = { value: string; label: string; render: () => React.ReactNode };

/** Hub page: tabs in the URL (?tab=), each tab embeds an existing admin page. */
const TabHub = ({ title, subtitle, tabs, actions }: { title: string; subtitle?: string; tabs: HubTab[]; actions?: React.ReactNode }) => {
  const [params, setParams] = useSearchParams();
  const current = tabs.find((t) => t.value === params.get("tab"))?.value ?? tabs[0].value;
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      <Tabs value={current} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList className="mb-6 h-auto flex-wrap bg-[hsl(var(--admin-hover))] p-1">
          {tabs.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="min-h-[36px] px-4">{t.label}</TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((t) => (
          <TabsContent key={t.value} value={t.value}>{current === t.value ? t.render() : null}</TabsContent>
        ))}
      </Tabs>
    </div>
  );
};
export default TabHub;

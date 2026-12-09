import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

export type DrawerTab = { value: string; label: string; content: React.ReactNode };

/** Right-side editor (560px) with optional tabs and a fixed Abbrechen/Speichern bar. */
const EditDrawer = ({ open, onOpenChange, title, description, tabs, children, onSave, saving, saveLabel = "Speichern" }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string;
  tabs?: DrawerTab[]; children?: React.ReactNode; onSave?: () => void; saving?: boolean; saveLabel?: string;
}) => {
  // Controlled tab, reset to the first tab each time the drawer opens, so the highlighted tab always matches the visible one.
  const [tab, setTab] = useState(tabs?.[0]?.value ?? "");
  useEffect(() => { if (open) setTab(tabs?.[0]?.value ?? ""); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[560px]"
      onInteractOutside={(e) => e.preventDefault()} onOpenAutoFocus={(e) => e.preventDefault()}>
      <SheetHeader className="border-b border-border px-6 py-4 text-left">
        <SheetTitle className="font-bold">{title}</SheetTitle>
        {description && <SheetDescription>{description}</SheetDescription>}
      </SheetHeader>
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {tabs?.length ? (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="mb-4">{tabs.map((t) => <TabsTrigger key={t.value} value={t.value} className="focus-visible:ring-offset-0 data-[state=active]:font-semibold data-[state=inactive]:bg-transparent data-[state=inactive]:shadow-none">{t.label}</TabsTrigger>)}</TabsList>
            {tabs.map((t) => <TabsContent key={t.value} value={t.value}>{t.content}</TabsContent>)}
          </Tabs>
        ) : children}
      </div>
      <div className="flex justify-end gap-2 border-t border-border bg-card px-6 py-3">
        <Button variant="outline" className="h-10" onClick={() => onOpenChange(false)}>Abbrechen</Button>
        {onSave && <Button className="h-10" onClick={onSave} disabled={saving}>{saving ? "Speichert …" : saveLabel}</Button>}
      </div>
    </SheetContent>
  </Sheet>
  );
};
export default EditDrawer;

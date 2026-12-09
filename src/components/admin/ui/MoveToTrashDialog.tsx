import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** Undo a delete: the BEFORE DELETE trigger archived the row in deleted_records. */
export async function undoTrash(table: string, recordId: string) {
  const { data } = await supabase.from("deleted_records").select("id")
    .eq("table_name", table).eq("record_id", recordId)
    .order("deleted_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) throw new Error("Eintrag im Papierkorb nicht gefunden");
  const { error } = await supabase.rpc("restore_deleted_record", { _id: data.id });
  if (error) throw error;
}

/** "In den Papierkorb": deletes (trigger keeps the data) and offers Rückgängig for 8 s. */
const MoveToTrashDialog = ({ open, onOpenChange, table, recordId, recordIds, label, onDone }: {
  open: boolean; onOpenChange: (o: boolean) => void; table: string; recordId?: string; recordIds?: string[]; label?: string; onDone?: () => void;
}) => {
  const ids = recordIds ?? (recordId ? [recordId] : []);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    const { error } = await supabase.from(table as any).delete().in("id", ids);
    setBusy(false);
    if (error) return toast.error("Verschieben fehlgeschlagen: " + error.message);
    onOpenChange(false);
    onDone?.();
    qc.invalidateQueries();
    toast.success(`${label ?? "Eintrag"} ist im Papierkorb`, {
      duration: 8000,
      action: { label: "Rückgängig", onClick: async () => {
        try { for (const id of ids) await undoTrash(table, id); toast.success("Wiederhergestellt"); qc.invalidateQueries(); }
        catch (e: any) { toast.error(e.message); }
      } },
    });
  };
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>In den Papierkorb verschieben?</AlertDialogTitle>
          <AlertDialogDescription>
            {label ? `«${label}» wird` : "Der Eintrag wird"} in den Papierkorb verschoben. Die Daten bleiben erhalten und du kannst sie jederzeit unter Einstellungen › Papierkorb wiederherstellen.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-10">Abbrechen</AlertDialogCancel>
          <AlertDialogAction className="h-10" disabled={busy} onClick={(e) => { e.preventDefault(); run(); }}>In den Papierkorb</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
export default MoveToTrashDialog;

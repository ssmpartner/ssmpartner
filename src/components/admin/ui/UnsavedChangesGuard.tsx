import { useEffect } from "react";
import {
  AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/**
 * Asks before leaving with unsaved changes. Use `UnsavedChangesDialog` directly
 * (e.g. when closing a drawer); `UnsavedChangesGuard` also covers tab close/reload.
 */
export const UnsavedChangesDialog = ({ open, onDiscard, onContinue, onSave }: {
  open: boolean; onDiscard: () => void; onContinue: () => void; onSave?: () => void;
}) => (
  <AlertDialog open={open} onOpenChange={(o) => !o && onContinue()}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Ungespeicherte Änderungen</AlertDialogTitle>
        <AlertDialogDescription>Du hast Änderungen, die noch nicht gespeichert sind. Was möchtest du tun?</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter className="gap-2">
        <Button variant="outline" className="h-10" onClick={onDiscard}>Verwerfen</Button>
        <Button variant="outline" className="h-10" onClick={onContinue}>Weiter bearbeiten</Button>
        {onSave && <Button className="h-10" onClick={onSave}>Speichern</Button>}
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

const UnsavedChangesGuard = ({ when }: { when: boolean }) => {
  useEffect(() => {
    if (!when) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [when]);
  return null;
};
export default UnsavedChangesGuard;

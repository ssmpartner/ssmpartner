import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, rectSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { moveItem } from "@/lib/websitePages";

/** Drag & drop list/grid. renderItem gets a drag handle to place inside the item. */
export function SortableList<T extends { id: string }>({ items, onReorder, renderItem, grid, className }: {
  items: T[]; onReorder: (next: T[]) => void; grid?: boolean; className?: string;
  renderItem: (item: T, handle: React.ReactNode, index: number) => React.ReactNode;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((i) => i.id === e.active.id), to = items.findIndex((i) => i.id === e.over!.id);
    onReorder(moveItem(items, from, to));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        <div className={className}>{items.map((it, idx) => <Row key={it.id} id={it.id}>{(h) => renderItem(it, h, idx)}</Row>)}</div>
      </SortableContext>
    </DndContext>
  );
}

function Row({ id, children }: { id: string; children: (handle: React.ReactNode) => React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button type="button" {...attributes} {...listeners} aria-label="Ziehen zum Sortieren"
      className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:bg-[hsl(var(--admin-hover))] active:cursor-grabbing">
      <GripVertical className="h-4 w-4" />
    </button>
  );
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined, opacity: isDragging ? 0.85 : 1 }}>{children(handle)}</div>;
}

/** Writes sort_order 0..n for the new order. */
export async function saveSortOrder(table: string, ids: string[]) {
  const results = await Promise.all(ids.map((id, i) => supabase.from(table as any).update({ sort_order: i }).eq("id", id)));
  const err = results.find((r) => r.error)?.error;
  if (err) throw err;
}

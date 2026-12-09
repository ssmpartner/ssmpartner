import { createContext, useContext } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import { Building2, Plus, Users } from "lucide-react";

/** Only the admin editor provides this; the portal renders nodes without the "+" button. */
export const OrgEditorContext = createContext<{ addChild: (parentId: string) => void } | null>(null);
const AddChild = ({ id, selected }: { id: string; selected?: boolean }) => {
  const ctx = useContext(OrgEditorContext);
  if (!ctx) return null;
  return (
    <button type="button" title="Unterknoten hinzufügen" aria-label="Unterknoten hinzufügen"
      onClick={(e) => { e.stopPropagation(); ctx.addChild(id); }}
      className={`org-add-btn nodrag absolute -bottom-9 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border border-[#DADBCF] bg-white text-[#324642] shadow-sm transition-opacity hover:bg-[#EEEFE7] ${selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
      <Plus className="h-3.5 w-3.5" />
    </button>
  );
};

export type PersonData = { name: string; image?: string | null; role?: string | null; agency?: string | null; memberId?: string; color?: string };
export type UnitData = { label: string; color?: string };
export type StaffData = { label: string; color?: string; memberId?: string; name?: string; image?: string | null; role?: string | null };

// Handles on all four sides; ConnectionMode.Loose lets any handle start or end a line.
const Handles = ({ cls }: { cls?: string }) => (
  <>
    <Handle id="t" type="source" position={Position.Top} className={cls} />
    <Handle id="r" type="source" position={Position.Right} className={cls} />
    <Handle id="b" type="source" position={Position.Bottom} className={cls} />
    <Handle id="l" type="source" position={Position.Left} className={cls} />
  </>
);

export const PersonNode = ({ id, data, selected }: NodeProps) => {
  const d = data as PersonData;
  return (
    <div
      className={`group relative w-56 rounded-2xl bg-card border shadow-md px-3 py-3 flex items-center gap-3 ${selected ? "ring-2 ring-primary" : ""}`}
      style={d.color ? { borderColor: d.color, borderWidth: 2, backgroundColor: `${d.color}1f` } : undefined}
    >
      <Handles cls="!bg-primary" />
      <AddChild id={id} selected={selected} />
      {d.image ? (
        <img src={d.image} alt={d.name} crossOrigin="anonymous" className="h-12 w-12 rounded-full object-cover shrink-0" />
      ) : (
        <div className="h-12 w-12 rounded-full bg-muted shrink-0 flex items-center justify-center text-sm font-semibold text-primary">
          {d.name.split(" ").map(s => s[0]).join("").slice(0, 2)}
        </div>
      )}
      <div className="min-w-0">
        <p className="font-semibold text-sm text-foreground truncate">{d.name}</p>
        {d.role && <p className="text-xs text-muted-foreground whitespace-normal break-words">{d.role}</p>}
        {d.agency && <p className="text-[11px] text-primary/80 truncate">{d.agency}</p>}
      </div>
    </div>
  );
};

export const UnitNode = ({ id, data, selected }: NodeProps) => {
  const d = data as UnitData;
  return (
    <div
      className={`group relative min-w-44 rounded-2xl bg-primary text-primary-foreground shadow-md px-4 py-3 flex items-center gap-2 ${selected ? "ring-2 ring-accent" : ""}`}
      style={d.color ? { backgroundColor: d.color } : undefined}
    >
      <Handles />
      <AddChild id={id} selected={selected} />
      <Building2 className="h-4 w-4" />
      <span className="font-semibold text-sm">{d.label}</span>
    </div>
  );
};

export const StaffNode = ({ id, data, selected }: NodeProps) => {
  const d = data as StaffData;
  return (
    <div className={`group relative w-52 rounded-2xl border-2 border-dashed bg-card px-3 py-2.5 shadow-sm ${selected ? "ring-2 ring-primary" : ""}`}
      style={{ borderColor: d.color || "#6A7C76" }}>
      <Handles cls="!bg-primary" />
      <AddChild id={id} selected={selected} />
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: d.color || "#6A7C76" }}><Users className="h-3 w-3" />Stabsstelle</p>
      <p className="text-sm font-semibold text-foreground whitespace-normal break-words">{d.label}</p>
      {d.name && <p className="text-xs text-muted-foreground">{d.name}{d.role ? ` · ${d.role}` : ""}</p>}
    </div>
  );
};

export const nodeTypes = { person: PersonNode, unit: UnitNode, staff: StaffNode };

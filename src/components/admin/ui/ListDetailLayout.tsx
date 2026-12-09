import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

/** Left: searchable list; right: edit panel. Same editing pattern across the CMS. */
const ListDetailLayout = ({ search, onSearch, searchPlaceholder = "Suchen …", filters, list, detail, emptyDetail }: {
  search?: string; onSearch?: (v: string) => void; searchPlaceholder?: string;
  filters?: React.ReactNode; list: React.ReactNode; detail?: React.ReactNode; emptyDetail?: React.ReactNode;
}) => (
  <div className="grid gap-6 lg:grid-cols-[minmax(280px,380px)_1fr]">
    <div className="flex min-h-[400px] flex-col rounded-xl border border-border bg-card">
      {(onSearch || filters) && (
        <div className="space-y-2 border-b border-border p-3">
          {onSearch && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={searchPlaceholder} className="h-10 pl-9" />
            </div>
          )}
          {filters}
        </div>
      )}
      <div className="flex-1 overflow-y-auto">{list}</div>
    </div>
    <div className="rounded-xl border border-border bg-card p-6">{detail ?? emptyDetail}</div>
  </div>
);
export default ListDetailLayout;

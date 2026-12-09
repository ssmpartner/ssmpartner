import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useAdminBadges() {
  const inquiries = useQuery({
    queryKey: ["admin_badge_new_inquiries"],
    queryFn: async () => {
      const { count } = await supabase.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "new");
      return count ?? 0;
    },
    refetchInterval: 60 * 1000,
  });
  const gsc = useQuery({
    queryKey: ["gsc_open_issues_count"],
    queryFn: async () => {
      const { count } = await supabase.from("gsc_monitor_issues").select("id", { count: "exact", head: true })
        .is("resolved_at", null).eq("acknowledged", false);
      return count ?? 0;
    },
    refetchInterval: 5 * 60 * 1000,
  });
  return { inquiries: inquiries.data ?? 0, gsc: gsc.data ?? 0 };
}

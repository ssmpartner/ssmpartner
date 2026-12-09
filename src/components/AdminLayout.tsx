import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  Home, Inbox, FileText, Building2, Briefcase, Bot, Newspaper, Calendar, BookOpen, Users,
  FolderOpen, BarChart3, Settings, PanelLeftClose, PanelLeft, Search, ExternalLink, ArrowLeftRight,
  Bell, ChevronDown, ChevronRight, User, LogOut,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ADMIN_NAV, ADMIN_SETTINGS_ITEM, AdminNavItem, adminPageTitle, isNavActive } from "@/lib/adminRoutes";
import { useAdminBadges } from "@/hooks/useAdminBadges";
import CommandPalette from "@/components/admin/CommandPalette";
import logoWhite from "@/assets/SSM_logo-white.png";

const ICONS: Record<string, React.ElementType> = {
  home: Home, inbox: Inbox, file: FileText, building: Building2, briefcase: Briefcase, bot: Bot,
  news: Newspaper, calendar: Calendar, book: BookOpen, users: Users, folder: FolderOpen,
  chart: BarChart3, settings: Settings,
};

const ROLE_LABELS: Record<string, string> = { superadmin: "Superadmin", admin: "Admin", editor: "Redaktion", teamleiter: "Teamleiter", finanzcoach: "Finanzcoach" };

function NavItem({ item, pathname, collapsed, badge }: { item: AdminNavItem; pathname: string; collapsed: boolean; badge?: number }) {
  const Icon = ICONS[item.icon] ?? FileText;
  const active = isNavActive(item, pathname);
  const link = (
    <Link to={item.to} aria-current={active ? "page" : undefined}
      className={`relative flex min-h-[40px] items-center gap-3 rounded-lg px-3 text-sm transition-colors ${collapsed ? "justify-center" : ""} ${
        active ? "bg-white/[0.08] text-white font-semibold" : "text-white/75 hover:bg-white/[0.05] hover:text-white"}`}>
      {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#B3B69C]" />}
      <Icon className="h-[18px] w-[18px] shrink-0" />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!!badge && (
        <span className={`rounded-full bg-[#B3B69C] text-[11px] font-semibold text-[#324642] ${collapsed ? "absolute right-1 top-1 h-4 min-w-4 px-1 leading-4 text-center" : "px-2 py-0.5"}`}>{badge}</span>
      )}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip delayDuration={0}>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  );
}

const AdminLayout = () => {
  const { signOut, user, profile, role } = useAuth();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const badges = useAdminBadges();

  // Admin-only theme, also reaches dialogs/popovers rendered into <body>.
  useEffect(() => {
    document.body.classList.add("admin-theme");
    return () => document.body.classList.remove("admin-theme");
  }, []);

  const displayName = profile?.display_name || user?.email?.split("@")[0] || "Admin";
  const initials = displayName.split(/[\s.@]+/).filter(Boolean).map((w) => w[0]).join("").toUpperCase().slice(0, 2);
  const title = adminPageTitle(pathname);
  const badgeFor = (i: AdminNavItem) => (i.badge === "inquiries" ? badges.inquiries : i.badge === "gsc" ? badges.gsc : 0);
  const topBtn = "inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-foreground hover:bg-[hsl(var(--admin-hover))] transition-colors";

  return (
    <TooltipProvider>
      <div className="admin-theme min-h-screen bg-background text-foreground">
        <aside className={`fixed inset-y-0 left-0 z-30 flex flex-col bg-[#324642] transition-all duration-300 ${collapsed ? "w-[68px]" : "w-[264px]"}`}>
          <Link to="/admin" className={`flex h-16 shrink-0 items-center gap-3 border-b border-white/10 ${collapsed ? "justify-center px-2" : "px-5"}`}>
            <img src={logoWhite} alt="SSM" className={`${collapsed ? "h-6" : "h-7"} w-auto object-contain`} />
            {!collapsed && <span className="text-sm font-semibold tracking-wide text-[#B3B69C]">CMS</span>}
          </Link>
          <nav className="flex-1 space-y-5 overflow-y-auto p-3">
            {ADMIN_NAV.map((g, gi) => (
              <div key={gi} className="space-y-0.5">
                {g.title && !collapsed && <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#B3B69C]">{g.title}</p>}
                {g.title && collapsed && <div className="mx-3 mb-1 border-t border-white/10" />}
                {g.items.map((i) => <NavItem key={i.to} item={i} pathname={pathname} collapsed={collapsed} badge={badgeFor(i)} />)}
              </div>
            ))}
          </nav>
          <div className="space-y-0.5 border-t border-white/10 p-3">
            <NavItem item={ADMIN_SETTINGS_ITEM} pathname={pathname.startsWith("/admin/settings") ? "/admin/einstellungen" : pathname} collapsed={collapsed} />
            <button onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? "Menü ausklappen" : "Menü einklappen"}
              className="flex min-h-[40px] w-full items-center justify-center rounded-lg text-white/60 hover:bg-white/[0.05] hover:text-white">
              {collapsed ? <PanelLeft className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </aside>

        <div className={`transition-all duration-300 ${collapsed ? "pl-[68px]" : "pl-[264px]"}`}>
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-card px-6">
            <nav aria-label="Pfad" className="flex min-w-0 items-center gap-1.5 text-sm">
              <Link to="/admin" className="text-muted-foreground hover:text-foreground">CMS</Link>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
              <span className="truncate font-semibold text-foreground">{title}</span>
            </nav>
            <div className="flex items-center gap-2">
              <button onClick={() => setPaletteOpen(true)} className={`${topBtn} min-w-[280px] justify-between text-muted-foreground hidden lg:inline-flex`}>
                <span className="flex items-center gap-2"><Search className="h-4 w-4" />Suchen: Personen, Seiten, News …</span>
                <kbd className="rounded border border-border bg-background px-1.5 text-[11px]">Ctrl K</kbd>
              </button>
              <button onClick={() => setPaletteOpen(true)} className={`${topBtn} lg:hidden`} aria-label="Suchen"><Search className="h-4 w-4" /></button>
              <a href="/" target="_blank" rel="noopener noreferrer" className={topBtn}><ExternalLink className="h-4 w-4" /><span className="hidden md:inline">Website</span></a>
              <Link to="/portal" className={topBtn}><ArrowLeftRight className="h-4 w-4" /><span className="hidden md:inline">Portal</span></Link>
              <Link to="/admin/postfach" className={`${topBtn} relative w-10 justify-center px-0`} aria-label="Neue Anfragen">
                <Bell className="h-4 w-4" />
                {!!badges.inquiries && <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#B3B69C] px-1 text-center text-[11px] font-semibold leading-[18px] text-[#324642]">{badges.inquiries}</span>}
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex h-10 items-center gap-2 rounded-lg px-2 hover:bg-[hsl(var(--admin-hover))] outline-none">
                    <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#324642] text-xs font-semibold text-white">
                      {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" /> : initials}
                    </span>
                    <span className="hidden text-left sm:block">
                      <span className="block max-w-[140px] truncate text-sm font-semibold leading-tight">{displayName}</span>
                      <span className="block text-xs text-muted-foreground">{role ? ROLE_LABELS[role] ?? role : ""}</span>
                    </span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem asChild><Link to="/admin/settings/account"><User className="mr-2 h-4 w-4" />Mein Konto</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/admin/einstellungen"><Settings className="mr-2 h-4 w-4" />Einstellungen</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={signOut}><LogOut className="mr-2 h-4 w-4" />Abmelden</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className={/^\/admin\/dokumente\/organigramm\/[^/]+$/.test(pathname) ? "" : "p-8"}>
            {(pathname.startsWith("/admin/settings/") || ["/admin/entra-sso", "/admin/chat-widget", "/admin/consultation-widget"].includes(pathname)) && (
              <Link to="/admin/einstellungen" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">← Zurück zu Einstellungen</Link>
            )}
            <Outlet />
          </main>
        </div>
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      </div>
    </TooltipProvider>
  );
};

export default AdminLayout;

import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Sun,
  Moon,
  FileText,
  Target,
  Settings,
  Database,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Trophy,
  Layers,
  Megaphone,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { useActivityLog } from "@/contexts/ActivityLogContext";
import { useAuth } from "@/contexts/AuthContext";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

// Gradientes/realces harmonizados na paleta da marca (lime → teal).
// O item ativo recebe lime (cor de ação); o resto fica na família teal.
const navItems = [
  { icon: LayoutDashboard, label: "Dashboard",      path: "/",              gradient: "from-brand-lime to-brand-lime-dark", glow: "shadow-brand-lime/30" },
  { icon: Megaphone,       label: "Marketing",      path: "/marketing",     gradient: "from-brand-lime to-brand-lime-dark", glow: "shadow-brand-lime/30" },
  // { icon: FileText,        label: "Resumo",         path: "/resumo",        gradient: "from-emerald-400 to-teal-500",  glow: "shadow-emerald-500/30" },
  { icon: Target,          label: "Metas",          path: "/metas",         gradient: "from-brand-lime to-brand-lime-dark", glow: "shadow-brand-lime/30" },
  { icon: Trophy,          label: "Rank",           path: "/rank",          gradient: "from-brand-lime to-brand-lime-dark", glow: "shadow-brand-lime/30" },
  { icon: ClipboardList,   label: "Plan. Comercial", path: "/planejamento",  gradient: "from-brand-lime to-brand-lime-dark", glow: "shadow-brand-lime/30" },
  { icon: Layers,          label: "Expedições",     path: "/expedicoes",    gradient: "from-brand-lime to-brand-lime-dark", glow: "shadow-brand-lime/30" },
  { icon: Settings,        label: "Configurações",  path: "/configuracoes", gradient: "from-brand-lime to-brand-lime-dark", glow: "shadow-brand-lime/30" },
];

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  const navigate = useNavigate();
  const location = useLocation();
  const { unreadCount } = useActivityLog();
  const { profile, signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
    navigate("/login");
  }

  return (
    <>
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 flex h-screen flex-col transition-all duration-300",
          "bg-card/60 backdrop-blur-2xl border-r border-border/10",
          collapsed ? "w-16" : "w-56"
        )}
      >
        {/* Logo da marca */}
        <div className="flex h-16 items-center justify-between px-4">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-brand-teal ring-1 ring-brand-lime/30 shadow-lg shadow-brand-lime/15">
                <img src="/Logo-circular.png" alt="Se Tu For, Eu Vou! Viagens" className="h-full w-full object-cover" />
              </div>
              <div className="leading-none">
                <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
                  Se Tu For
                </span>
                <p className="text-[8.5px] font-bold uppercase tracking-[0.22em] text-brand-lime -mt-0.5">Eu Vou! Viagens</p>
              </div>
            </div>
          )}
          {collapsed && (
            <div className="mx-auto flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-brand-teal ring-1 ring-brand-lime/30 shadow-lg shadow-brand-lime/15">
              <img src="/Logo-circular.png" alt="Se Tu For, Eu Vou! Viagens" className="h-full w-full object-cover" />
            </div>
          )}
        </div>

        {/* Toggle */}
        <div className="px-3 mb-1">
          <button
            onClick={onToggle}
            className="flex w-full items-center justify-center rounded-lg p-1.5 text-muted-foreground/40 hover:bg-accent/30 hover:text-foreground transition-all"
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Divider */}
        <div className="mx-4 h-px bg-gradient-to-r from-transparent via-border/40 to-transparent" />

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 px-2 pt-3">
          {navItems.map((item) => {
            const isActive = item.path === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.path);
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.path)}
                className={cn(
                  "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300",
                  isActive
                    ? "text-foreground bg-accent/40"
                    : "text-muted-foreground/60 hover:bg-accent/20 hover:text-foreground"
                )}
              >
                {/* Active indicator line */}
                {isActive && (
                  <div className="absolute left-0 top-[20%] bottom-[20%] w-[3px] rounded-r-full bg-gradient-to-b from-brand-lime to-brand-lime-dark" style={{ boxShadow: "0 0 12px hsl(74 83% 67% / 0.5)" }} />
                )}
                <div className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-300",
                  isActive
                    ? `bg-gradient-to-br ${item.gradient} shadow-md ${item.glow}`
                    : "bg-accent/30 group-hover:bg-accent/50"
                )}>
                  <item.icon className={cn("h-3.5 w-3.5", isActive ? "text-brand-teal" : "text-muted-foreground/70 group-hover:text-foreground")} />
                </div>
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}

          {/* Divider */}
          <div className="!mt-3 mx-2 h-px bg-gradient-to-r from-transparent via-border/40 to-transparent" />

          {/* Toggle de tema */}
          <button
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground/60 transition-all hover:bg-accent/20 hover:text-foreground"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/30">
              {isDark
                ? <Sun className="h-3.5 w-3.5 text-amber-400" />
                : <Moon className="h-3.5 w-3.5 text-brand-teal-soft" />
              }
            </div>
            {!collapsed && <span>{isDark ? "Modo Claro" : "Modo Escuro"}</span>}
          </button>

          {/* Dados Recebidos */}
          <button
            onClick={() => navigate("/dados-recebidos")}
            className={cn(
              "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300",
              location.pathname === "/dados-recebidos"
                ? "text-foreground bg-accent/40"
                : "text-muted-foreground/60 hover:bg-accent/20 hover:text-foreground"
            )}
          >
            {location.pathname === "/dados-recebidos" && (
              <div className="absolute left-0 top-[20%] bottom-[20%] w-[3px] rounded-r-full bg-gradient-to-b from-brand-lime to-brand-lime-dark" style={{ boxShadow: "0 0 12px hsl(74 83% 67% / 0.5)" }} />
            )}
            <div className={cn(
              "relative flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-300",
              location.pathname === "/dados-recebidos"
                ? "bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-md shadow-brand-lime/30"
                : "bg-accent/30 group-hover:bg-accent/50"
            )}>
              <Database className={cn("h-3.5 w-3.5", location.pathname === "/dados-recebidos" ? "text-brand-teal" : "text-muted-foreground/70 group-hover:text-foreground")} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[7px] font-bold text-white ring-2 ring-card shadow-lg shadow-red-500/30">
                  {unreadCount > 99 ? "+" : unreadCount}
                </span>
              )}
            </div>
            {!collapsed && (
              <span className="flex flex-1 items-center justify-between">
                Dados Recebidos
                {unreadCount > 0 && (
                  <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] text-red-400 font-bold tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </span>
            )}
          </button>
        </nav>

        {/* User */}
        <div className="p-3">
          <div className="mx-2 mb-3 h-px bg-gradient-to-r from-transparent via-border/40 to-transparent" />
          {!collapsed && (
            <div className="mb-3 flex items-center gap-2.5 px-1">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-lime/25 to-brand-teal-soft/25 ring-1 ring-brand-lime/25">
                <span className="text-xs font-bold text-brand-lime">
                  {(profile?.nome || profile?.email || "U").charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {profile?.nome || profile?.email || "—"}
                </p>
              </div>
            </div>
          )}
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground/40 hover:bg-red-500/8 hover:text-red-400 transition-all"
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && <span>Sair</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

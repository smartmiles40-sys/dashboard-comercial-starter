import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Sun,
  Moon,
  Target,
  Settings,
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
import { useAuth } from "@/contexts/AuthContext";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

// Itens de navegação. Adicione/remova conforme as páginas do seu dashboard.
// `path` casa com as rotas definidas em src/App.tsx.
const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: Megaphone, label: "Marketing", path: "/marketing" },
  { icon: Target, label: "Metas", path: "/metas" },
  { icon: Trophy, label: "Rank", path: "/rank" },
  { icon: ClipboardList, label: "Planejamento", path: "/planejamento" },
  { icon: Layers, label: "Expedições", path: "/expedicoes" },
  { icon: Settings, label: "Configurações", path: "/configuracoes" },
];

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
    navigate("/login");
  }

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col transition-all duration-300",
        "bg-card/60 backdrop-blur-2xl border-r border-border/10",
        collapsed ? "w-16" : "w-56",
      )}
    >
      {/* Marca — troque pelo logo/nome da sua empresa */}
      <div className="flex h-16 items-center gap-2.5 px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-lg shadow-brand-lime/25">
          <LayoutDashboard className="h-5 w-5 text-brand-teal" />
        </div>
        {!collapsed && (
          <div className="leading-none">
            <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
              Dashboard
            </span>
            <p className="-mt-0.5 text-[8.5px] font-bold uppercase tracking-[0.22em] text-brand-lime">
              Comercial
            </p>
          </div>
        )}
      </div>

      {/* Toggle recolher */}
      <div className="mb-1 px-3">
        <button
          onClick={onToggle}
          className="flex w-full items-center justify-center rounded-lg p-1.5 text-muted-foreground/40 transition-all hover:bg-accent/30 hover:text-foreground"
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </div>

      <div className="mx-4 h-px bg-gradient-to-r from-transparent via-border/40 to-transparent" />

      {/* Navegação */}
      <nav className="flex-1 space-y-0.5 px-2 pt-3">
        {navItems.map((item) => {
          const isActive =
            item.path === "/" ? location.pathname === "/" : location.pathname.startsWith(item.path);
          return (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={cn(
                "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300",
                isActive
                  ? "bg-accent/40 text-foreground"
                  : "text-muted-foreground/60 hover:bg-accent/20 hover:text-foreground",
              )}
            >
              {isActive && (
                <div
                  className="absolute left-0 top-[20%] bottom-[20%] w-[3px] rounded-r-full bg-gradient-to-b from-brand-lime to-brand-lime-dark"
                  style={{ boxShadow: "0 0 12px hsl(74 83% 67% / 0.5)" }}
                />
              )}
              <div
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-300",
                  isActive
                    ? "bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-md shadow-brand-lime/30"
                    : "bg-accent/30 group-hover:bg-accent/50",
                )}
              >
                <item.icon
                  className={cn(
                    "h-3.5 w-3.5",
                    isActive ? "text-brand-teal" : "text-muted-foreground/70 group-hover:text-foreground",
                  )}
                />
              </div>
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}

        <div className="!mt-3 mx-2 h-px bg-gradient-to-r from-transparent via-border/40 to-transparent" />

        {/* Tema claro/escuro */}
        <button
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground/60 transition-all hover:bg-accent/20 hover:text-foreground"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/30">
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-brand-teal-soft" />
            )}
          </div>
          {!collapsed && <span>{isDark ? "Modo Claro" : "Modo Escuro"}</span>}
        </button>
      </nav>

      {/* Usuário + sair */}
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
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground/40 transition-all hover:bg-red-500/8 hover:text-red-400"
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sair</span>}
        </button>
      </div>
    </aside>
  );
}

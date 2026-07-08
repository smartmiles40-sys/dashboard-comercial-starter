import { useState, useEffect } from "react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import { Settings, User, Palette, Bell, Database, Save, Check, Shield, ShieldOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { TeamMembersSection } from "@/components/dashboard/TeamMembersSection";
import { PageHeader } from "@/components/dashboard/PageHeader";

// ─── tipos ────────────────────────────────────────────────────────────────────

interface AppConfig {
  nomeUsuario: string;
  emailUsuario: string;
  cargoUsuario: string;
  periodoDefault: string;
  notifNovoLead: boolean;
  notifVenda: boolean;
  notifNoShow: boolean;
  compacto: boolean;
}

const DEFAULT_CONFIG: AppConfig = {
  nomeUsuario: "",
  emailUsuario: "",
  cargoUsuario: "Admin",
  periodoDefault: "mes-atual",
  notifNovoLead: true,
  notifVenda: true,
  notifNoShow: false,
  compacto: false,
};

function loadConfig(): AppConfig {
  try {
    const raw = localStorage.getItem("app_config");
    return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

function saveConfig(cfg: AppConfig) {
  try {
    localStorage.setItem("app_config", JSON.stringify(cfg));
  } catch {}
}

// ─── sub-componentes ──────────────────────────────────────────────────────────

function Section({ title, icon: Icon, children }: { title: string; icon: typeof Settings; children: React.ReactNode }) {
  return (
    <Card className="border-border/10 bg-card/60 backdrop-blur-xl rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-foreground">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between">
      <span className="text-sm text-foreground">{label}</span>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
          checked ? "bg-primary" : "bg-accent"
        )}
      >
        <span
          className={cn(
            "inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-4" : "translate-x-1"
          )}
        />
      </button>
    </label>
  );
}

// ─── página principal ─────────────────────────────────────────────────────────

export default function Configuracoes() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { theme, setTheme } = useTheme();
  const [cfg, setCfg] = useState<AppConfig>(loadConfig);
  const [saved, setSaved] = useState(false);

  function update<K extends keyof AppConfig>(key: K, value: AppConfig[K]) {
    setCfg((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  function handleSave() {
    saveConfig(cfg);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <main className={cn("flex-1 transition-all duration-300 p-5 md:p-6 space-y-5 overflow-x-hidden max-w-4xl", sidebarCollapsed ? "ml-16" : "ml-56")}>

        {/* Header */}
        <PageHeader icon={Settings} eyebrow="Preferências" title="Configurações">
          <button
            onClick={handleSave}
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all shadow-lg",
              saved
                ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-emerald-500/20"
                : "bg-gradient-to-r from-brand-lime to-brand-lime-dark text-brand-teal shadow-brand-lime/25 hover:brightness-105"
            )}
          >
            {saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {saved ? "Salvo!" : "Salvar"}
          </button>
        </PageHeader>

        {/* Perfil */}
        <Section title="Perfil" icon={User}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nome">
              <input
                type="text"
                value={cfg.nomeUsuario}
                onChange={(e) => update("nomeUsuario", e.target.value)}
                placeholder="Seu nome"
                className="rounded-xl border border-border/30 bg-background/50 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              />
            </Field>
            <Field label="E-mail">
              <input
                type="email"
                value={cfg.emailUsuario}
                onChange={(e) => update("emailUsuario", e.target.value)}
                placeholder="email@empresa.com"
                className="rounded-xl border border-border/30 bg-background/50 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              />
            </Field>
            <Field label="Cargo">
              <select
                value={cfg.cargoUsuario}
                onChange={(e) => update("cargoUsuario", e.target.value)}
                className="rounded-xl border border-border/30 bg-background/50 px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              >
                <option value="Admin">Admin</option>
                <option value="Gestor">Gestor</option>
                <option value="Vendedor">Vendedor</option>
                <option value="SDR">SDR</option>
                <option value="Marketing">Marketing</option>
              </select>
            </Field>
          </div>
        </Section>

        {/* Aparência */}
        <Section title="Aparência" icon={Palette}>
          <Field label="Tema" hint="Altera o esquema de cores do dashboard">
            <div className="flex gap-2">
              {(["dark", "light"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-4 py-2 text-sm transition-colors",
                    theme === t
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-border/50 text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {t === "dark" ? "Escuro" : "Claro"}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Modo Compacto" hint="Reduz espaçamentos para caber mais informação na tela">
            <Toggle
              checked={cfg.compacto}
              onChange={(v) => update("compacto", v)}
              label="Ativar modo compacto"
            />
          </Field>
        </Section>

        {/* Dashboard */}
        <Section title="Dashboard" icon={Database}>
          <Field label="Período padrão ao abrir" hint="Define qual período é carregado ao acessar o dashboard">
            <select
              value={cfg.periodoDefault}
              onChange={(e) => update("periodoDefault", e.target.value)}
              className="rounded-xl border border-border/30 bg-background/50 px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all max-w-xs"
            >
              <option value="mes-atual">Mês atual</option>
              <option value="mes-anterior">Mês anterior</option>
              <option value="tudo">Todo período</option>
            </select>
          </Field>
        </Section>

        {/* Membros da Equipe — controla quem aparece e conta no dashboard */}
        <TeamMembersSection />

        {/* Notificações */}
        <Section title="Notificações em Tempo Real" icon={Bell}>
          <p className="text-xs text-muted-foreground -mt-1">
            Controla quais eventos aparecem no badge de "Dados Recebidos" na sidebar.
          </p>
          <div className="space-y-3">
            <Toggle
              checked={cfg.notifNovoLead}
              onChange={(v) => update("notifNovoLead", v)}
              label="Novo lead inserido"
            />
            <Toggle
              checked={cfg.notifVenda}
              onChange={(v) => update("notifVenda", v)}
              label="Venda aprovada"
            />
          </div>
        </Section>

        {/* Gestão de Usuários — apenas Admin */}
        <GestaoUsuarios />

      </main>
    </div>
  );
}

// ─── Gestão de Usuários (Admin only) ─────────────────────────────────────────

interface PerfilUsuario {
  id: string;
  nome: string | null;
  email: string | null;
  role: "admin" | "membro";
}

function GestaoUsuarios() {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState<PerfilUsuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState<string | null>(null);

  async function carregar() {
    setLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("id, nome, email, role")
      .order("created_at", { ascending: true });
    setUsuarios((data as PerfilUsuario[]) ?? []);
    setLoading(false);
  }

  useEffect(() => { carregar(); }, []);

  async function alterarRole(id: string, novoRole: "admin" | "membro") {
    setSalvando(id);
    await supabase.from("profiles").update({ role: novoRole }).eq("id", id);
    setUsuarios((prev) => prev.map((u) => u.id === id ? { ...u, role: novoRole } : u));
    setSalvando(null);
  }

  return (
    <Card className="border-border/10 bg-card/60 backdrop-blur-xl rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
          <Shield className="h-4 w-4 text-primary" />
          Gestão de Usuários
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <p className="px-5 py-4 text-xs text-muted-foreground">Carregando usuários…</p>
        ) : (
          <div className="divide-y divide-border/20">
            {usuarios.map((u) => (
              <div key={u.id} className="flex items-center justify-between px-5 py-3 gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {u.nome || "Sem nome"}
                    {u.id === user?.id && <span className="ml-2 text-[10px] text-muted-foreground">(você)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn(
                    "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                    u.role === "admin"
                      ? "bg-primary/15 text-primary"
                      : "bg-accent text-muted-foreground"
                  )}>
                    {u.role}
                  </span>
                  {u.id !== user?.id && (
                    <button
                      onClick={() => alterarRole(u.id, u.role === "admin" ? "membro" : "admin")}
                      disabled={salvando === u.id}
                      className={cn(
                        "flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors",
                        u.role === "admin"
                          ? "bg-destructive/10 text-destructive hover:bg-destructive/20"
                          : "bg-primary/10 text-primary hover:bg-primary/20"
                      )}
                    >
                      {u.role === "admin"
                        ? <><ShieldOff className="h-3 w-3" /> Rebaixar</>
                        : <><Shield className="h-3 w-3" /> Promover</>}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

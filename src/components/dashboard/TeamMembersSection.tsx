import { useState, useMemo, useRef } from "react";
import { useTeamMembers, type MemberRole } from "@/hooks/useTeamMembers";
import { resizeImageToBlob } from "@/lib/imageResize";
import { MemberAvatar } from "@/components/dashboard/MemberAvatar";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Search, CheckCircle2, XCircle, Award, UserCheck, Camera, Trash2 } from "lucide-react";

function fmtUltimaAtividade(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" }).format(d);
}

function diasAtras(iso: string | null): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24));
}

export function TeamMembersSection() {
  const { members, isLoading, setAprovado, setAvatar } = useTeamMembers();
  const [q, setQ] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | MemberRole>("todos");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "aprovados" | "reprovados">("todos");
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [uploadingNome, setUploadingNome] = useState<string | null>(null);
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  async function handlePickFile(nome: string, file: File | null | undefined) {
    if (!file) return;
    setUploadingNome(nome);
    try {
      const blob = await resizeImageToBlob(file, { size: 200, quality: 0.78 });
      await setAvatar(nome, blob);
    } catch (err) {
      alert("Erro ao subir imagem: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setUploadingNome(null);
    }
  }

  async function handleRemoveAvatar(nome: string) {
    if (!confirm(`Remover a foto de ${nome}?`)) return;
    setUploadingNome(nome);
    try { await setAvatar(nome, null); } finally { setUploadingNome(null); }
  }

  const filtered = useMemo(() => {
    return members.filter((m) => {
      if (filtroTipo !== "todos" && m.tipo !== filtroTipo) return false;
      if (filtroStatus === "aprovados" && !m.aprovado) return false;
      if (filtroStatus === "reprovados" && m.aprovado) return false;
      if (q.trim() && !m.nome.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [members, q, filtroTipo, filtroStatus]);

  const totalAprovados = members.filter((m) => m.aprovado).length;
  const totalReprovados = members.length - totalAprovados;

  async function handleToggle(tipo: MemberRole, nome: string, aprovado: boolean) {
    const id = `${tipo}-${nome}`;
    setSalvandoId(id);
    try {
      await setAprovado(tipo, nome, aprovado);
    } finally {
      setSalvandoId(null);
    }
  }

  return (
    <Card className="border-border/10 bg-card/60 backdrop-blur-xl rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/70">
          <Users className="h-4 w-4 text-primary" />
          Membros da Equipe
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground -mt-1">
          Closers e SDRs descobertos automaticamente dos negócios. <b>Apenas membros aprovados aparecem e contam no dashboard, no Rank e nas Metas.</b>
          {" "}Default: todos aprovados. Desaprove quem foi demitido pra ele sair de tudo.
        </p>

        {/* Stats + Filtros */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-[11px] font-bold text-emerald-300">{totalAprovados}</span>
            <span className="text-[10px] text-muted-foreground/70">aprovados</span>
          </div>
          {totalReprovados > 0 && (
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/5 px-3 py-1.5">
              <XCircle className="h-3.5 w-3.5 text-rose-400" />
              <span className="text-[11px] font-bold text-rose-300">{totalReprovados}</span>
              <span className="text-[10px] text-muted-foreground/70">reprovados</span>
            </div>
          )}

          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground/50" />
              <input
                type="text" value={q} onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar..."
                className="rounded-xl border border-border/30 bg-background/50 pl-7 pr-3 py-1.5 text-xs text-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              />
            </div>
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value as "todos" | MemberRole)}
              className="rounded-xl border border-border/30 bg-background/50 px-2 py-1.5 text-xs text-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="todos">Todos os tipos</option>
              <option value="closer">Closers</option>
              <option value="sdr">SDRs</option>
            </select>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value as "todos" | "aprovados" | "reprovados")}
              className="rounded-xl border border-border/30 bg-background/50 px-2 py-1.5 text-xs text-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="todos">Aprovados + Reprovados</option>
              <option value="aprovados">Só aprovados</option>
              <option value="reprovados">Só reprovados</option>
            </select>
          </div>
        </div>

        {/* Tabela */}
        {isLoading ? (
          <p className="py-6 text-center text-xs text-muted-foreground/60">Carregando membros…</p>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground/60">Nenhum membro encontrado</p>
        ) : (
          <div className="rounded-xl border border-border/15 overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/20 bg-accent/10">
                  <th className="px-3 py-2 text-left font-bold uppercase tracking-widest text-[9px] text-muted-foreground/70">Membro</th>
                  <th className="px-3 py-2 text-left font-bold uppercase tracking-widest text-[9px] text-muted-foreground/70">Tipo</th>
                  <th className="px-3 py-2 text-right font-bold uppercase tracking-widest text-[9px] text-muted-foreground/70">Negócios</th>
                  <th className="px-3 py-2 text-right font-bold uppercase tracking-widest text-[9px] text-muted-foreground/70">Última atividade</th>
                  <th className="px-3 py-2 text-right font-bold uppercase tracking-widest text-[9px] text-muted-foreground/70">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => {
                  const id = `${m.tipo}-${m.nome}`;
                  const dias = diasAtras(m.ultimaAtividade);
                  const inativo = dias != null && dias > 60;
                  return (
                    <tr key={id} className={cn(
                      "border-b border-border/10 last:border-0 transition-colors",
                      m.aprovado ? "hover:bg-accent/10" : "bg-rose-500/5 hover:bg-rose-500/10"
                    )}>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2.5">
                          {/* Avatar — clicável pra trocar foto, hover mostra ícone de câmera */}
                          <div className="group/avatar relative shrink-0">
                            <MemberAvatar
                              nome={m.nome}
                              size={32}
                              fallbackBg={m.tipo === "closer"
                                ? "linear-gradient(135deg,#34d399,#10b981)"
                                : "linear-gradient(135deg,#6366f1,#3b82f6)"}
                              className={cn(uploadingNome === m.nome && "animate-pulse", !m.aprovado && "opacity-40")}
                            />
                            <input
                              ref={(el) => { fileInputs.current[m.nome] = el; }}
                              type="file" accept="image/*" className="hidden"
                              onChange={(e) => handlePickFile(m.nome, e.target.files?.[0])}
                            />
                            <button
                              onClick={() => fileInputs.current[m.nome]?.click()}
                              title="Trocar foto"
                              className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover/avatar:opacity-100 transition-opacity"
                            >
                              <Camera className="h-3.5 w-3.5 text-white" />
                            </button>
                            {m.avatar && (
                              <button
                                onClick={() => handleRemoveAvatar(m.nome)}
                                title="Remover foto"
                                className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-white opacity-0 group-hover/avatar:opacity-100 transition-opacity ring-2 ring-card"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                              </button>
                            )}
                          </div>
                          <span className={cn("font-semibold", m.aprovado ? "text-foreground" : "text-muted-foreground/60 line-through")}>
                            {m.nome}
                          </span>
                          {inativo && m.aprovado && (
                            <span title={`${dias} dias sem atividade`}
                              className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-widest text-amber-400">
                              inativo
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                          m.tipo === "closer"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-blue-500/15 text-blue-300"
                        )}>
                          {m.tipo === "closer" ? <Award className="h-2.5 w-2.5" /> : <UserCheck className="h-2.5 w-2.5" />}
                          {m.tipo === "closer" ? "Closer" : "SDR"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted-foreground/80">
                        {m.totalNegocios}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted-foreground/70">
                        {fmtUltimaAtividade(m.ultimaAtividade)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          role="switch"
                          aria-checked={m.aprovado}
                          onClick={() => handleToggle(m.tipo, m.nome, !m.aprovado)}
                          disabled={salvandoId === id}
                          className={cn(
                            "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-all",
                            m.aprovado ? "bg-emerald-500" : "bg-rose-500/40",
                            salvandoId === id && "opacity-50 cursor-not-allowed"
                          )}>
                          <span className={cn(
                            "inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform",
                            m.aprovado ? "translate-x-4" : "translate-x-1"
                          )} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

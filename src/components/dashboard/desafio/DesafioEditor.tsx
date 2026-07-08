import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  type Desafio, CLOSER_METRICAS, SDR_METRICAS,
  writeDesafio, deleteDesafio, useInvalidateDesafios, emptyDesafio,
} from "@/hooks/useDesafios";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { cn } from "@/lib/utils";
import { Save, Trash2, X, Award, Users, UserPlus } from "lucide-react";

interface Props {
  desafio: Desafio | null;        // null = criando novo
  open: boolean;
  onOpenChange: (open: boolean) => void;
  periodo: string;                // YYYY-MM do mês ao qual o desafio pertence
}

const EMOJIS = ["🏆", "🥇", "💰", "🚀", "🔥", "⚡", "💎", "👑", "⭐", "🎯", "💪", "🦾"];
const CORES = ["#fbbf24", "#f97316", "#ef4444", "#ec4899", "#a855f7", "#3b82f6", "#10b981", "#22d3ee"];

function parseInput(v: string): number {
  const n = parseFloat(v.replace(/[R$\s%]/g, "").replace(/\./g, "").replace(",", "."));
  return isNaN(n) ? 0 : n;
}

export function DesafioEditor({ desafio, open, onOpenChange, periodo }: Props) {
  const isNovo = !desafio;
  const [draft, setDraft] = useState<Desafio>(desafio ?? emptyDesafio(periodo));
  const [salvando, setSalvando] = useState(false);
  const invalidate = useInvalidateDesafios();
  const { members } = useTeamMembers();

  // Lista de candidatos pra Party (do tipo do alvo, só aprovados)
  const candidatos = useMemo(() => {
    return members
      .filter((m) => m.tipo === draft.alvo && m.aprovado)
      .map((m) => m.nome);
  }, [members, draft.alvo]);

  function toggleParticipante(nome: string) {
    setDraft((p) => {
      const atual = p.participantes ?? [];
      const next = atual.includes(nome) ? atual.filter((n) => n !== nome) : [...atual, nome];
      return { ...p, participantes: next };
    });
  }
  function selecionarTodos() {
    setDraft((p) => ({ ...p, participantes: [...candidatos] }));
  }
  function limparParticipantes() {
    setDraft((p) => ({ ...p, participantes: [] }));
  }

  useEffect(() => {
    if (open) setDraft(desafio ?? emptyDesafio(periodo));
  }, [open, desafio, periodo]);

  const metricas = draft.alvo === "closer" ? CLOSER_METRICAS : SDR_METRICAS;
  const metricaAtual = metricas.find((m) => m.key === draft.metrica) ?? metricas[0];

  // Se mudar alvo, garante que a métrica é compatível e remove participantes incompatíveis
  useEffect(() => {
    if (!metricas.find((m) => m.key === draft.metrica)) {
      setDraft((p) => ({ ...p, metrica: metricas[0].key }));
    }
  }, [draft.alvo, draft.metrica, metricas]);

  useEffect(() => {
    setDraft((p) => {
      if (!p.participantes || p.participantes.length === 0) return p;
      const validos = new Set(candidatos);
      const filtrado = p.participantes.filter((n) => validos.has(n));
      if (filtrado.length === p.participantes.length) return p;
      return { ...p, participantes: filtrado };
    });
  }, [candidatos]);

  async function handleSave() {
    if (!draft.titulo.trim()) return;
    setSalvando(true);
    try {
      await writeDesafio(draft, periodo);
      invalidate();
      onOpenChange(false);
    } finally {
      setSalvando(false);
    }
  }

  async function handleDelete() {
    if (isNovo) return;
    if (!confirm("Excluir este desafio?")) return;
    setSalvando(true);
    try {
      await deleteDesafio(draft.id, periodo);
      invalidate();
      onOpenChange(false);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-2xl">{draft.emoji}</span>
            {isNovo ? "Novo Desafio" : "Editar Desafio"}
          </DialogTitle>
          <DialogDescription>
            Defina o alvo, métrica, meta e prêmio. O ranking é calculado dentro do intervalo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Título */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Título do desafio</label>
            <input
              type="text" value={draft.titulo}
              onChange={(e) => setDraft({ ...draft, titulo: e.target.value })}
              placeholder="Ex.: Sprint Setembro - Top Closer"
              className="mt-1 w-full rounded-xl border border-border/30 bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Descrição */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Descrição (opcional)</label>
            <input
              type="text" value={draft.descricao}
              onChange={(e) => setDraft({ ...draft, descricao: e.target.value })}
              placeholder="Bater meta valendo R$ X em premiação"
              className="mt-1 w-full rounded-xl border border-border/30 bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Alvo */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Alvo</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <button
                onClick={() => setDraft({ ...draft, alvo: "closer" })}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors",
                  draft.alvo === "closer"
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-border/20 text-muted-foreground/70 hover:bg-accent/30"
                )}>
                <Award className="h-3.5 w-3.5" /> Closers
              </button>
              <button
                onClick={() => setDraft({ ...draft, alvo: "sdr" })}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors",
                  draft.alvo === "sdr"
                    ? "border-blue-500/40 bg-blue-500/15 text-blue-300"
                    : "border-border/20 text-muted-foreground/70 hover:bg-accent/30"
                )}>
                <Users className="h-3.5 w-3.5" /> SDRs
              </button>
            </div>
          </div>

          {/* Métrica */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Métrica</label>
            <select
              value={draft.metrica}
              onChange={(e) => setDraft({ ...draft, metrica: e.target.value as Desafio["metrica"] })}
              className="mt-1 w-full rounded-xl border border-border/30 bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {metricas.map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </select>
          </div>

          {/* Meta + Prêmio */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">
                Meta a bater {metricaAtual.tipo === "moeda" ? "(R$)" : metricaAtual.tipo === "pct" ? "(%)" : "(qtd)"}
              </label>
              <input
                type="text" value={draft.metaValor === 0 ? "" : String(draft.metaValor)}
                onChange={(e) => setDraft({ ...draft, metaValor: parseInput(e.target.value) })}
                placeholder="0"
                className="mt-1 w-full rounded-xl border border-border/30 bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Prêmio (R$)</label>
              <input
                type="text" value={draft.premio === 0 ? "" : String(draft.premio)}
                onChange={(e) => setDraft({ ...draft, premio: parseInput(e.target.value) })}
                placeholder="0"
                className="mt-1 w-full rounded-xl border border-border/30 bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {/* Datas */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Início</label>
              <input
                type="date" value={draft.inicio}
                onChange={(e) => setDraft({ ...draft, inicio: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border/30 bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Fim</label>
              <input
                type="date" value={draft.fim}
                onChange={(e) => setDraft({ ...draft, fim: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border/30 bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {/* Emoji + Cor */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Emoji</label>
              <div className="mt-1 flex flex-wrap gap-1">
                {EMOJIS.map((e) => (
                  <button key={e} onClick={() => setDraft({ ...draft, emoji: e })}
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg text-base transition-all",
                      draft.emoji === e ? "bg-primary/20 ring-2 ring-primary scale-110" : "bg-accent/30 hover:bg-accent/60"
                    )}>
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">Cor</label>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {CORES.map((c) => (
                  <button key={c} onClick={() => setDraft({ ...draft, cor: c })}
                    className={cn(
                      "h-8 w-8 rounded-lg transition-all",
                      draft.cor === c ? "ring-2 ring-foreground scale-110" : "hover:scale-105"
                    )}
                    style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
          </div>

          {/* Party — quem está participando */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70 flex items-center gap-1">
                <UserPlus className="h-3 w-3" /> Party — quem está fazendo parte
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-muted-foreground/60 tabular-nums">
                  {(draft.participantes?.length ?? 0)}/{candidatos.length}
                </span>
                {(draft.participantes?.length ?? 0) > 0 ? (
                  <button onClick={limparParticipantes}
                    className="rounded-md border border-border/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-muted-foreground/70 hover:bg-accent transition-colors">
                    Limpar
                  </button>
                ) : (
                  <button onClick={selecionarTodos}
                    className="rounded-md border border-border/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-muted-foreground/70 hover:bg-accent transition-colors">
                    Selecionar todos
                  </button>
                )}
              </div>
            </div>
            {candidatos.length === 0 ? (
              <p className="rounded-xl border border-border/15 bg-card/50 px-3 py-2.5 text-[11px] text-muted-foreground/60">
                Nenhum {draft.alvo === "closer" ? "Closer" : "SDR"} aprovado encontrado. Aprove pessoas em Configurações → Membros.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto rounded-xl border border-border/15 bg-card/50 p-2">
                  {candidatos.map((nome) => {
                    const checked = (draft.participantes ?? []).includes(nome);
                    return (
                      <button key={nome} onClick={() => toggleParticipante(nome)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] transition-all",
                          checked
                            ? draft.alvo === "closer"
                              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                              : "border-blue-500/40 bg-blue-500/15 text-blue-200"
                            : "border-border/20 bg-card/60 text-muted-foreground/80 hover:border-border/50 hover:text-foreground"
                        )}>
                        <span className="flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-black text-white"
                          style={{ background: checked ? draft.cor : "transparent", border: checked ? "none" : "1px solid currentColor" }}>
                          {nome.charAt(0).toUpperCase()}
                        </span>
                        {nome}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground/60">
                  {draft.participantes && draft.participantes.length > 0
                    ? "Apenas os selecionados disputam o desafio"
                    : "Sem seleção = todos os qualificados disputam"}
                </p>
              </>
            )}
          </div>

          {/* Ativo */}
          <label className="flex items-center gap-2 cursor-pointer rounded-xl border border-border/15 px-3 py-2.5 hover:bg-accent/20">
            <input type="checkbox" checked={draft.ativo} onChange={(e) => setDraft({ ...draft, ativo: e.target.checked })}
              className="h-4 w-4 cursor-pointer accent-primary" />
            <span className="text-sm font-semibold">Desafio ativo</span>
            <span className="text-[10px] text-muted-foreground/60 ml-auto">Desativa sem excluir</span>
          </label>

          {/* Ações */}
          <div className="flex items-center gap-2 border-t border-border/20 pt-3">
            {!isNovo && (
              <button onClick={handleDelete} disabled={salvando}
                className="flex items-center gap-1.5 rounded-xl border border-destructive/30 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-60">
                <Trash2 className="h-3.5 w-3.5" /> Excluir
              </button>
            )}
            <div className="ml-auto flex gap-2">
              <button onClick={() => onOpenChange(false)} disabled={salvando}
                className="flex items-center gap-1.5 rounded-xl border border-border/20 px-3 py-1.5 text-xs text-muted-foreground/70 hover:bg-accent">
                <X className="h-3.5 w-3.5" /> Cancelar
              </button>
              <button onClick={handleSave} disabled={salvando || !draft.titulo.trim()}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-lg shadow-amber-500/30 hover:opacity-90 disabled:opacity-60 transition-opacity">
                <Save className="h-3.5 w-3.5" /> {salvando ? "Salvando…" : "Salvar"}
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

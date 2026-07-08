import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { Pencil, Sparkles, Sword, Trash2, Plus, GripVertical } from "lucide-react";
import { MemberAvatar } from "@/components/dashboard/MemberAvatar";
import {
  type Desafio, type DesafioRankRow,
  getMetricaLabel, getMetricaTipo, fmtMetrica,
  deleteDesafio, reorderDesafios, useInvalidateDesafios,
} from "@/hooks/useDesafios";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor,
  useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, sortableKeyboardCoordinates, useSortable, arrayMove,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface Props {
  desafios: Desafio[];
  rankings: Map<string, DesafioRankRow[]>;
  onEdit: (d: Desafio) => void;
  onCreate: () => void;
  periodo: string;                // YYYY-MM — mês de armazenamento
}

const fmtBRL = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

function diasRestantes(fim: string): number {
  const f = new Date(`${fim}T23:59:59`).getTime();
  return Math.max(0, Math.ceil((f - Date.now()) / (1000 * 60 * 60 * 24)));
}

function tier(pct: number): { label: string; color: string } {
  if (pct >= 100) return { label: "LENDÁRIO", color: "#fbbf24" };
  if (pct >= 75)  return { label: "ÉPICO",    color: "#a855f7" };
  if (pct >= 50)  return { label: "RARO",     color: "#3b82f6" };
  if (pct >= 25)  return { label: "INCOMUM",  color: "#10b981" };
  return            { label: "COMUM",    color: "#71717a" };
}

interface CardItemProps {
  desafio: Desafio;
  rank: DesafioRankRow[];
  onEdit: (d: Desafio) => void;
  onDelete: (d: Desafio, e: React.MouseEvent) => void;
  isBusy: boolean;
}

function SortableDesafio({ desafio: d, rank, onEdit, onDelete, isBusy }: CardItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: d.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  };

  const tipo = getMetricaTipo(d);
  const metricaLabel = getMetricaLabel(d);
  const lider = rank[0];
  const pct = lider ? Math.min(130, (lider.valor / Math.max(d.metaValor, 0.0001)) * 100) : 0;
  const t = tier(pct);
  const restantes = diasRestantes(d.fim);

  // Party = participantes selecionados (com seu valor atual). Se não houver, fallback pros top do ranking.
  const partyMembers = useMemo(() => {
    const valorPor = new Map(rank.map((r) => [r.nome, r.valor]));
    if (d.participantes && d.participantes.length > 0) {
      return d.participantes.map((nome) => ({ nome, valor: valorPor.get(nome) ?? 0 }));
    }
    return rank.slice(0, 5).map((r) => ({ nome: r.nome, valor: r.valor }));
  }, [d.participantes, rank]);

  return (
    <article
      ref={setNodeRef}
      style={{
        ...style,
        borderColor: `${t.color}55`,
        boxShadow: isDragging ? `0 20px 60px ${t.color}55` : `0 0 40px ${t.color}25`,
      }}
      className={cn(
        "relative overflow-hidden rounded-3xl border-2 backdrop-blur-xl shadow-2xl transition-opacity",
        isBusy && "opacity-50 pointer-events-none",
        isDragging && "ring-2 ring-primary/40"
      )}>
      {/* Cabeçalho holográfico */}
      <div className="relative h-24 overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${d.cor}55 0%, ${t.color}33 50%, transparent 100%)` }}>
        <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
        <div className="absolute inset-0 opacity-30 mix-blend-overlay"
          style={{ background: `repeating-linear-gradient(135deg, transparent 0 6px, ${t.color}22 6px 8px)` }} />

        <div className="relative z-10 flex items-start justify-between p-3">
          <div className="flex items-center gap-2">
            {/* Drag handle */}
            <button
              ref={undefined}
              {...attributes}
              {...listeners}
              title="Arrastar para reordenar"
              className="rounded-lg bg-black/40 p-1.5 backdrop-blur-md hover:bg-black/60 cursor-grab active:cursor-grabbing transition-colors touch-none"
              aria-label="Arrastar"
            >
              <GripVertical className="h-3.5 w-3.5 text-foreground/70" />
            </button>
            <span className={cn(
              "rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest",
              d.alvo === "closer" ? "bg-emerald-500/30 text-emerald-200" : "bg-blue-500/30 text-blue-200"
            )}>{d.alvo === "closer" ? "Closer" : "SDR"}</span>
            <span className="rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest"
              style={{ backgroundColor: `${t.color}33`, color: t.color }}>
              {t.label}
            </span>
          </div>
          {/* Ações sempre visíveis */}
          <div className="flex items-center gap-1">
            <button onClick={() => onEdit(d)} title="Editar"
              className="rounded-lg bg-black/40 p-1.5 backdrop-blur-md hover:bg-black/60 transition-colors">
              <Pencil className="h-3.5 w-3.5 text-foreground/80" />
            </button>
            <button onClick={(e) => onDelete(d, e)} title="Excluir"
              className="rounded-lg bg-black/40 p-1.5 backdrop-blur-md hover:bg-rose-500/40 transition-colors">
              <Trash2 className="h-3.5 w-3.5 text-rose-300" />
            </button>
          </div>
        </div>

        {/* Emoji art */}
        <div className="absolute -bottom-4 right-3 text-6xl opacity-90 drop-shadow-2xl">{d.emoji}</div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="text-base font-black text-foreground line-clamp-1">{d.titulo}</h3>
          <p className="text-[11px] text-muted-foreground/70 line-clamp-1">
            <Sword className="inline h-2.5 w-2.5 mr-0.5" />
            Bater <b className="text-foreground">{fmtMetrica(d.metaValor, tipo)}</b> de {metricaLabel}
          </p>
        </div>

        {/* Recompensa em "ouro" */}
        <div className="flex items-center justify-between rounded-xl border border-border/15 bg-black/30 px-3 py-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: d.cor }} />
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground/70">Recompensa</span>
          </div>
          <span className="text-base font-black tabular-nums" style={{ color: d.cor }}>{fmtBRL(d.premio)}</span>
        </div>

        {/* XP bar do líder */}
        {lider ? (
          <div>
            <div className="flex items-center gap-2 mb-1">
              <MemberAvatar
                nome={lider.nome}
                size={28}
                fallbackBg={`linear-gradient(135deg, ${d.cor}, ${d.cor}77)`}
              />
              <p className="text-xs font-bold text-foreground truncate flex-1">{lider.nome}</p>
              <span className="text-xs font-black tabular-nums" style={{ color: t.color }}>{pct.toFixed(0)}%</span>
            </div>
            <div className="relative h-2 rounded-full bg-accent/30 overflow-hidden">
              <div className="absolute inset-y-0 left-0 rounded-full transition-all"
                style={{ width: `${Math.min(100, pct)}%`, background: `linear-gradient(90deg, ${d.cor}, ${t.color})`, boxShadow: `0 0 10px ${t.color}88` }} />
              {pct >= 100 && (
                <div className="absolute inset-0 animate-pulse" style={{ background: `${t.color}30` }} />
              )}
            </div>
            <p className="mt-0.5 text-[10px] tabular-nums text-muted-foreground/60">
              {fmtMetrica(lider.valor, tipo)} <span className="text-muted-foreground/40">/ {fmtMetrica(d.metaValor, tipo)}</span>
            </p>
          </div>
        ) : (
          <p className="text-center text-xs text-muted-foreground/60 py-3">⏳ Aguardando heróis…</p>
        )}

        {/* Party — quem está participando */}
        {partyMembers.length > 0 && (
          <div className="flex items-center gap-2 border-t border-border/10 pt-2">
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground/60 shrink-0">Party:</span>
            <div className="flex flex-wrap items-center gap-x-1 gap-y-1 flex-1 min-w-0">
              {partyMembers.map((p) => (
                <span key={p.nome} title={`${p.nome} — ${fmtMetrica(p.valor, tipo)}`}
                  className="inline-flex items-center gap-1 rounded-full bg-accent/30 px-1.5 py-0.5 text-[10px]">
                  <MemberAvatar nome={p.nome} size={16}
                    fallbackBg={`linear-gradient(135deg, ${d.cor}, ${d.cor}77)`} />
                  <span className="font-semibold text-foreground/90 truncate max-w-[90px]">{p.nome.split(" ")[0]}</span>
                </span>
              ))}
            </div>
            <span className="ml-auto text-[10px] tabular-nums text-muted-foreground/70 shrink-0">
              {restantes === 0 ? "FIM" : `${restantes}d ⏰`}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

export function DesafioCard({ desafios, rankings, onEdit, onCreate, periodo }: Props) {
  const invalidate = useInvalidateDesafios();
  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  // Ordem otimista local (pra refletir o drag-and-drop antes do refetch)
  const [localOrder, setLocalOrder] = useState<string[] | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ordered = useMemo(() => {
    if (!localOrder) return desafios;
    const map = new Map(desafios.map((d) => [d.id, d]));
    const result: Desafio[] = [];
    for (const id of localOrder) {
      const d = map.get(id);
      if (d) { result.push(d); map.delete(id); }
    }
    // append novos não-conhecidos no fim
    for (const d of map.values()) result.push(d);
    return result;
  }, [desafios, localOrder]);

  async function handleDelete(d: Desafio, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm(`Excluir o desafio "${d.titulo}"?`)) return;
    setExcluindoId(d.id);
    try {
      await deleteDesafio(d.id, periodo);
      invalidate();
    } finally {
      setExcluindoId(null);
    }
  }

  async function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const ids = ordered.map((d) => d.id);
    const oldIdx = ids.indexOf(String(active.id));
    const newIdx = ids.indexOf(String(over.id));
    if (oldIdx < 0 || newIdx < 0) return;
    const reordered = arrayMove(ids, oldIdx, newIdx);
    setLocalOrder(reordered);
    setReordering(true);
    try {
      await reorderDesafios(reordered, desafios, periodo);
      invalidate();
    } finally {
      setReordering(false);
      // Quando a query atualizar, limpa override local
      setTimeout(() => setLocalOrder(null), 800);
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={ordered.map((d) => d.id)} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {ordered.map((d) => (
            <SortableDesafio
              key={d.id}
              desafio={d}
              rank={rankings.get(d.id) ?? []}
              onEdit={onEdit}
              onDelete={handleDelete}
              isBusy={excluindoId === d.id || reordering}
            />
          ))}

          {/* Card "Adicionar" */}
          <button onClick={onCreate}
            className="group flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-border/30 bg-card/30 backdrop-blur-xl p-6 min-h-[300px] transition-all hover:border-primary/40 hover:bg-primary/5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-amber-500/30 group-hover:scale-110 transition-transform">
              <Plus className="h-6 w-6 text-white" />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-foreground">Adicionar desafio</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground/60">Closers, SDRs ou ambos</p>
            </div>
          </button>
        </div>
      </SortableContext>
    </DndContext>
  );
}

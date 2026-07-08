import { cn } from "@/lib/utils";
import React from "react";

interface CloserMetric {
  name: string;
  reunioes: { metaDia: number; realizado: number; metaMensal: number };
  vendasQtd: { metaDia: number; realizado: number; metaMensal: number };
  vendasRs: { metaDia: number; realizado: number; metaMensal: number };
  taxaConversao: { metaDia: string; realizado: string; metaMensal: string };
  noShow: { metaDia: number; realizado: number; metaMensal: number };
}

interface CloserPanoramaProps {
  data: CloserMetric[];
}

function PctCell({ val, den }: { val: number; den: number }) {
  const pct = den > 0 ? (val / den) * 100 : 0;
  const isZero = pct === 0;
  return (
    <td className={cn("px-4 py-2 border-r border-[#1a4a4a] text-center font-semibold", isZero ? "bg-[#3a1616] text-[#fc8888]" : "text-white")}>
      {pct.toFixed(0)}%
    </td>
  );
}

function PctStringCell({ pctStr }: { pctStr: string }) {
  const isZero = pctStr === "0%";
  return (
    <td className={cn("px-4 py-2 border-r border-[#1a4a4a] text-center font-semibold", isZero ? "bg-[#3a1616] text-[#fc8888]" : "text-white")}>
      {pctStr}
    </td>
  );
}

function fmt(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);
}

export function CloserPanorama({ data }: CloserPanoramaProps) {
  return (
    <div className="w-full overflow-x-auto rounded-md border border-[#1a4a4a] bg-[#0c2a2a] text-sm text-[#e2e8f0]">
      <table className="w-full whitespace-nowrap">
        <thead className="bg-[#0b3838] sticky top-0">
          <tr className="border-b-2 border-[#1a4a4a]">
            <th className="px-4 py-3 text-left font-bold text-[#fefefe] uppercase tracking-wider border-r border-[#1a4a4a]">Especialista / Seção</th>
            <th className="px-4 py-3 text-left font-bold text-[#5eead4] uppercase tracking-wider border-r border-[#1a4a4a]">Métrica</th>
            <th className="px-4 py-3 text-center font-bold text-[#c0fc6a] uppercase tracking-wider border-r border-[#266868] border-r-2">Meta/Dia</th>
            <th className="px-4 py-3 text-center font-bold text-[#c0fc6a] uppercase tracking-wider border-r border-[#1a4a4a]">Total Realizado</th>
            <th className="px-4 py-3 text-center font-bold text-[#c0fc6a] uppercase tracking-wider border-r border-[#1a4a4a]">Meta Mensal</th>
            <th className="px-4 py-3 text-center font-bold text-[#fefefe] uppercase tracking-wider">% Ating.</th>
          </tr>
        </thead>
        <tbody>
          {data.map((closer, i) => {
            const isLast = i === data.length - 1;
            const borderBottom = isLast ? "" : "border-b-[4px] border-[#082020]";
            
            return (
              <React.Fragment key={closer.name}>
                {/* Reuniões */}
                <tr className="border-b border-[#1a4a4a] bg-[#0c2a2a] hover:bg-[#133535] transition-colors">
                  <td rowSpan={5} className={cn("px-4 py-2 border-r border-[#1a4a4a] font-bold text-lg text-white text-center align-middle bg-[#103030]", borderBottom)}>
                    {closer.name}
                  </td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">Reuniões Realizadas</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{closer.reunioes.metaDia}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{closer.reunioes.realizado}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{closer.reunioes.metaMensal}</td>
                  <PctCell val={closer.reunioes.realizado} den={closer.reunioes.metaMensal} />
                </tr>
                {/* Vendas (qtd) */}
                <tr className="border-b border-[#1a4a4a] bg-[#0c2a2a] hover:bg-[#133535] transition-colors">
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">Vendas Realizadas (qtd)</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{closer.vendasQtd.metaDia}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{closer.vendasQtd.realizado}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{closer.vendasQtd.metaMensal}</td>
                  <PctCell val={closer.vendasQtd.realizado} den={closer.vendasQtd.metaMensal} />
                </tr>
                {/* Vendas (R$) */}
                <tr className="border-b border-[#1a4a4a] bg-[#0c2a2a] hover:bg-[#133535] transition-colors">
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">Vendas Realizadas (R$)</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{fmt(closer.vendasRs.metaDia)}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{fmt(closer.vendasRs.realizado)}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{fmt(closer.vendasRs.metaMensal)}</td>
                  <PctCell val={closer.vendasRs.realizado} den={closer.vendasRs.metaMensal} />
                </tr>
                {/* Taxa de Conversão */}
                <tr className="border-b border-[#1a4a4a] bg-[#0c2a2a] hover:bg-[#133535] transition-colors">
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">Taxa de Conversão</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{closer.taxaConversao.metaDia}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{closer.taxaConversao.realizado}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{closer.taxaConversao.metaMensal}</td>
                  <PctStringCell pctStr={closer.taxaConversao.realizado} />
                </tr>
                {/* No-show */}
                <tr className={cn("bg-[#0c2a2a] hover:bg-[#133535] transition-colors", borderBottom)}>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">No-show</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{closer.noShow.metaDia}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{closer.noShow.realizado}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{closer.noShow.metaMensal}</td>
                  <PctCell val={closer.noShow.realizado} den={closer.noShow.metaMensal} />
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

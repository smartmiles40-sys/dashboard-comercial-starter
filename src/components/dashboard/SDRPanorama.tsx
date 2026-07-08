import { cn } from "@/lib/utils";
import React from "react";

interface SDRMetric {
  name: string;
  atividades: { metaDia: number; realizado: number; metaMensal: number };
  agendamentos: { metaDia: number; realizado: number; metaMensal: number };
  receita: { metaDia: number; realizado: number; metaMensal: number };
  reunioes: { metaDia: number; realizado: number; metaMensal: number };
  noShow: { metaDia: number; realizado: number; metaMensal: number };
}

interface SDRPanoramaProps {
  data: SDRMetric[];
}

function PctCell({ val, den }: { val: number; den: number }) {
  const pct = den > 0 ? (val / den) * 100 : 0;
  const isZeroOrLow = pct < 80;
  return (
    <td className={cn("px-4 py-2 border-r border-[#1a4a4a] text-center font-semibold", isZeroOrLow ? "bg-[#3a1616] text-[#fc8888]" : "text-white")}>
      {pct.toFixed(0)}%
    </td>
  );
}

function fmt(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);
}

export function SDRPanorama({ data }: SDRPanoramaProps) {
  return (
    <div className="w-full overflow-x-auto rounded-md border border-[#1a4a4a] bg-[#0c2a2a] text-sm text-[#e2e8f0]">
      <table className="w-full whitespace-nowrap">
        <thead className="bg-[#0b3838] sticky top-0">
          <tr className="border-b-2 border-[#1a4a4a]">
            <th className="px-4 py-3 text-left font-bold text-[#fefefe] uppercase tracking-wider border-r border-[#1a4a4a]">SDR — MÉTRICAS X METAS</th>
            <th className="px-4 py-3 text-left font-bold text-[#5eead4] uppercase tracking-wider border-r border-[#1a4a4a]"></th>
            <th className="px-4 py-3 text-center font-bold text-[#c0fc6a] uppercase tracking-wider border-r border-[#266868] border-r-2">Meta/Dia</th>
            <th className="px-4 py-3 text-center font-bold text-[#c0fc6a] uppercase tracking-wider border-r border-[#1a4a4a]">Total Realizado</th>
            <th className="px-4 py-3 text-center font-bold text-[#c0fc6a] uppercase tracking-wider border-r border-[#1a4a4a]">Meta Mensal</th>
            <th className="px-4 py-3 text-center font-bold text-[#fefefe] uppercase tracking-wider">% Ating.</th>
          </tr>
        </thead>
        <tbody>
          {data.map((sdr, i) => {
            const isLast = i === data.length - 1;
            const borderBottom = isLast ? "" : "border-b-[4px] border-[#082020]";
            
            return (
              <React.Fragment key={sdr.name}>
                <tr className="border-b border-[#1a4a4a] bg-[#0c2a2a] hover:bg-[#133535] transition-colors">
                  <td rowSpan={5} className={cn("px-4 py-2 border-r border-[#1a4a4a] font-bold text-lg text-white text-center align-middle bg-[#103030]", borderBottom)}>
                    {sdr.name}
                  </td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">Atividades CS</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{sdr.atividades.metaDia || ""}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{sdr.atividades.realizado}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{sdr.atividades.metaMensal}</td>
                  <PctCell val={sdr.atividades.realizado} den={sdr.atividades.metaMensal} />
                </tr>
                <tr className="border-b border-[#1a4a4a] bg-[#0c2a2a] hover:bg-[#133535] transition-colors">
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">Agendamentos Realizados</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{sdr.agendamentos.metaDia || ""}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{sdr.agendamentos.realizado}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{sdr.agendamentos.metaMensal}</td>
                  <PctCell val={sdr.agendamentos.realizado} den={sdr.agendamentos.metaMensal} />
                </tr>
                <tr className="border-b border-[#1a4a4a] bg-[#0c2a2a] hover:bg-[#133535] transition-colors">
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">Receita Originada</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{fmt(sdr.receita.metaDia)}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{fmt(sdr.receita.realizado)}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{fmt(sdr.receita.metaMensal)}</td>
                  <PctCell val={sdr.receita.realizado} den={sdr.receita.metaMensal} />
                </tr>
                <tr className="border-b border-[#1a4a4a] bg-[#0c2a2a] hover:bg-[#133535] transition-colors">
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">Reuniões Realizadas</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{sdr.reunioes.metaDia || ""}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{sdr.reunioes.realizado}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{sdr.reunioes.metaMensal}</td>
                  <PctCell val={sdr.reunioes.realizado} den={sdr.reunioes.metaMensal} />
                </tr>
                <tr className={cn("bg-[#0c2a2a] hover:bg-[#133535] transition-colors", borderBottom)}>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-slate-300">No-show</td>
                  <td className="px-4 py-2 border-r border-[#266868] border-r-2 text-center text-[#c0fc6a] font-bold">{sdr.noShow.metaDia || ""}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{sdr.noShow.realizado}</td>
                  <td className="px-4 py-2 border-r border-[#1a4a4a] text-center text-[#c0fc6a] font-bold">{sdr.noShow.metaMensal}</td>
                  <PctCell val={sdr.noShow.realizado} den={sdr.noShow.metaMensal} />
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

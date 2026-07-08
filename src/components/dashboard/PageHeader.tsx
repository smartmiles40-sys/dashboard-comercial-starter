import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface PageHeaderProps {
  /** Ícone Lucide exibido no chip lime com glifo teal. */
  icon: LucideIcon;
  /** Eyebrow (kicker) acima do título — uppercase, lime. */
  eyebrow: string;
  /** Parte reta do título (serif Moret). */
  title: string;
  /** Fecho opcional em itálico lime (assinatura editorial da marca). */
  titleAccent?: string;
  /** Conteúdo à direita do cabeçalho (filtros, botões, selects). */
  children?: React.ReactNode;
  className?: string;
}

/**
 * Cabeçalho de página padronizado com a identidade
 * "Se Tu For, Eu Vou! Viagens": chip lime + eyebrow + título serif Moret.
 * Espelha o card-casca usado no resto do dashboard (teal glass).
 */
export function PageHeader({ icon: Icon, eyebrow, title, titleAccent, children, className }: PageHeaderProps) {
  return (
    <section
      className={cn(
        "animate-fade-in-up flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border/10 bg-card/55 p-4 backdrop-blur-xl md:p-5",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-lime to-brand-lime-dark shadow-lg shadow-brand-lime/25">
          <Icon className="h-5 w-5 text-brand-teal" />
        </div>
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h1 className="mt-0.5 font-display text-2xl tracking-tight text-foreground md:text-[1.75rem]">
            {title}
            {titleAccent && <span className="serif-italic text-brand-lime"> {titleAccent}</span>}
          </h1>
        </div>
      </div>

      {children && <div className="flex items-center gap-2.5">{children}</div>}
    </section>
  );
}

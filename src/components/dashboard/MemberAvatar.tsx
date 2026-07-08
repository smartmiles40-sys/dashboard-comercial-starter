import { useTeamApproval } from "@/hooks/useTeamMembers";
import { cn } from "@/lib/utils";

interface Props {
  nome: string | null | undefined;
  size?: number;            // diâmetro em px
  className?: string;
  /** Override pra usar uma foto específica direto, sem buscar do hook */
  src?: string | null;
  /** Estilo inline do background quando cair pro fallback de inicial */
  fallbackBg?: string;
  /** Cor do texto fallback (default white) */
  fallbackColor?: string;
  /** Border ring usado em pódio etc */
  ring?: string;
  /** Glow/shadow */
  glow?: string;
}

/**
 * Avatar do membro — renderiza foto se houver upload em Configurações,
 * caso contrário cai no fallback (inicial do nome em background colorido).
 *
 * O componente lê `team_approval.avatar` automaticamente via hook leve. Pra
 * casos onde o nome é null (pessoas não cadastradas), exibe um placeholder.
 */
export function MemberAvatar({ nome, size = 40, className, src, fallbackBg, fallbackColor = "#fff", ring, glow }: Props) {
  const { getAvatar } = useTeamApproval();
  const avatar = src ?? (nome ? getAvatar(nome) : null);
  const inicial = (nome?.trim().charAt(0) ?? "?").toUpperCase();

  const style: React.CSSProperties = { width: size, height: size };
  const fontSize = Math.max(10, Math.round(size * 0.4));

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={nome ?? "avatar"}
        loading="lazy"
        className={cn("shrink-0 rounded-full object-cover", ring, glow, className)}
        style={style}
      />
    );
  }

  return (
    <div
      className={cn("flex shrink-0 items-center justify-center rounded-full font-black", ring, glow, className)}
      style={{
        ...style,
        background: fallbackBg ?? "linear-gradient(135deg, hsl(220 15% 25%), hsl(220 15% 18%))",
        color: fallbackColor,
        fontSize,
      }}
    >
      {inicial}
    </div>
  );
}

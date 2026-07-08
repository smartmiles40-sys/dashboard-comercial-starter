import { useEffect, useState } from "react";

export function currentMesAno(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Retorna o mês atual ("YYYY-MM") e re-renderiza quando o calendário virar.
 *
 * Indispensável para dashboards que rodam 24h em TV sem recarregar a página:
 * sem este hook, qualquer constante derivada de `new Date()` no escopo do
 * módulo fica congelada no momento em que o bundle JS foi parseado.
 */
export function useCurrentMonth(): string {
  const [mes, setMes] = useState(() => currentMesAno());

  useEffect(() => {
    const tick = () => {
      const cur = currentMesAno();
      setMes((prev) => (prev === cur ? prev : cur));
    };

    const id = setInterval(tick, 60_000);

    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return mes;
}

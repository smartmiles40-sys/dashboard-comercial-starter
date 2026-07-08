import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const STEP_MS = 25_000;
const STORAGE_KEY = "auto_rotate_paused";
const DESAFIOS_ID = "desafios-section";

// Rodízio: 0 = Dashboard (/), 1 = Marketing (/marketing),
//          2 = Rank (/rank), 3 = Desafios (/rank + scroll)
type Step = 0 | 1 | 2 | 3;
const N_STEPS = 4;

interface AutoRotateContextValue {
  paused: boolean;
  togglePause: () => void;
  step: Step;
  msPerStep: number;
}

const AutoRotateContext = createContext<AutoRotateContextValue | null>(null);

function readPaused(): boolean {
  try { return localStorage.getItem(STORAGE_KEY) === "1"; } catch { return false; }
}

function scrollToDesafios(attempt = 0) {
  const el = document.getElementById(DESAFIOS_ID);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  } else if (attempt < 6) {
    setTimeout(() => scrollToDesafios(attempt + 1), 120);
  } else {
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }
}

export function AutoRotateProvider({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState<boolean>(readPaused);
  const [step, setStep] = useState<Step>(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, paused ? "1" : "0"); } catch { /* ignore */ }
  }, [paused]);

  // Align step with the current path so manual navigation (sidebar) doesn't
  // fight the rotation: arriving on / resets to step 0; /marketing → 1;
  // arriving on /rank from an earlier step jumps to step 2.
  useEffect(() => {
    if (location.pathname === "/" && step !== 0) setStep(0);
    else if (location.pathname === "/marketing" && step !== 1) setStep(1);
    else if (location.pathname === "/rank" && step < 2) setStep(2);
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Single timer effect: schedules the next transition. Navigation/scroll
  // happens here (not in a separate step-driven effect) so we never hijack
  // the user when they're on /metas, /login, /configuracoes, etc.
  useEffect(() => {
    if (paused) return;
    const rotatable =
      location.pathname === "/" || location.pathname === "/marketing" || location.pathname === "/rank";
    if (!rotatable) return;

    const timer = setTimeout(() => {
      const next = (((step + 1) % N_STEPS) as Step);
      if (next === 0) {
        navigate("/");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (next === 1) {
        navigate("/marketing");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (next === 2) {
        if (location.pathname !== "/rank") navigate("/rank");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        if (location.pathname !== "/rank") navigate("/rank");
        scrollToDesafios();
      }
      setStep(next);
    }, STEP_MS);

    return () => clearTimeout(timer);
  }, [step, paused, location.pathname, navigate]);

  const value: AutoRotateContextValue = {
    paused,
    togglePause: () => setPaused((p) => !p),
    step,
    msPerStep: STEP_MS,
  };

  return <AutoRotateContext.Provider value={value}>{children}</AutoRotateContext.Provider>;
}

export function useAutoRotate(): AutoRotateContextValue {
  const ctx = useContext(AutoRotateContext);
  if (!ctx) throw new Error("useAutoRotate must be used inside AutoRotateProvider");
  return ctx;
}

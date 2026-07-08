import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <img src="/Logo-circular.png" alt="Se Tu For, Eu Vou! Viagens" className="mx-auto mb-6 h-16 w-16 rounded-full ring-1 ring-brand-lime/30 shadow-lg shadow-brand-lime/15" />
        <h1 className="mb-2 font-display text-6xl text-brand-lime">404</h1>
        <p className="mb-5 font-display text-xl text-foreground">Página não encontrada</p>
        <a href="/" className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-brand-lime to-brand-lime-dark px-5 py-2 text-sm font-bold text-brand-teal shadow-lg shadow-brand-lime/25 transition hover:brightness-105">
          Voltar ao início
        </a>
      </div>
    </div>
  );
};

export default NotFound;

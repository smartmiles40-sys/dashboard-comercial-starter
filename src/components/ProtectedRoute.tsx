import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { ReactNode } from "react";

interface ProtectedRouteProps {
  children: ReactNode;
  adminOnly?: boolean;
}

export function ProtectedRoute({ children, adminOnly = false }: ProtectedRouteProps) {
  const { session, isAdmin, loading } = useAuth();

  // Atalho de desenvolvimento: em `npm run dev` entra direto no dashboard, sem
  // precisar de login — assim dá pra ver o esqueleto antes de configurar o Auth.
  // `import.meta.env.DEV` é false no build de produção, então NÃO afeta o deploy.
  // Quando o login já estiver pronto, remova estas duas linhas.
  if (import.meta.env.DEV) return <>{children}</>;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Skeleton className="h-10 w-40" />
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;

  if (adminOnly && !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center space-y-2">
          <p className="text-lg font-bold text-foreground">Acesso restrito</p>
          <p className="text-sm text-muted-foreground">Apenas administradores podem acessar esta página.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

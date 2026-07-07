import { lazy, Suspense, Component, ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Skeleton } from "@/components/ui/skeleton";

/** Captura erros de render e mostra uma tela amigável em vez de tela branca. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="text-center space-y-2 p-8">
            <p className="text-lg font-bold text-foreground">Erro ao carregar o app</p>
            <p className="text-sm text-muted-foreground font-mono">{this.state.error.message}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Páginas carregadas sob demanda (code-splitting).
const Index = lazy(() => import("./pages/Index.tsx"));
const Marketing = lazy(() => import("./pages/Marketing.tsx"));
const Metas = lazy(() => import("./pages/Metas.tsx"));
const Rank = lazy(() => import("./pages/Rank.tsx"));
const Planejamento = lazy(() => import("./pages/Planejamento.tsx"));
const Expedicoes = lazy(() => import("./pages/Expedicoes.tsx"));
const Configuracoes = lazy(() => import("./pages/Configuracoes.tsx"));
const Login = lazy(() => import("./pages/Login.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      refetchOnWindowFocus: true,
      refetchOnMount: true,
      retry: 1,
    },
  },
});

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthProvider>
              <Suspense
                fallback={
                  <div className="flex min-h-screen items-center justify-center bg-background">
                    <Skeleton className="h-10 w-40" />
                  </div>
                }
              >
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
                  <Route path="/marketing" element={<ProtectedRoute><Marketing /></ProtectedRoute>} />
                  <Route path="/metas" element={<ProtectedRoute><Metas /></ProtectedRoute>} />
                  <Route path="/rank" element={<ProtectedRoute><Rank /></ProtectedRoute>} />
                  <Route path="/planejamento" element={<ProtectedRoute><Planejamento /></ProtectedRoute>} />
                  <Route path="/expedicoes" element={<ProtectedRoute><Expedicoes /></ProtectedRoute>} />
                  <Route path="/configuracoes" element={<ProtectedRoute><Configuracoes /></ProtectedRoute>} />
                  {/* ADICIONE NOVAS ROTAS ACIMA DO CATCH-ALL "*" */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;

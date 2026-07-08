import { lazy, Suspense, Component, ReactNode } from "react";

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="text-center space-y-2 p-8">
            <p className="text-lg font-bold text-foreground">Erro ao carregar o app</p>
            <p className="text-sm text-muted-foreground font-mono">{(this.state.error as Error).message}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ActivityLogProvider } from "@/contexts/ActivityLogContext";
import { AutoRotateProvider } from "@/contexts/AutoRotateContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Skeleton } from "@/components/ui/skeleton";

const Index = lazy(() => import("./pages/Index.tsx"));
const DadosRecebidos = lazy(() => import("./pages/DadosRecebidos.tsx"));
const Resumo = lazy(() => import("./pages/Resumo.tsx"));
const Metas = lazy(() => import("./pages/Metas.tsx"));
const Rank = lazy(() => import("./pages/Rank.tsx"));
const Configuracoes  = lazy(() => import("./pages/Configuracoes.tsx"));
const Planejamento   = lazy(() => import("./pages/Planejamento.tsx"));
const Expedicoes     = lazy(() => import("./pages/Expedicoes.tsx"));
const Marketing      = lazy(() => import("./pages/Marketing.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const Login = lazy(() => import("./pages/Login.tsx"));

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
        <ActivityLogProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthProvider>
              <AutoRotateProvider>
                <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-background"><Skeleton className="h-10 w-40" /></div>}>
                  <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
                    <Route path="/dados-recebidos" element={<ProtectedRoute><DadosRecebidos /></ProtectedRoute>} />
                    <Route path="/resumo" element={<ProtectedRoute><Resumo /></ProtectedRoute>} />
                    <Route path="/metas" element={<ProtectedRoute><Metas /></ProtectedRoute>} />
                    <Route path="/rank" element={<ProtectedRoute><Rank /></ProtectedRoute>} />
                    <Route path="/configuracoes" element={<ProtectedRoute><Configuracoes /></ProtectedRoute>} />
                    <Route path="/planejamento"  element={<ProtectedRoute><Planejamento /></ProtectedRoute>} />
                    <Route path="/expedicoes"    element={<ProtectedRoute><Expedicoes /></ProtectedRoute>} />
                    <Route path="/marketing"     element={<ProtectedRoute><Marketing /></ProtectedRoute>} />
                    {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </AutoRotateProvider>
            </AuthProvider>
          </BrowserRouter>
        </ActivityLogProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
  </ErrorBoundary>
);

export default App;

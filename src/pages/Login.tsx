import { useState, useMemo, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Eye, EyeOff, CheckCircle2, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { fraseAleatoria } from "@/lib/frases";

// Fotos de destino da agência (Unsplash, verificadas) — capa cinematográfica do login.
const HERO_FOTOS: { url: string; legenda: string }[] = [
  { url: "https://images.unsplash.com/photo-1504829857797-ddff29c27927?w=1600&q=80&auto=format&fit=crop", legenda: "Islândia" },
  { url: "https://images.unsplash.com/photo-1490806843957-31f4c9a91c65?w=1600&q=80&auto=format&fit=crop", legenda: "Japão" },
  { url: "https://images.unsplash.com/photo-1526392060635-9d6019884377?w=1600&q=80&auto=format&fit=crop", legenda: "Peru · Machu Picchu" },
  { url: "https://images.unsplash.com/photo-1539768942893-daf53e448371?w=1600&q=80&auto=format&fit=crop", legenda: "Egito" },
  { url: "https://images.unsplash.com/photo-1641128324972-af3212f0f6bd?w=1600&q=80&auto=format&fit=crop", legenda: "Turquia · Capadócia" },
];

const DESTINOS_CHIP = ["Japão", "Islândia", "Peru", "Egito", "Turquia", "Tailândia", "Amazônia"];

export default function Login() {
  const { session, loading } = useAuth();
  const frase = useMemo(() => fraseAleatoria(), []);
  const [fotoIdx, setFotoIdx] = useState(() => Math.floor(Math.random() * HERO_FOTOS.length));

  // Rotaciona a foto de capa em crossfade lento.
  useEffect(() => {
    const id = setInterval(() => setFotoIdx((i) => (i + 1) % HERO_FOTOS.length), 7000);
    return () => clearInterval(id);
  }, []);

  if (loading) return null;
  if (session) return <Navigate to="/" replace />;

  const foto = HERO_FOTOS[fotoIdx];

  return (
    <div className="flex min-h-screen bg-background relative overflow-hidden">
      {/* Global ambient orbs */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-brand-lime/8 blur-[100px] animate-pulse-glow" />
        <div className="absolute top-1/2 -right-40 w-[400px] h-[400px] rounded-full bg-brand-teal-soft/30 blur-[100px] animate-pulse-glow" style={{ animationDelay: "2s" }} />
        <div className="absolute -bottom-40 left-1/3 w-[350px] h-[350px] rounded-full bg-emerald-600/5 blur-[100px] animate-pulse-glow" style={{ animationDelay: "4s" }} />
      </div>

      {/* Painel esquerdo — capa cinematográfica com foto real do destino */}
      <div className="hidden lg:flex lg:w-[55%] flex-col justify-between p-14 relative overflow-hidden z-10">
        {/* Foto de fundo rotativa com Ken Burns */}
        <div className="absolute inset-0">
          {HERO_FOTOS.map((f, i) => (
            <img
              key={f.url}
              src={f.url}
              alt={f.legenda}
              className={cn(
                "absolute inset-0 h-full w-full object-cover transition-opacity duration-[1600ms] ease-in-out",
                i === fotoIdx ? "opacity-100 animate-kenburns" : "opacity-0",
              )}
            />
          ))}
          {/* Véu teal da marca para legibilidade + identidade */}
          <div className="absolute inset-0 bg-gradient-to-t from-[hsl(185_65%_5%)] via-[hsl(185_60%_8%/0.72)] to-[hsl(185_60%_8%/0.45)]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[hsl(185_65%_5%/0.55)] to-transparent" />
          {/* Grão sutil */}
          <div className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")` }}
          />
        </div>

        {/* Logo da marca */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-brand-teal ring-1 ring-brand-lime/40 shadow-lg shadow-brand-lime/20">
            <img src="/Logo-circular.png" alt="Se Tu For, Eu Vou! Viagens" className="h-full w-full object-cover" />
          </div>
          <div className="leading-none">
            <span className="font-display text-lg font-semibold tracking-tight text-white">Se Tu For</span>
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-brand-lime -mt-0.5">Eu Vou! Viagens</p>
          </div>
        </div>

        {/* Frase + assinatura editorial */}
        <div className="relative space-y-5 max-w-xl">
          <p className="eyebrow text-brand-lime/90">O mundo espera por você</p>
          <div className="font-display text-7xl text-brand-lime/30 leading-none select-none -mb-10">"</div>
          <blockquote className="font-display text-[2.6rem] leading-[1.1] tracking-tight text-white drop-shadow-lg">
            {frase.texto}
          </blockquote>
          {frase.autor !== "Anonymous" && (
            <p className="text-sm text-white/55 font-medium">— {frase.autor}</p>
          )}

          {/* Chips de destinos */}
          <div className="flex flex-wrap gap-1.5 pt-2">
            {DESTINOS_CHIP.map((d) => (
              <span key={d} className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-white/70 backdrop-blur-sm">
                {d}
              </span>
            ))}
          </div>
        </div>

        {/* Rodapé: legenda do destino atual + copyright */}
        <div className="relative flex items-end justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white/70">
            <MapPin className="h-3.5 w-3.5 text-brand-lime" />
            <span key={foto.legenda} className="animate-slow-fade">{foto.legenda}</span>
            <span className="ml-2 flex gap-1">
              {HERO_FOTOS.map((_, i) => (
                <span key={i} className={cn("h-1 rounded-full transition-all duration-500", i === fotoIdx ? "w-4 bg-brand-lime" : "w-1 bg-white/30")} />
              ))}
            </span>
          </div>
          <div className="text-[10px] text-white/30 font-medium">
            © {new Date().getFullYear()} Se Tu For, Eu Vou!
          </div>
        </div>
      </div>

      {/* Painel direito — formulário */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 z-10">
        {/* Logo mobile */}
        <div className="mb-10 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-brand-teal ring-1 ring-brand-lime/30 shadow-lg shadow-brand-lime/15">
            <img src="/Logo-circular.png" alt="Se Tu For, Eu Vou! Viagens" className="h-full w-full object-cover" />
          </div>
          <div className="leading-none">
            <span className="font-display text-base font-semibold">Se Tu For</span>
            <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-brand-lime -mt-0.5">Eu Vou! Viagens</p>
          </div>
        </div>

        <div className="w-full max-w-sm">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8 bg-accent/30 backdrop-blur-sm">
              <TabsTrigger value="login" className="data-[state=active]:bg-brand-lime/15 data-[state=active]:text-foreground font-semibold">Entrar</TabsTrigger>
              <TabsTrigger value="register" className="data-[state=active]:bg-brand-lime/15 data-[state=active]:text-foreground font-semibold">Cadastrar</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <LoginForm />
            </TabsContent>

            <TabsContent value="register">
              <RegisterForm />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Login ─────────────── */

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    const sucesso = !error;

    await supabase.from("login_logs").insert({
      user_id:    sucesso ? data.user?.id ?? null : null,
      email,
      sucesso,
      user_agent: navigator.userAgent,
    });

    if (error) {
      setError(
        error.message === "Invalid login credentials"
          ? "E-mail ou senha incorretos."
          : error.message
      );
    }

    setSubmitting(false);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-2xl font-extrabold tracking-tight">Bem-vindo de volta</h2>
        <p className="text-sm text-muted-foreground/60 font-medium">Entre com sua conta para continuar</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="E-mail" htmlFor="login-email">
          <Input
            id="login-email"
            type="email"
            placeholder="seu@email.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={submitting}
          />
        </Field>

        <Field label="Senha" htmlFor="login-password">
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={submitting}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        {error && <ErrorMessage message={error} />}

        <Button type="submit" className="w-full bg-gradient-to-r from-brand-lime to-brand-lime-dark text-brand-teal hover:from-brand-lime-dark hover:to-brand-lime shadow-lg shadow-brand-lime/25 hover:shadow-brand-lime/40 transition-all duration-300 font-bold border-0" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Entrar
        </Button>
      </form>
    </div>
  );
}

/* ─────────────── Cadastro ─────────────── */

function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }

    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      setError(
        msg.includes("user already registered")
          ? "Este e-mail já está cadastrado."
          : msg.includes("email rate limit") || msg.includes("rate limit")
          ? "Limite de e-mails atingido. Desative a confirmação por e-mail em Authentication → Providers → Email no Supabase, ou aguarde alguns minutos."
          : msg.includes("over_email_send_rate_limit")
          ? "Muitos cadastros em pouco tempo. Aguarde alguns minutos e tente novamente."
          : error.message
      );
    } else {
      setSuccess(true);
    }

    setSubmitting(false);
  }

  if (success) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-green-600 shadow-lg shadow-emerald-500/20">
          <CheckCircle2 className="h-7 w-7 text-white" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold">Cadastro realizado!</p>
          <p className="text-sm text-muted-foreground">
            Verifique seu e-mail para confirmar a conta antes de entrar.
          </p>
        </div>
      </div>
    );
  }

  const strength = passwordStrength(password);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-2xl font-extrabold tracking-tight">Criar conta</h2>
        <p className="text-sm text-muted-foreground/60 font-medium">Preencha os dados abaixo para se cadastrar</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Nome" htmlFor="reg-name">
          <Input
            id="reg-name"
            type="text"
            placeholder="Seu nome"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={submitting}
          />
        </Field>

        <Field label="E-mail" htmlFor="reg-email">
          <Input
            id="reg-email"
            type="email"
            placeholder="seu@email.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={submitting}
          />
        </Field>

        <Field label="Senha" htmlFor="reg-password">
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              placeholder="Mínimo 6 caracteres"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={submitting}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {/* Indicador de força */}
          {password.length > 0 && (
            <div className="mt-2 space-y-1">
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-colors",
                      i <= strength.score
                        ? strength.color
                        : "bg-muted"
                    )}
                  />
                ))}
              </div>
              <p className={cn("text-xs", strength.textColor)}>{strength.label}</p>
            </div>
          )}
        </Field>

        <Field label="Confirmar senha" htmlFor="reg-confirm">
          <Input
            id="reg-confirm"
            type="password"
            placeholder="Repita a senha"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            disabled={submitting}
            className={cn(
              confirm.length > 0 && confirm !== password && "border-destructive focus-visible:ring-destructive"
            )}
          />
        </Field>

        {error && <ErrorMessage message={error} />}

        <Button type="submit" className="w-full bg-gradient-to-r from-brand-lime to-brand-lime-dark text-brand-teal hover:from-brand-lime-dark hover:to-brand-lime shadow-lg shadow-brand-lime/25 hover:shadow-brand-lime/40 transition-all duration-300 font-bold border-0" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Criar conta
        </Button>
      </form>
    </div>
  );
}

/* ─────────────── Helpers ─────────────── */

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2">
      <p className="text-sm text-destructive">{message}</p>
    </div>
  );
}

function passwordStrength(password: string): {
  score: number;
  label: string;
  color: string;
  textColor: string;
} {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const levels = [
    { label: "Muito fraca", color: "bg-destructive", textColor: "text-destructive" },
    { label: "Fraca",       color: "bg-orange-500",  textColor: "text-orange-500" },
    { label: "Média",       color: "bg-yellow-500",  textColor: "text-yellow-500" },
    { label: "Forte",       color: "bg-emerald-500", textColor: "text-emerald-500" },
  ];

  return { score: Math.max(score, 1), ...levels[Math.min(score, 3)] };
}

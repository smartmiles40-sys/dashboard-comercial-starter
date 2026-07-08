/**
 * Resolve automaticamente uma FOTO da web para cada expedição, a partir do
 * nome/rota do destino. Imagens hospedadas na CDN do Unsplash (sem API key),
 * todas verificadas (HTTP 200). Se a expedição tiver `foto_url` própria, ela vence.
 *
 * Como usar:
 *   const url = getExpedicaoFoto({ nome: e.nome, rota: e.rota, fotoUrl: e.foto_url });
 */

/** Remove acentos e baixa a caixa para casar palavras-chave de destino. */
function normalizar(s: string): string {
  return (s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** ID Unsplash → URL pronta, já dimensionada e otimizada para card. */
function url(id: string, w = 800): string {
  return `https://images.unsplash.com/${id}?w=${w}&q=80&auto=format&fit=crop`;
}

/**
 * Mapa destino → foto. A chave é uma palavra (ou termo) procurada no nome/rota
 * da expedição. A primeira que casar vence (ordem importa para termos compostos).
 */
const DESTINOS: { termos: string[]; id: string }[] = [
  { termos: ["japao", "japão", "toquio", "tóquio", "kyoto", "fuji"], id: "photo-1490806843957-31f4c9a91c65" },
  { termos: ["islandia", "islândia", "iceland", "reykjavik"],         id: "photo-1504829857797-ddff29c27927" },
  { termos: ["egito", "cairo", "piramide", "pirâmide", "nilo"],       id: "photo-1539768942893-daf53e448371" },
  { termos: ["peru", "machu", "cusco", "cuzco", "inca"],              id: "photo-1526392060635-9d6019884377" },
  { termos: ["italia", "itália", "veneza", "roma", "toscana"],        id: "photo-1523906834658-6e24ef2386f9" },
  { termos: ["tailandia", "tailândia", "thai", "bangkok", "phuket"],  id: "photo-1528181304800-259b08848526" },
  { termos: ["grecia", "grécia", "santorini", "atenas", "mykonos"],   id: "photo-1570077188670-e3a8d69ac5ff" },
  { termos: ["turquia", "capadocia", "capadócia", "istambul", "balao", "balão"], id: "photo-1641128324972-af3212f0f6bd" },
  { termos: ["amazonia", "amazônia", "amazon", "manaus", "floresta", "selva"],   id: "photo-1516026672322-bc52d61a55d5" },
  { termos: ["franca", "frança", "paris", "frances"],                id: "photo-1502602898657-3e91760cbb34" },
  { termos: ["marrocos", "marrakech", "saara", "saara"],             id: "photo-1538970272646-f61fabb3a8a2" },
  { termos: ["dubai", "emirados", "abu dhabi"],                      id: "photo-1512453979798-5ea266f8880c" },
  { termos: ["patagonia", "patagônia", "chile", "argentina", "torres del paine"], id: "photo-1531366936337-7c912a4589a7" },
];

/** Fotos genéricas de viagem — usadas quando o destino não casa com nenhum termo. */
const FALLBACKS = [
  "photo-1488646953014-85cb44e25828", // mochileiro / mapa
  "photo-1469854523086-cc02fe5d8800", // estrada
  "photo-1503220317375-aaad61436b1b", // viajante de costas
  "photo-1469474968028-56623f02e42e", // natureza / cachoeira
  "photo-1454496522488-7a8e488e8606", // montanhas
];

/** Hash estável (sem Math.random) para escolher um fallback determinístico por nome. */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export interface ExpedicaoFotoInput {
  nome?: string | null;
  rota?: string | null;
  /** URL própria cadastrada (override manual) — vence tudo. */
  fotoUrl?: string | null;
}

/** Retorna a melhor URL de foto para a expedição. Nunca retorna vazio. */
export function getExpedicaoFoto({ nome, rota, fotoUrl }: ExpedicaoFotoInput): string {
  if (fotoUrl && fotoUrl.trim()) return fotoUrl.trim();

  const alvo = `${normalizar(nome || "")} ${normalizar(rota || "")}`;
  for (const d of DESTINOS) {
    if (d.termos.some((t) => alvo.includes(normalizar(t)))) return url(d.id);
  }

  const fb = FALLBACKS[hash(alvo) % FALLBACKS.length];
  return url(fb);
}

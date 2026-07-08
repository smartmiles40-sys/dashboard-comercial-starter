/**
 * Lê um File de imagem, redimensiona pra dimensão alvo (cover/center crop)
 * e retorna um Blob JPEG. Usado pra avatar dos membros (upload no Storage).
 */
export async function resizeImageToBlob(
  file: File,
  options: { size?: number; quality?: number } = {},
): Promise<Blob> {
  const { size = 200, quality = 0.78 } = options;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result as string);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Não foi possível decodificar a imagem"));
    i.src = dataUrl;
  });

  // cover/center crop pra quadrado
  const minSide = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - minSide) / 2;
  const sy = (img.naturalHeight - minSide) / 2;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas não disponível");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("toBlob falhou"))),
      "image/jpeg",
      quality,
    );
  });
}

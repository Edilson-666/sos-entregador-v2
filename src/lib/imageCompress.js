// Comprime imagens no navegador antes do upload.
// Fotos de câmera de celular são grandes (3–10 MB) e costumam falhar no envio
// em redes móveis/WebViews; redimensionamos para no máximo 1600px e
// re-codificamos em JPEG. Se algo der errado, o arquivo original é usado.
export async function compressImage(file, maxDim = 1600, quality = 0.82) {
  if (!file || !file.type || !file.type.startsWith("image/")) return file;
  try {
    const bitmapUrl = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = bitmapUrl;
    });
    URL.revokeObjectURL(bitmapUrl);

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(img, 0, 0, w, h);

    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "foto.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
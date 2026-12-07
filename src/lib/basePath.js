// O site pode ser publicado numa subpasta (ex.: GitHub Pages em /sos-entregador-v2/).
// Use appUrl("/rota") sempre que precisar de um endereço absoluto do app.
export const BASE_PATH = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");

export function appUrl(path = "/") {
  if (/^https?:\/\//i.test(path)) return path;
  const p = path.startsWith("/") ? path : `/${path}`;
  if (BASE_PATH && (p === BASE_PATH || p.startsWith(`${BASE_PATH}/`))) return p;
  return `${BASE_PATH}${p}`;
}

// Remove a subpasta de um caminho (útil para comparar rotas).
export function stripBase(path = "/") {
  if (BASE_PATH && path.startsWith(BASE_PATH)) return path.slice(BASE_PATH.length) || "/";
  return path;
}

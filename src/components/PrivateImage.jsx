import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import { Image } from "@/components/ui/image";

// Documentos novos ficam na pasta privada e são guardados só pelo caminho
// ("<id do usuário>/<arquivo>"). Documentos antigos ainda têm o link completo.
export const isPrivatePath = (src) => !!src && !/^(https?:|blob:|data:)/i.test(src);

/** Gera um link temporário para um documento da pasta privada. */
export function usePrivateUrl(src) {
  const [url, setUrl] = useState(isPrivatePath(src) ? null : src);
  useEffect(() => {
    let alive = true;
    if (!isPrivatePath(src)) {
      setUrl(src);
      return undefined;
    }
    setUrl(null);
    api.integrations.Core.CreateFileSignedUrl({ path: src })
      .then(({ signed_url }) => { if (alive) setUrl(signed_url); })
      .catch(() => { if (alive) setUrl(null); });
    return () => { alive = false; };
  }, [src]);
  return url;
}

/** Imagem que funciona com documento privado (caminho) ou link público. */
export default function PrivateImage({ src, ...props }) {
  const url = usePrivateUrl(src);
  if (!url) return <div className="w-full h-full animate-pulse bg-muted/40" />;
  return <Image src={url} {...props} />;
}

// Cliente usado pelas funções de servidor (Edge Functions do Supabase).
//
//   const app = createClientFromRequest(req);
//   const user = await app.auth.me();                 // usuário que chamou
//   await app.entities.X.filter(...)                  // com as permissões do usuário
//   await app.asServiceRole.entities.X.create(...)    // acesso total (servidor)
//   await app.asServiceRole.integrations.Core.SendEmail({ to, subject, body })
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
// @ts-ignore módulo JavaScript compartilhado com o site
import { createEntities, fromRow } from "./entities.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

let serviceClient: SupabaseClient | null = null;
function getServiceClient() {
  if (!serviceClient) {
    serviceClient = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return serviceClient;
}

export const SITE_URL = (Deno.env.get("SITE_URL") || "").replace(/\/+$/, "");

// Envio de e-mail pelo Resend (https://resend.com). Configure os segredos
// RESEND_API_KEY e EMAIL_FROM no Supabase. Sem eles, o envio falha com uma
// mensagem clara (o app continua funcionando).
async function sendEmail({ to, subject, body }: { to: string; subject: string; body: string }) {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM") || "SOS Entregador <onboarding@resend.dev>";
  if (!key) throw new Error("Envio de e-mail não configurado (RESEND_API_KEY)");
  const html = /<[a-z][\s\S]*>/i.test(body) ? body : body.replace(/\n/g, "<br>");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!res.ok) throw new Error(`Falha no envio de e-mail: HTTP ${res.status} ${await res.text()}`);
  return { ok: true };
}

export function createClientFromRequest(req: Request) {
  const authHeader = req.headers.get("authorization") || "";
  const jwt = authHeader.replace(/^Bearer\s+/i, "");
  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { authorization: authHeader || `Bearer ${ANON_KEY}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const service = getServiceClient();

  let mePromise: Promise<Record<string, unknown> | null> | null = null;
  async function me() {
    if (!jwt || jwt === ANON_KEY) return null;
    if (!mePromise) {
      mePromise = (async () => {
        const { data, error } = await service.auth.getUser(jwt);
        if (error || !data?.user) return null;
        const { data: profile } = await service.from("users").select("*").eq("id", data.user.id).maybeSingle();
        if (!profile) return { id: data.user.id, email: data.user.email, role: "user" };
        return fromRow(profile);
      })();
    }
    return mePromise;
  }

  return {
    auth: { me },
    entities: createEntities(userClient),
    asServiceRole: {
      entities: createEntities(service),
      integrations: { Core: { SendEmail: sendEmail } },
      supabase: service,
    },
  };
}

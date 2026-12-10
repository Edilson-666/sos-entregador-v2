// Ponto de entrada único das funções de servidor do SOS Entregador.
// O site chama: POST /functions/v1/api  { "fn": "<nome>", "payload": { ... } }
import accountDelete from './handlers/accountDelete.ts';
import adminAlertRemove from './handlers/adminAlertRemove.ts';
import adminAlertsList from './handlers/adminAlertsList.ts';
import adminGetUserDetail from './handlers/adminGetUserDetail.ts';
import adminProtectDocuments from './handlers/adminProtectDocuments.ts';
import adminUserDelete from './handlers/adminUserDelete.ts';
import benefitList from './handlers/benefitList.ts';
import benefitMetrics from './handlers/benefitMetrics.ts';
import benefitPublish from './handlers/benefitPublish.ts';
import benefitTrack from './handlers/benefitTrack.ts';
import inviteMessageGet from './handlers/inviteMessageGet.ts';
import locationTokenCreate from './handlers/locationTokenCreate.ts';
import locationTokenRevoke from './handlers/locationTokenRevoke.ts';
import locationUpdate from './handlers/locationUpdate.ts';
import proximityAlertCreate from './handlers/proximityAlertCreate.ts';
import proximityAlertDetail from './handlers/proximityAlertDetail.ts';
import proximityAlertEnd from './handlers/proximityAlertEnd.ts';
import proximityAlertList from './handlers/proximityAlertList.ts';
import proximityAlertReact from './handlers/proximityAlertReact.ts';
import pushAdminTest from './handlers/pushAdminTest.ts';
import pushRegister from './handlers/pushRegister.ts';
import pushTest from './handlers/pushTest.ts';
import regionalAlertEstimate from './handlers/regionalAlertEstimate.ts';
import regionalAlertSend from './handlers/regionalAlertSend.ts';
import sosAdminNotify from './handlers/sosAdminNotify.ts';
import sosNearbyDrivers from './handlers/sosNearbyDrivers.ts';
import sosNotifyNearby from './handlers/sosNotifyNearby.ts';
import sosTestPush from './handlers/sosTestPush.ts';
import verificationReview from './handlers/verificationReview.ts';
import verificationSubmit from './handlers/verificationSubmit.ts';

const HANDLERS: Record<string, (req: Request) => Promise<Response>> = {
  accountDelete,
  adminAlertRemove,
  adminAlertsList,
  adminGetUserDetail,
  adminProtectDocuments,
  adminUserDelete,
  benefitList,
  benefitMetrics,
  benefitPublish,
  benefitTrack,
  inviteMessageGet,
  locationTokenCreate,
  locationTokenRevoke,
  locationUpdate,
  proximityAlertCreate,
  proximityAlertDetail,
  proximityAlertEnd,
  proximityAlertList,
  proximityAlertReact,
  pushAdminTest,
  pushRegister,
  pushTest,
  regionalAlertEstimate,
  regionalAlertSend,
  sosAdminNotify,
  sosNearbyDrivers,
  sosNotifyNearby,
  sosTestPush,
  verificationReview,
  verificationSubmit,
};

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
};

function withCors(res: Response) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, headers });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return withCors(Response.json({ error: "Use POST" }, { status: 405 }));

  let body: { fn?: string; payload?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return withCors(Response.json({ error: "JSON inválido" }, { status: 400 }));
  }
  const handler = body.fn ? HANDLERS[body.fn] : undefined;
  if (!handler) return withCors(Response.json({ error: `Função desconhecida: ${body.fn}` }, { status: 404 }));

  const inner = new Request(req.url, {
    method: "POST",
    headers: req.headers,
    body: JSON.stringify(body.payload ?? {}),
  });
  try {
    return withCors(await handler(inner));
  } catch (e) {
    console.error(`[${body.fn}]`, e);
    return withCors(Response.json({ error: (e as Error)?.message || String(e) }, { status: 500 }));
  }
});

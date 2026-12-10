// Quem pode usar o app: o admin, o líder estadual, ou quem o admin aprovou.
// Mesma regra da tela de espera do app (src/components/ApprovalGate.jsx) e da
// função public.is_approved() do banco. As três precisam andar juntas.
export function isApproved(user: { role?: string; status_verificacao?: string } | null | undefined) {
  if (!user) return false;
  return user.role === "admin" || user.role === "lider_estadual" || user.status_verificacao === "verificado";
}

export function notApprovedResponse() {
  return Response.json(
    { error: "Seu cadastro ainda não foi aprovado pelo administrador." },
    { status: 403 },
  );
}

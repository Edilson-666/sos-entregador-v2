import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { Loader2 } from "lucide-react";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";

// Confirmação de exclusão de conta — visível apenas ao Administrador Principal
// (validado no backend pela função adminUserDelete).
export default function DeleteUserDialog({ user, open, onOpenChange }) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [motivo, setMotivo] = useState("");
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      const res = await api.functions.invoke("adminUserDelete", { user_id: user.id, motivo });
      const mode = res.data?.mode;
      toast({
        title: mode === "desativada" ? "Conta desativada" : "Conta excluída",
        description: mode === "desativada"
          ? "A conta foi desativada e os dados pessoais removidos."
          : "A conta e os dados pessoais foram removidos. A ação foi registrada no log administrativo.",
      });
      onOpenChange(false);
      navigate("/admin");
    } catch (e) {
      toast({
        title: "Erro ao excluir conta",
        description: e?.response?.data?.error || e?.message || "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!deleting) onOpenChange(o); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir conta?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação removerá a conta e os dados que podem ser eliminados de acordo com a política de privacidade e retenção da plataforma.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Textarea
          placeholder="Motivo (opcional)"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          className="min-h-20 text-sm"
        />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>CANCELAR</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => { e.preventDefault(); confirmDelete(); }}
            disabled={deleting}
            className="bg-red-600 hover:bg-red-700"
          >
            {deleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            EXCLUIR DEFINITIVAMENTE
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
import React from "react";
import { cn } from "@/lib/utils";
import { ShieldCheck } from "lucide-react";

const sizes = {
  sm: { box: "w-8 h-8 text-xs", badge: "w-3.5 h-3.5 -right-0.5 -bottom-0.5" },
  md: { box: "w-12 h-12 text-base", badge: "w-5 h-5 -right-0.5 -bottom-0.5" },
  lg: { box: "w-20 h-20 text-2xl", badge: "w-7 h-7 -right-1 -bottom-1" },
};

export default function UserAvatar({ user, name, foto, verified, size = "md", showBadge = true, className }) {
  const displayName = name || user?.nome_preferido || user?.nome_completo || user?.full_name || "U";
  const src = foto || user?.foto;
  const isVerified = verified !== undefined ? verified : user?.status_verificacao === "verificado";
  const s = sizes[size] || sizes.md;
  return (
    <div className={cn("relative inline-block", className)}>
      {src ? (
        <img src={src} alt="" className={cn("rounded-full object-cover ring-1 ring-border", s.box)} />
      ) : (
        <div className={cn("rounded-full bg-muted flex items-center justify-center font-bold text-foreground", s.box)}>
          {displayName[0]?.toUpperCase()}
        </div>
      )}
      {showBadge && isVerified && (
        <span className={cn("absolute bg-green-500 text-white rounded-full flex items-center justify-center ring-2 ring-background", s.badge)} title="Entregador verificado">
          <ShieldCheck className="w-2/3 h-2/3" />
        </span>
      )}
    </div>
  );
}
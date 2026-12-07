import React, { useState } from "react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const optVal = (o) => (typeof o === "string" ? o : o.value);
const optLabel = (o) => (typeof o === "string" ? o : o.label);

/**
 * Single-select bottom sheet (vaul) that replaces native <select> on mobile WebViews.
 * Accepts options as strings or { value, label } objects.
 */
export default function SheetSelect({
  value,
  onChange,
  options = [],
  placeholder = "Selecionar",
  title = "Selecione",
  buttonClassName,
  disabled,
}) {
  const [open, setOpen] = useState(false);
  const found = options.find((o) => optVal(o) === value);
  const display = found ? optLabel(found) : placeholder;
  const isPlaceholder = !found || value === "" || value == null;

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={cn(
          "w-full h-12 px-3 rounded-lg border border-input bg-background text-sm flex items-center justify-between text-left",
          disabled && "opacity-50",
          buttonClassName
        )}
      >
        <span className={cn("truncate", isPlaceholder ? "text-muted-foreground" : "")}>{display}</span>
        <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
      </button>

      <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[75vh]">
          <DrawerHeader className="text-left pb-2">
            <DrawerTitle>{title}</DrawerTitle>
          </DrawerHeader>
          <div className="overflow-y-auto px-2 pb-6 max-h-[60vh]">
            {options.map((o) => {
              const v = optVal(o);
              const l = optLabel(o);
              const sel = v === value;
              return (
                <button
                  key={String(v)}
                  type="button"
                  onClick={() => {
                    onChange(v);
                    setOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 h-12 rounded-lg flex items-center justify-between text-sm",
                    sel ? "bg-red-600/15 text-red-500 font-medium" : "hover:bg-muted"
                  )}
                >
                  <span className={cn("truncate", !sel && !v && "text-muted-foreground")}>{l}</span>
                  {sel && <Check className="w-4 h-4 flex-shrink-0 ml-2" />}
                </button>
              );
            })}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
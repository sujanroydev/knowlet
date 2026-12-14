import { useEffect, useRef, useState } from "react";
import { ChevronDown, Crown, KeyRound } from "lucide-react";
import { toast } from "sonner";

import { MODELS } from "@/config/ai";
import { useAuth } from "@/context/AuthContext";
import { useKnowva } from "@/context/KnowvaContext";

interface ModelSelectorProps {
  align?: "left" | "right";
}

export function ModelSelector({ align = "left" }: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const selectorRef = useRef<HTMLDivElement>(null);

  const { user } = useAuth();
  const {
    model,
    setModel,
    hasCustomApiKey,
    customGemini,
    setIsApiKeyModalOpen,
  } = useKnowva();

  const canUsePremium = hasCustomApiKey || user?.role === "admin";
  const customModelId = customGemini.customModel.trim();
  const showCustomModelOption =
    hasCustomApiKey &&
    Boolean(customModelId) &&
    !MODELS.some((m) => m.value === customModelId);

  useEffect(() => {
    function handleOutsideClick(event: PointerEvent) {
      if (
        selectorRef.current &&
        !selectorRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, []);

  return (
    <div ref={selectorRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 rounded-md px-2 py-1 text-sm text-accent-foreground hover:bg-muted"
      >
        <span>Model</span>
        {hasCustomApiKey && (
          <span
            className="h-1.5 w-1.5 rounded-full bg-green-500"
            title="Custom Gemini API active"
          />
        )}
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          className={`absolute ${
            align === "right" ? "right-0" : "left-0"
          } z-50 mt-1 w-56 overflow-hidden rounded-md border border-border bg-card shadow-lg`}
        >
          {showCustomModelOption && (
            <button
              type="button"
              onClick={() => {
                setModel(customModelId);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition ${
                model === customModelId
                  ? "bg-primary-foreground text-primary font-medium"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <span className="truncate">{customModelId}</span>
              <span className="ml-2 shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                Custom
              </span>
            </button>
          )}

          {MODELS.map((m) => (
            <button
              type="button"
              key={m.value}
              onClick={() => {
                if (m.premium && !canUsePremium) {
                  toast.warning(
                    "You don't have access of this model. Add a custom Gemini API key to unlock it.",
                  );
                  return;
                }
                setModel(m.value);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition ${
                model === m.value
                  ? "bg-primary-foreground text-primary font-medium"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <span>{m.label}</span>
              {m.premium && !canUsePremium && (
                <Crown
                  className="h-3.5 w-3.5 text-amber-500"
                  aria-label="Pro model"
                />
              )}
            </button>
          ))}

          <div className="border-t border-border">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setIsApiKeyModalOpen(true);
              }}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-foreground transition hover:bg-muted"
            >
              <span className="flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                Custom Gemini API
              </span>

              {hasCustomApiKey && (
                <span className="rounded-full bg-green-500/15 px-1.5 py-0.5 text-[10px] font-medium text-green-600 dark:text-green-400">
                  Active
                </span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

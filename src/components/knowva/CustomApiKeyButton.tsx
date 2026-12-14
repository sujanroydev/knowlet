"use client";

import { KeyRound } from "lucide-react";

import { useKnowva } from "@/context/KnowvaContext";

interface CustomApiKeyButtonProps {
  variant?: "header" | "toolbar";
}

export function CustomApiKeyButton({
  variant = "header",
}: CustomApiKeyButtonProps) {
  const { hasCustomApiKey, setIsApiKeyModalOpen } = useKnowva();

  if (variant === "toolbar") {
    return (
      <button
        type="button"
        onClick={() => setIsApiKeyModalOpen(true)}
        title={
          hasCustomApiKey
            ? "Custom Gemini API active (click to configure)"
            : "Use custom Gemini API key"
        }
        className={`ml-auto flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
          hasCustomApiKey
            ? "border-green-500/40 bg-green-500/10 text-green-600 dark:text-green-400"
            : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <KeyRound className="h-3.5 w-3.5" />
        <span>{hasCustomApiKey ? "Custom API" : "API Key"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setIsApiKeyModalOpen(true)}
      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
        hasCustomApiKey
          ? "border-green-500/40 bg-green-500/10 text-green-600 dark:text-green-400"
          : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <KeyRound className="h-3.5 w-3.5" />
      <span>{hasCustomApiKey ? "Custom API Active" : "Custom API"}</span>
    </button>
  );
}

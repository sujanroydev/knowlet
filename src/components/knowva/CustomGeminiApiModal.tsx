"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { verifyCustomGeminiApiKey } from "@/actions/knowva";
import { useKnowva } from "@/context/KnowvaContext";

export default function CustomGeminiApiModal() {
  const { isApiKeyModalOpen, setIsApiKeyModalOpen } = useKnowva();

  if (!isApiKeyModalOpen) return null;

  return (
    <CustomGeminiApiModalContent
      onClose={() => setIsApiKeyModalOpen(false)}
    />
  );
}

function CustomGeminiApiModalContent({ onClose }: { onClose: () => void }) {
  const { customGemini, saveCustomGemini, clearCustomGemini } = useKnowva();

  const [enabled, setEnabled] = useState(() =>
    customGemini.apiKey ? customGemini.enabled : true,
  );
  const [apiKey, setApiKey] = useState(customGemini.apiKey);
  const [customModel, setCustomModel] = useState(customGemini.customModel);
  const [showKey, setShowKey] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleVerify = async () => {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      toast.error("Please enter a Gemini API key first.");
      return;
    }

    setVerifying(true);
    setVerifyStatus(null);

    try {
      const result = await verifyCustomGeminiApiKey({
        apiKey: trimmedKey,
        model: customModel.trim() || undefined,
      });

      if (result.valid) {
        setVerifyStatus({
          ok: true,
          message: "Gemini API key verified successfully.",
        });
        toast.success("Gemini API key verified");
      } else {
        const message = result.error || "Failed to verify API key.";
        setVerifyStatus({ ok: false, message });
        toast.error(message);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to verify API key.";
      setVerifyStatus({ ok: false, message });
      toast.error(message);
    } finally {
      setVerifying(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedKey = apiKey.trim();
    if (enabled && !trimmedKey) {
      toast.error("Enter a Gemini API key or disable custom API.");
      return;
    }

    saveCustomGemini({
      enabled: Boolean(enabled && trimmedKey),
      apiKey: trimmedKey,
      customModel: customModel.trim(),
    });

    toast.success(
      enabled && trimmedKey
        ? "Custom Gemini API enabled"
        : "Using default Gemini API",
    );
    onClose();
  };

  const handleClear = () => {
    clearCustomGemini();
    toast.success("Custom Gemini API key removed");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-gemini-api-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <KeyRound className="h-4 w-4" />
            </div>

            <div>
              <h2
                id="custom-gemini-api-title"
                className="text-base font-semibold"
              >
                Custom Gemini API
              </h2>
              <p className="text-xs text-muted-foreground">
                Use your own Google Gemini API key for Knowva &amp; Resource
                Generator.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          {/* Enable Toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5">
            <div>
              <span className="text-sm font-medium">
                Use custom Gemini API key
              </span>
              <p className="text-xs text-muted-foreground">
                Unlocks all models using your own API quota.
              </p>
            </div>

            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
          </label>

          {/* API Key Input */}
          <div>
            <label
              htmlFor="custom-gemini-api-key"
              className="mb-1.5 block text-xs font-medium text-muted-foreground"
            >
              Gemini API Key
            </label>

            <div className="relative">
              <input
                id="custom-gemini-api-key"
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setVerifyStatus(null);
                }}
                placeholder="AIza..."
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 pr-10 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              />

              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="absolute inset-y-0 right-2.5 flex items-center text-muted-foreground hover:text-foreground"
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Optional Custom Model */}
          <div>
            <label
              htmlFor="custom-gemini-model"
              className="mb-1.5 block text-xs font-medium text-muted-foreground"
            >
              Custom Model ID{" "}
              <span className="font-normal opacity-75">(optional)</span>
            </label>

            <input
              id="custom-gemini-model"
              type="text"
              value={customModel}
              onChange={(e) => {
                setCustomModel(e.target.value);
                setVerifyStatus(null);
              }}
              placeholder="e.g. gemini-2.5-pro or gemini-2.5-flash"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            />

            <p className="mt-1 text-[11px] text-muted-foreground">
              Leave blank to pick from the Model selector dropdown.
            </p>
          </div>

          {verifyStatus && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                verifyStatus.ok
                  ? "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400"
                  : "border-destructive/30 bg-destructive/10 text-destructive"
              }`}
            >
              {verifyStatus.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{verifyStatus.message}</span>
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Your API key is stored locally in your browser and is only sent with
            your AI requests.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleVerify}
                disabled={verifying || !apiKey.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                {verifying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Test Key
              </button>

              {customGemini.apiKey && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-destructive transition hover:bg-destructive/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-3.5 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="rounded-xl bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-sm transition hover:opacity-90"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

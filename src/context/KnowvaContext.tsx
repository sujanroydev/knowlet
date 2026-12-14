"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import type { Message, Chat, Mode, NewMessage } from "@/types/knowva";

import { DEFAULT_MODEL, isPremiumModel, ModelId } from "@/config/ai";
import { useAuth } from "@/context/AuthContext";

export interface CustomGeminiConfig {
  enabled: boolean;
  apiKey: string;
  customModel: string;
}

const CUSTOM_GEMINI_STORAGE_KEY = "knowlet-custom-gemini-api";
const CUSTOM_GEMINI_EVENT = "knowlet-custom-gemini-change";

const DEFAULT_CUSTOM_GEMINI: CustomGeminiConfig = {
  enabled: false,
  apiKey: "",
  customModel: "",
};

let cachedRawConfig: string | null | undefined;
let cachedParsedConfig: CustomGeminiConfig = DEFAULT_CUSTOM_GEMINI;

function getCustomGeminiSnapshot(): CustomGeminiConfig {
  if (typeof window === "undefined") return DEFAULT_CUSTOM_GEMINI;

  try {
    const raw = localStorage.getItem(CUSTOM_GEMINI_STORAGE_KEY);
    if (raw === cachedRawConfig) {
      return cachedParsedConfig;
    }

    cachedRawConfig = raw;
    if (!raw) {
      cachedParsedConfig = DEFAULT_CUSTOM_GEMINI;
      return cachedParsedConfig;
    }

    const parsed = JSON.parse(raw) as Partial<CustomGeminiConfig>;
    cachedParsedConfig = {
      enabled: Boolean(parsed.enabled),
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      customModel:
        typeof parsed.customModel === "string" ? parsed.customModel : "",
    };
    return cachedParsedConfig;
  } catch {
    cachedRawConfig = null;
    cachedParsedConfig = DEFAULT_CUSTOM_GEMINI;
    return cachedParsedConfig;
  }
}

function getServerCustomGeminiSnapshot(): CustomGeminiConfig {
  return DEFAULT_CUSTOM_GEMINI;
}

function subscribeCustomGemini(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CUSTOM_GEMINI_STORAGE_KEY) {
      callback();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(CUSTOM_GEMINI_EVENT, callback);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CUSTOM_GEMINI_EVENT, callback);
  };
}

type OnMessageClick = (message: Message) => void;

interface KnowvaState {
  isResponding: boolean;
  chatId: string | null;
  messageId: string | null;
  parentMessageId: string | null;
  model: ModelId;
  mode: Mode;
  currentMessage: NewMessage | null;
  messages: Message[];
  chats: Chat[];

  customGemini: CustomGeminiConfig;
  customApiKey: string | undefined;
  hasCustomApiKey: boolean;
  isApiKeyModalOpen: boolean;

  setIsResponding: Dispatch<SetStateAction<boolean>>;
  setChatId: Dispatch<SetStateAction<string | null>>;
  setMessageId: Dispatch<SetStateAction<string | null>>;
  setParentMessageId: Dispatch<SetStateAction<string | null>>;
  setModel: Dispatch<SetStateAction<ModelId>>;
  setMode: Dispatch<SetStateAction<Mode>>;
  setCurrentMessage: Dispatch<SetStateAction<NewMessage | null>>;
  setMessages: Dispatch<SetStateAction<Message[]>>;
  setChats: Dispatch<SetStateAction<Chat[]>>;

  saveCustomGemini: (config: CustomGeminiConfig) => void;
  clearCustomGemini: () => void;
  setIsApiKeyModalOpen: Dispatch<SetStateAction<boolean>>;

  onMessageClick?: OnMessageClick;
  setOnMessageClick: Dispatch<SetStateAction<OnMessageClick | undefined>>;
}

const KnowvaContext = createContext<KnowvaState | null>(null);

export function KnowvaProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [isResponding, setIsResponding] = useState(false);

  const [chatId, setChatId] = useState<string | null>(null);
  const [messageId, setMessageId] = useState<string | null>(null);
  const [parentMessageId, setParentMessageId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("chat");
  const [selectedModel, setSelectedModel] = useState<ModelId | null>(null);

  const [currentMessage, setCurrentMessage] = useState<NewMessage | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);

  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  const [onMessageClick, setOnMessageClick] = useState<OnMessageClick>();

  const customGemini = useSyncExternalStore(
    subscribeCustomGemini,
    getCustomGeminiSnapshot,
    getServerCustomGeminiSnapshot,
  );

  const customApiKey =
    customGemini.enabled && customGemini.apiKey.trim()
      ? customGemini.apiKey.trim()
      : undefined;
  const hasCustomApiKey = Boolean(customApiKey);

  const model: ModelId =
    selectedModel ??
    (hasCustomApiKey && customGemini.customModel.trim()
      ? customGemini.customModel.trim()
      : DEFAULT_MODEL);

  const setModel: Dispatch<SetStateAction<ModelId>> = (value) => {
    setSelectedModel((prev) => {
      const current =
        prev ??
        (hasCustomApiKey && customGemini.customModel.trim()
          ? customGemini.customModel.trim()
          : DEFAULT_MODEL);
      return typeof value === "function" ? value(current) : value;
    });
  };

  const resetUnauthorizedModelIfNeeded = (willHaveCustomKey: boolean) => {
    if (
      !willHaveCustomKey &&
      user?.role !== "admin" &&
      isPremiumModel(model)
    ) {
      setSelectedModel(DEFAULT_MODEL);
    }
  };

  const saveCustomGemini = (config: CustomGeminiConfig) => {
    const normalized: CustomGeminiConfig = {
      enabled: Boolean(config.enabled),
      apiKey: config.apiKey.trim(),
      customModel: config.customModel.trim(),
    };

    try {
      localStorage.setItem(
        CUSTOM_GEMINI_STORAGE_KEY,
        JSON.stringify(normalized),
      );
      window.dispatchEvent(new Event(CUSTOM_GEMINI_EVENT));
    } catch {
      // Ignore storage quota errors
    }

    const willHaveCustomKey = Boolean(normalized.enabled && normalized.apiKey);

    if (willHaveCustomKey && normalized.customModel) {
      setSelectedModel(normalized.customModel);
    } else {
      resetUnauthorizedModelIfNeeded(willHaveCustomKey);
    }
  };

  const clearCustomGemini = () => {
    try {
      localStorage.removeItem(CUSTOM_GEMINI_STORAGE_KEY);
      window.dispatchEvent(new Event(CUSTOM_GEMINI_EVENT));
    } catch {
      // Ignore storage errors
    }

    resetUnauthorizedModelIfNeeded(false);
  };

  return (
    <KnowvaContext.Provider
      value={{
        isResponding,
        chatId,
        messageId,
        parentMessageId,
        model,
        mode,
        currentMessage,
        messages,
        chats,

        customGemini,
        customApiKey,
        hasCustomApiKey,
        isApiKeyModalOpen,

        setIsResponding,
        setChatId,
        setMessageId,
        setParentMessageId,
        setModel,
        setMode,
        setCurrentMessage,
        setMessages,
        setChats,

        saveCustomGemini,
        clearCustomGemini,
        setIsApiKeyModalOpen,

        onMessageClick,
        setOnMessageClick,
      }}
    >
      {children}
    </KnowvaContext.Provider>
  );
}

export function useKnowva() {
  const ctx = useContext(KnowvaContext);

  if (!ctx) {
    throw new Error("useKnowva must be used inside KnowvaProvider");
  }

  return ctx;
}

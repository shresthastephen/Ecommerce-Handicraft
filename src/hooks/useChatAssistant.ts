import { useCallback, useEffect, useState } from "react";
import { useMatch } from "react-router-dom";
import API from "../routes/api";

export interface RecommendedProduct {
  product_id: number;
  name: string;
  price: number;
  original_price?: number;
  material?: string;
  dimensions?: string;
  weight?: string;
  quantity: number;
  category_name?: string;
  image?: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedProducts?: RecommendedProduct[];
  isError?: boolean;
}

const CHAT_STORAGE_KEY = "shrestha_assistant_history";

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Namaste! Welcome to Shrestha Handicraft. Ask me about our handcrafted copper & bronze statues, prices, dimensions, stock, or store policies (in English or Nepali).",
};

export function useChatAssistant() {
  const productMatch = useMatch("/product/:productId");
  const activeProductId = productMatch?.params?.productId
    ? Number(productMatch.params.productId)
    : null;

  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(CHAT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore invalid session storage
    }
    return [WELCOME_MESSAGE];
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
      };

      const historyPayload = messages
        .filter((m) => m.id !== "welcome" && !m.isError)
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [...prev, userMessage]);
      setLoading(true);
      setError(null);

      try {
        const res = await API.post("/chat", {
          message: trimmed,
          history: historyPayload,
          productId:
            activeProductId && Number.isInteger(activeProductId)
              ? activeProductId
              : undefined,
        });

        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: res.data.reply,
          recommendedProducts: Array.isArray(res.data.recommendedProducts)
            ? res.data.recommendedProducts
            : [],
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err: unknown) {
        const msg =
          (
            err as {
              response?: { data?: { error?: string } };
              message?: string;
            }
          )?.response?.data?.error ||
          "Unable to reach the shopping assistant right now. Please try again.";

        setError(msg);
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            content: msg,
            isError: true,
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [activeProductId, loading, messages],
  );

  const clearHistory = useCallback(() => {
    setMessages([WELCOME_MESSAGE]);
    setError(null);
    try {
      sessionStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return {
    isOpen,
    setIsOpen,
    messages,
    loading,
    error,
    sendMessage,
    clearHistory,
    activeProductId,
  };
}

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  MessageCircle,
  X,
  Send,
  Sparkles,
  Loader2,
  Trash2,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { useChatAssistant } from "../../hooks/useChatAssistant";

const BASE_API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const DEFAULT_SUGGESTIONS = [
  "Do you have copper Ganesh statues?",
  "Show me Buddha statues under Rs. 10,000",
  "What is the difference between copper and brass?",
  "Do you offer delivery?",
  "Tell me about your handicraft manufacturing process",
];

export function ShoppingAssistant() {
  const {
    isOpen,
    setIsOpen,
    messages,
    loading,
    sendMessage,
    clearHistory,
    activeProductId,
  } = useChatAssistant();

  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages, loading]);

  const suggestions = activeProductId
    ? [
        "What are the dimensions of this statue?",
        ...DEFAULT_SUGGESTIONS.slice(0, 3),
      ]
    : DEFAULT_SUGGESTIONS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input;
    setInput("");
    sendMessage(text);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40">
      {/* Expandable Chat Window */}
      {isOpen && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[78vh] bg-white rounded-2xl shadow-2xl border border-yellow-500/40 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gold-gradient px-4 py-3 flex items-center justify-between text-black shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/80 flex items-center justify-center shadow-sm">
                <Sparkles className="h-5 w-5 text-yellow-700" />
              </div>
              <div>
                <h3 className="font-semibold text-sm leading-tight">
                  Shrestha Assistant
                </h3>
                <p className="text-[11px] text-black/80">
                  Handcrafted Statue Guide
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearHistory}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="p-1.5 rounded-lg hover:bg-black/10 transition"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="p-1.5 rounded-lg hover:bg-black/10 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap shadow-sm ${
                    msg.role === "user"
                      ? "bg-yellow-500 text-black font-medium rounded-br-sm"
                      : msg.isError
                        ? "bg-red-50 text-red-700 border border-red-200 rounded-bl-sm flex items-start gap-2"
                        : "bg-white text-gray-800 border border-gray-200 rounded-bl-sm"
                  }`}
                >
                  {msg.isError && (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{msg.content}</span>
                </div>

                {/* Product Recommendations */}
                {msg.recommendedProducts &&
                  msg.recommendedProducts.length > 0 && (
                    <div className="mt-2 w-[90%] space-y-2">
                      {msg.recommendedProducts.map((product) => (
                        <Link
                          key={product.product_id}
                          to={product.url}
                          onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 p-2.5 bg-white border border-gray-200 rounded-xl hover:border-yellow-500 hover:shadow-md transition group"
                        >
                          {product.image ? (
                            <img
                              src={`${BASE_API_ORIGIN}${product.image}`}
                              alt={product.name}
                              className="w-14 h-14 object-cover rounded-lg bg-gray-100 shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-lg bg-gray-100 shrink-0" />
                          )}

                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-yellow-700">
                              {product.name}
                            </p>
                            <p className="text-xs text-gray-500 truncate capitalize">
                              {product.material || "Handcrafted"}
                              {product.dimensions
                                ? ` • ${product.dimensions}"`
                                : ""}
                            </p>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-xs font-bold text-yellow-700">
                                NPR {product.price.toLocaleString()}
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                                  product.quantity > 0
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-600"
                                }`}
                              >
                                {product.quantity > 0
                                  ? "In Stock"
                                  : "Out of Stock"}
                              </span>
                            </div>
                          </div>

                          <ExternalLink className="h-4 w-4 text-gray-400 group-hover:text-yellow-600 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {/* Suggested Questions (shown when conversation just started) */}
            {messages.length <= 1 && !loading && (
              <div className="pt-1">
                <p className="text-xs font-medium text-gray-500 mb-2">
                  Suggested questions:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-left text-xs px-2.5 py-1.5 rounded-full bg-white border border-yellow-500/50 text-gray-700 hover:bg-yellow-50 hover:border-yellow-600 transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="flex items-start">
                <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-sm text-gray-500 flex items-center gap-2 shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-yellow-600" />
                  <span>Finding store details...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-gray-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about statues, prices, or care..."
              maxLength={1000}
              disabled={loading}
              className="flex-1 text-sm px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent disabled:bg-gray-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-gold-gradient text-black hover:opacity-90 transition disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? "Close AI assistant" : "Open AI assistant"}
          className="h-14 w-14 rounded-full bg-gold-gradient text-black shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center border border-yellow-600/30"
        >
          {isOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <MessageCircle className="h-6 w-6" />
          )}
        </button>
      </div>
    </div>
  );
}

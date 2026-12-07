import { useEffect, useRef, useState } from "react";
import { apiRequest } from "./api/client";

const suggestedQuestions = [
    "What fruits and vegetables are in stock?",
    "Help me plan a simple breakfast",
    "Is rice available?"
];

export default function ShoppingAssistant() {
    const [isOpen, setIsOpen] = useState(false);
    const [draft, setDraft] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [messages, setMessages] = useState([
        {
            role: "model",
            content: "Hi! I can help you find groceries and make suggestions using the shop catalog."
        }
    ]);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, pending, isOpen]);

    const sendMessage = async (question) => {
        const content = question.trim();
        if (!content || pending || content.length > 1000) return;

        const history = messages.slice(-8).map((message) => ({
            role: message.role,
            content: message.content
        }));

        setMessages((current) => [...current, { role: "user", content }]);
        setDraft("");
        setError("");
        setPending(true);

        try {
            const result = await apiRequest("/chat/assistant", {
                method: "POST",
                body: JSON.stringify({ message: content, history })
            });
            if (typeof result.reply !== "string" || !result.reply.trim()) {
                throw new Error("The shopping assistant returned an empty reply.");
            }
            setMessages((current) => [
                ...current,
                { role: "model", content: result.reply }
            ]);
        } catch (requestError) {
            console.error("Shopping assistant request failed:", requestError);
            setError(requestError.message || "The assistant could not respond. Please try again.");
        } finally {
            setPending(false);
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        sendMessage(draft);
    };

    return (
        <div className="shopping-assistant">
            {isOpen && (
                <section className="shopping-assistant-panel" role="dialog" aria-label="AI Basket shopping assistant">
                    <header className="shopping-assistant-header">
                        <div>
                            <strong>AI Basket Assistant</strong>
                            <span>Ask about products in our shop</span>
                        </div>
                        <button
                            type="button"
                            className="shopping-assistant-close"
                            onClick={() => setIsOpen(false)}
                            aria-label="Close shopping assistant"
                        >
                            ×
                        </button>
                    </header>

                    <div className="shopping-assistant-messages" aria-live="polite">
                        {messages.map((message, index) => (
                            <div
                                key={`${message.role}-${index}`}
                                className={`shopping-assistant-message ${message.role === "user" ? "from-customer" : "from-assistant"}`}
                            >
                                {message.content}
                            </div>
                        ))}
                        {pending && (
                            <div className="shopping-assistant-message from-assistant" role="status">
                                Checking the shop catalog…
                            </div>
                        )}
                        {error && <p className="shopping-assistant-error" role="alert">{error}</p>}
                        {messages.length === 1 && !pending && (
                            <div className="shopping-assistant-suggestions">
                                {suggestedQuestions.map((question) => (
                                    <button
                                        key={question}
                                        type="button"
                                        onClick={() => sendMessage(question)}
                                    >
                                        {question}
                                    </button>
                                ))}
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <form className="shopping-assistant-form" onSubmit={handleSubmit}>
                        <input
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            placeholder="Ask about groceries…"
                            aria-label="Message the shopping assistant"
                            maxLength={1000}
                            disabled={pending}
                        />
                        <button type="submit" disabled={pending || !draft.trim()}>
                            {pending ? "…" : "Send"}
                        </button>
                    </form>
                    <p className="shopping-assistant-privacy">
                        Messages and shop catalog data are processed by Google Gemini. Don’t share personal or payment details.
                    </p>
                </section>
            )}

            <button
                type="button"
                className="shopping-assistant-launcher"
                onClick={() => setIsOpen((open) => !open)}
                aria-expanded={isOpen}
                aria-label={isOpen ? "Close shopping assistant" : "Open AI shopping assistant"}
            >
                {isOpen ? "×" : "✦"}
                {!isOpen && <span>Ask AI</span>}
            </button>
        </div>
    );
}

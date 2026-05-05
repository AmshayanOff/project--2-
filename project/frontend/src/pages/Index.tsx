import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroSection from "@/components/landing/HeroSection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import CTASection from "@/components/landing/CTASection";
import { MessageCircle, Send } from "lucide-react";
import { useState } from "react";

const CHATBOT_API_URL = import.meta.env.VITE_CHATBOT_API_URL ?? "http://localhost:8000/chat";

type Message = {
  role: "user" | "bot";
  text: string;
};

const Index = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: "bot", text: "Hi! I’m MechAlert Assistant. Need help with roadside issues?" },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const onSend = async () => {
    const question = input.trim();
    if (!question || isLoading) return;

    const userMessage: Message = { role: "user", text: question };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    try {
      setIsLoading(true);

      const response = await fetch(CHATBOT_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question }),
      });

      if (!response.ok) {
        const errorPayload = await response.json().catch(() => null);
        const errorDetail = errorPayload?.detail ? `: ${errorPayload.detail}` : "";
        throw new Error(`Chat request failed with status ${response.status}${errorDetail}`);
      }

      const data = await response.json();
      const botReply: Message = {
        role: "bot",
        text: data?.answer || "I couldn't find a response right now. Please try again.",
      };

      setMessages((prev) => [...prev, botReply]);
    } catch (error) {
      console.error("Chatbot API error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: `Sorry, I’m having trouble connecting to the assistant service. ${errorMessage}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mesh font-display fade-in duration-700">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <CTASection />
      <Footer />

      <div className="chatbot-shell">
        <div className="chatbot-card">
          <div className="chatbot-header">
            <div className="chatbot-title">
              <MessageCircle size={18} />
              <span>MechAlert Chatbot</span>
            </div>
          </div>

          <div className="chatbot-messages">
            {messages.map((message, idx) => (
              <div
                key={`${message.role}-${idx}`}
                className={`chatbot-bubble ${message.role === "user" ? "chatbot-bubble-user" : "chatbot-bubble-bot"}`}
              >
                {message.text}
              </div>
            ))}

            {isLoading && (
              <div className="chatbot-bubble chatbot-bubble-bot">Thinking...</div>
            )}
          </div>

          <div className="chatbot-input-row">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSend()}
              disabled={isLoading}
              placeholder="Type your message..."
              className="chatbot-input"
            />
            <button onClick={onSend} disabled={isLoading} className="chatbot-send" aria-label="Send message">
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;

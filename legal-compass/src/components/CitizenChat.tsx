import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Loader2, Info } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function CitizenChat() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello! I am your Legal Help Assistant. I can help answer general questions about the judicial process or guide you through submitting your case." }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!message.trim() || isLoading) return;

    const userMsg = message.trim();
    setMessage("");
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      // For Citizen portal, we use a simpler assistant logic.
      // For now, mirroring the n8n call but could be a dedicated endpoint for "General Help".
      const response = await fetch('https://achi22.app.n8n.cloud/webhook/561e8ab4-1761-49dd-af1d-7f36d8dc7a49', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chatInput: userMsg,
          sessionId: `citizen-${Date.now()}`
        })
      });
      
      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (error) {
      console.error("Legal Help Assistant Error:", error);
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm having trouble connecting to the legal knowledge base. Please try again or consult our FAQ." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white font-sans">
      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-thin scrollbar-thumb-[#E2DDD6]"
      >
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : ''}`}>
            {msg.role === 'assistant' && (
              <div className="w-10 h-10 rounded-xl bg-[#F8F1E3] flex items-center justify-center border border-[#E2DDD6] flex-shrink-0">
                <Bot className="h-5 w-5 text-[#B45309]" />
              </div>
            )}
            <div className={`max-w-[80%] px-6 py-4 rounded-3xl text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'bg-[#B45309] text-white font-bold rounded-tr-none'
                : 'bg-[#F8F1E3] text-[#1F2937] font-medium border border-[#E2DDD6] rounded-tl-none'
            }`}>
              {msg.content}
            </div>
            {msg.role === 'user' && (
              <div className="w-10 h-10 rounded-xl bg-[#1F2937] flex items-center justify-center border border-[#E2DDD6] flex-shrink-0">
                <User className="h-5 w-5 text-white" />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#F8F1E3] flex items-center justify-center border border-[#E2DDD6] flex-shrink-0">
              <Bot className="h-5 w-5 text-[#B45309] animate-pulse" />
            </div>
            <div className="bg-[#F8F1E3] px-6 py-4 rounded-3xl rounded-tl-none border border-[#E2DDD6]">
              <Loader2 className="h-4 w-4 text-[#B45309] animate-spin" />
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-8 border-t border-[#E2DDD6] bg-[#FBFBFB]">
        <div className="relative group">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            rows={1}
            placeholder="How can JusticeBridge help you today?"
            className="w-full bg-white border border-[#E2DDD6] rounded-[2rem] px-8 py-5 pr-20 text-sm font-medium focus:ring-1 focus:ring-[#B45309] focus:border-[#B45309] outline-none transition-all placeholder:text-[#64748B]/30 resize-none min-h-[60px] shadow-sm group-focus-within:shadow-md"
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = target.scrollHeight + 'px';
            }}
          />
          <button 
            onClick={handleSend}
            disabled={!message.trim() || isLoading}
            className="absolute right-3 bottom-2.5 p-4 bg-[#B45309] text-white rounded-2xl hover:bg-[#92400E] disabled:opacity-20 transition-all shadow-lg shadow-[#B45309]/20 font-black uppercase tracking-widest leading-none disabled:shadow-none"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4 flex items-center justify-center gap-4 text-[9px] font-black uppercase tracking-widest text-[#64748B] opacity-40">
          <Info className="h-3 w-3" />
          General Legal Questions Only
        </div>
      </div>
    </div>
  );
}

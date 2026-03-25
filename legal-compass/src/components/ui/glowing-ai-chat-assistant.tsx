"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Paperclip, Link, Code, Mic, Send, Info, Bot, X, User, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAnimatedText } from '@/hooks/use-animated-text';
import { useLocation, matchPath } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { triggerLegalWebhook, analyzeCase } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'react-hot-toast';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const AnimatedMessage = ({ content }: { content: string }) => {
  const animatedText = useAnimatedText(content, "");
  return <p className="whitespace-pre-wrap">{animatedText}</p>;
};

const FloatingAiAssistant = () => {
  const { user } = useAuth();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [charCount, setCharCount] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => `sess-${Date.now()}`);
  
  const location = useLocation();
  const queryClient = useQueryClient();
  
  const maxChars = 2000;
  const chatRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Derive Screen Context
  // ... (getScreenContext stays the same)
  const getScreenContext = () => {
    const isCasePage = matchPath('/case/:id', location.pathname);
    const caseId = isCasePage?.params.id;
    
    if (caseId) {
      const caseData: any = queryClient.getQueryData(['case', caseId]);
      if (caseData) {
        return {
          view: 'Case Detail',
          caseId,
          title: caseData.title,
          summary: caseData.summary,
          priority: caseData.priority,
          score: caseData.priority_score,
          recommendation: caseData.recommendation?.action
        };
      }
    }
    
    if (location.pathname === '/') {
      const cases: any[] = queryClient.getQueryData(['cases']) || [];
      return { 
        view: 'Judge Dashboard', 
        role: 'Judge',
        activeCaseload: cases.length,
        caseTitles: cases.slice(0, 5).map(c => c.title).join(', '),
        summary: `The judge is viewing the dashboard which currently lists ${cases.length} active cases. Recent cases include: ${cases.slice(0, 3).map(c => c.title).join(', ')}.`
      };
    }
    if (location.pathname === '/citizen') {
      return { view: 'Citizen Dashboard', role: 'Citizen' };
    }
    
    return { view: 'General', path: location.pathname };
  };
  
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length <= maxChars) {
      setMessage(value);
      setCharCount(value.length);
    }
  };

  const handleSend = async () => {
    if (!message.trim() || isLoading) return;

    const userMsg = message.trim();
    const context = getScreenContext();
    
    setMessage('');
    setCharCount(0);
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      const isQuestion = userMsg.length < 100 && (userMsg.includes('?') || /^(what|how|who|list|where|can|is|are)/i.test(userMsg));
      const caseId = "CASE_" + Date.now();
      
      let assistantResponse = "";

      if (isQuestion) {
        // Conversational Fallback using "Vision" Context
        if (context.view === 'Judge Dashboard' && (userMsg.toLowerCase().includes('case') || userMsg.toLowerCase().includes('load'))) {
          assistantResponse = `I can see your dashboard. You currently have ${context.activeCaseload} active cases. Key items include: ${context.caseTitles}. How would you like me to help you prioritize them?`;
        } else if (context.view === 'Case Detail') {
          assistantResponse = `I'm currently looking at the case "${context.title}". The priority is ${context.priority} (${context.score}%) and the recommended action is ${context.recommendation}. What specific detail would you like to discuss?`;
        } else {
          assistantResponse = "I am your Judicial Assistant. I can help you analyze cases, summarize legal documents, or manage your current docket. How can I assist you on this page?";
        }
      } else {
        // Phase 1: Local Analysis & Persistence (The formal intake)
        const localAnalysis = await analyzeCase(user?.id || null, userMsg, "Chat Intake", "", "text/plain", caseId);
        toast.success("Analysis Complete");
        assistantResponse = `I have analyzed your submission. \n\n**Case Profile**: ${localAnalysis.title}\n**Priority**: ${localAnalysis.priority_label} (${localAnalysis.priority_score}%)\n\n**Preliminary Summary**: ${localAnalysis.summary}\n\n**Recommended Step**: ${localAnalysis.recommendation.action}\n\nOur system has recorded this in your dashboard archive.`;
      }

      // Phase 2: Production-Level n8n Webhook Intake (Best-effort secondary trigger)
      try {
        const result = await triggerLegalWebhook(userMsg, user?.email || undefined, undefined, { 
          pageContext: context,
          source: 'chatbot',
          shared_case_id: !isQuestion ? caseId : undefined,
          isQuery: isQuestion
        });
        
        // If n8n provides a specialized response, prioritize it
        if (result.data?.response || result.data?.text) {
          assistantResponse = result.data.response || result.data.text;
        }
      } catch (webhookErr) {
        console.warn('External n8n intake blocked (CORS/Network), using local context response:', webhookErr);
      }
      
      setMessages(prev => [...prev, { role: 'assistant', content: assistantResponse }]);
    } catch (error) {
      console.error('Chat processing error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm sorry, I encountered a server error while processing your request. Please check your connection and try again." }]);
      toast.error("Process failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Close chat when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (chatRef.current && !chatRef.current.contains(event.target as Node)) {
        if (!(event.target as HTMLElement).closest('.floating-ai-button')) {
          setIsChatOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Floating 3D Glowing AI Logo */}
      <button 
        className={`floating-ai-button relative w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500 transform shadow-2xl ${
          isChatOpen ? 'rotate-90 scale-90' : 'rotate-0 hover:scale-110'
        }`}
        onClick={() => setIsChatOpen(!isChatOpen)}
        style={{
          background: 'linear-gradient(135deg, rgba(99,102,241,0.9) 0%, rgba(168,85,247,0.9) 100%)',
          boxShadow: isChatOpen 
            ? '0 0 10px rgba(139, 92, 246, 0.4)' 
            : '0 0 20px rgba(139, 92, 246, 0.7), 0 0 40px rgba(124, 58, 237, 0.5), 0 0 60px rgba(109, 40, 217, 0.3)',
          border: '2px solid rgba(255, 255, 255, 0.3)',
        }}
      >
        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/30 to-transparent opacity-40"></div>
        <div className="absolute inset-0 rounded-full border-2 border-white/20"></div>
        <div className="relative z-10">
        { isChatOpen ? <X className="text-white w-6 h-6" /> :  <Bot className="w-8 h-8 text-white" />}
        </div>
        {!isChatOpen && (
          <div className="absolute inset-0 rounded-full animate-ping opacity-20 bg-indigo-500"></div>
        )}
      </button>

      {/* Chat Interface */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div 
            ref={chatRef}
            initial={{ opacity: 0, scale: 0.8, y: 20, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="absolute bottom-20 right-0 w-[400px] sm:w-[500px] h-[600px] max-h-[80vh] flex flex-col transition-all duration-300"
          >
            <div className="flex-1 flex flex-col rounded-[2.5rem] bg-zinc-900/90 border border-zinc-700/50 shadow-2xl backdrop-blur-3xl overflow-hidden">
              
              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4 bg-gradient-to-b from-zinc-800/50 to-transparent">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
                      <Bot className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-green-500 border-2 border-zinc-900 animate-pulse"></div>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white tracking-tight">Justice Assistant</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">AI Protocol Active</p>
                      {getScreenContext().view === 'Case Detail' && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
                          <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider truncate max-w-[120px]">
                            Context: {getScreenContext().title || 'Case'}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 text-[10px] font-black bg-zinc-800 text-zinc-300 rounded-lg border border-zinc-700/50">
                    LEGALEASE V6
                  </span>
                  <button 
                    onClick={() => setIsChatOpen(false)}
                    className="p-2 rounded-xl hover:bg-zinc-800 transition-colors text-zinc-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Message Log */}
              <div 
                ref={scrollRef}
                className="flex-1 overflow-y-auto px-6 py-4 space-y-4 scrollbar-thin scrollbar-thumb-zinc-700"
              >
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50 px-8">
                    <div className="w-12 h-12 rounded-2xl bg-zinc-800 flex items-center justify-center">
                      <Bot className="w-6 h-6 text-zinc-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-zinc-300">How can I assist your deliberation?</p>
                      <p className="text-xs text-zinc-500 mt-1">Research laws, verify precedents, or draft judicial documents.</p>
                    </div>
                  </div>
                )}
                {messages.map((msg, i) => (
                  <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                    {msg.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 flex-shrink-0">
                        <Bot className="w-4 h-4 text-indigo-400" />
                      </div>
                    )}
                    <div className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 text-white font-bold rounded-tr-none' 
                        : 'bg-zinc-800/80 text-zinc-100 border border-zinc-700/50 rounded-tl-none'
                    }`}>
                      {msg.role === 'assistant' && i === messages.length - 1 ? (
                        <AnimatedMessage content={msg.content} />
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      )}
                    </div>
                    {msg.role === 'user' && (
                      <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center border border-zinc-700 flex-shrink-0">
                        <User className="w-4 h-4 text-zinc-400" />
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 flex-shrink-0">
                      <Bot className="w-4 h-4 text-indigo-400 animate-pulse" />
                    </div>
                    <div className="bg-zinc-800/80 px-4 py-3 rounded-2xl rounded-tl-none border border-zinc-700/50">
                      <Loader2 className="w-4 h-4 text-zinc-500 animate-spin" />
                    </div>
                  </div>
                )}
              </div>

              {/* Input Section */}
              <div className="px-6 pb-6 pt-2 bg-zinc-900">
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-red-600/20 to-indigo-600/20 rounded-2xl blur opacity-0 group-focus-within:opacity-100 transition duration-500"></div>
                  <div className="relative bg-zinc-800 border border-zinc-700/50 rounded-2xl p-2 focus-within:border-zinc-500 transition-all">
                    <textarea
                      value={message}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      rows={1}
                      className="w-full px-4 py-3 bg-transparent border-none outline-none resize-none text-sm font-bold text-zinc-100 placeholder-zinc-500 max-h-32"
                      placeholder="Consult the AI engine..."
                      onInput={(e) => {
                        const target = e.target as HTMLTextAreaElement;
                        target.style.height = 'auto';
                        target.style.height = target.scrollHeight + 'px';
                      }}
                    />
                    
                    <div className="flex items-center justify-between px-2 pb-1">
                      <div className="flex items-center gap-1.5 p-1 bg-zinc-900/40 rounded-xl border border-zinc-700/30">
                        <button className="p-2 text-zinc-500 hover:text-zinc-200 transition-colors rounded-lg hover:bg-zinc-700">
                          <Paperclip className="w-3.5 h-3.5" />
                        </button>
                        <button className="p-2 text-zinc-500 hover:text-red-400 transition-colors rounded-lg hover:bg-zinc-700">
                          <Link className="w-3.5 h-3.5" />
                        </button>
                        <button className="p-2 text-zinc-500 hover:text-green-400 transition-colors rounded-lg hover:bg-zinc-700">
                          <Mic className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-[10px] font-black text-zinc-600 uppercase tracking-widest hidden sm:block">
                          {charCount} / {maxChars}
                        </div>
                        <button 
                          onClick={handleSend}
                          disabled={!message.trim() || isLoading}
                          className="p-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-30 disabled:hover:bg-red-600 text-white rounded-xl shadow-lg shadow-red-600/20 transition-all transform active:scale-95 group"
                        >
                          <Send className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between mt-4 px-2">
                  <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                    <Info className="w-3 h-3" />
                    <span>Judicial Network Encrypted</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">System Ready</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <style>{`
        .scrollbar-thin::-webkit-scrollbar {
          width: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #3f3f46;
          border-radius: 10px;
        }
        .floating-ai-button:hover {
          box-shadow: 0 0 30px rgba(139, 92, 246, 0.9), 0 0 50px rgba(124, 58, 237, 0.7), 0 0 70px rgba(109, 40, 217, 0.5);
        }
      `}</style>
    </div>
  );
};

export { FloatingAiAssistant };

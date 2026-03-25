import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Scale, Send, Bot, User, MessageSquare, Search, FileEdit, Loader2, ArrowLeft, X, Volume2, VolumeX, Mic, MicOff, Headphones } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { toast } from "react-hot-toast";
import { fetchCases, fetchCaseById, crossDocumentSearch } from "@/lib/api";
import { streamAgent } from "@/lib/agent-stream";
import type { Case } from "@/lib/api";
import ThemeToggle from "@/components/ThemeToggle";
import VoicePlayer from "@/components/VoicePlayer";
import AIAvatar from "@/components/AIAvatar";

/**
 * useSpeechRecognition — handles voice-to-text input.
 */
function useSpeechRecognition({ onResult, onEnd }: { onResult: (text: string) => void; onEnd: (finalText: string) => void }) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const finalTranscriptRef = useRef("");
  const lastTranscriptRef = useRef("");
  const onResultRef = useRef(onResult);
  const onEndRef = useRef(onEnd);

  // Keep refs updated
  useEffect(() => {
    onResultRef.current = onResult;
    onEndRef.current = onEnd;
  }, [onResult, onEnd]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false; // Changed to false for better stability and auto-stop
    recognition.interimResults = true;
    recognition.lang = "en-IN";

    recognition.onstart = () => {
      setIsListening(true);
      lastTranscriptRef.current = "";
      toast("Listening... Speak now", { id: "voice-listen", duration: 2000, icon: '🎤' });
    };

    recognition.onresult = (event: any) => {
      let interimTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscriptRef.current += transcript + " ";
        } else {
          interimTranscript += transcript;
        }
      }
      const full = (finalTranscriptRef.current + interimTranscript).trim();
      lastTranscriptRef.current = full;
      onResultRef.current(full);
    };

    recognition.onend = () => {
      setIsListening(false);
      onEndRef.current(lastTranscriptRef.current);
      finalTranscriptRef.current = "";
      lastTranscriptRef.current = "";
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
      toast.dismiss("voice-listen");
      
      if (event.error === "not-allowed") {
        toast.error("Microphone permission denied. Please allow microphone access in your browser settings.");
      } else if (event.error === "network") {
        toast.error("Voice network error. This browser feature requires an internet connection to work correctly.");
      } else if (event.error === "no-speech") {
        toast.error("No speech detected. Please try again.");
      } else if (event.error !== "aborted") {
        toast.error(`Voice error: ${event.error}. Chrome or Edge is recommended.`);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      toast.error("Speech recognition not supported in this browser. Try Chrome or Edge.");
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      return;
    }
    
    finalTranscriptRef.current = "";
    lastTranscriptRef.current = "";
    try {
      recognitionRef.current.start();
    } catch (err) {
      console.error("Start error:", err);
      // If it's already started, just toggle it off
      recognitionRef.current.stop();
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  }, []);

  return { 
    isListening, 
    startListening, 
    stopListening, 
    isSupported: !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) 
  };
}

/** TTS sentence queue — speaks sentences in order, tracks how many have been spoken. */
function useVoiceQueue({ onAllSentencesDone }: { onAllSentencesDone?: () => void } = {}) {
  const queueRef = useRef<string[]>([]);
  const speakingRef = useRef(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenCount, setSpokenCount] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const onAllSentencesDoneRef = useRef(onAllSentencesDone);

  useEffect(() => {
    onAllSentencesDoneRef.current = onAllSentencesDone;
  }, [onAllSentencesDone]);

  const speakNext = useCallback(() => {
    if (speakingRef.current || queueRef.current.length === 0) {
      if (queueRef.current.length === 0 && isSpeaking) {
        setIsSpeaking(false);
        onAllSentencesDoneRef.current?.();
      }
      return;
    }
    const sentence = queueRef.current.shift()!;
    if (!sentence.trim()) { speakNext(); return; }

    const utter = new SpeechSynthesisUtterance(sentence);
    utter.rate = 0.92;
    utter.pitch = 1.0;
    const voices = window.speechSynthesis?.getVoices() || [];
    const preferred = voices.find(
      (v) => v.lang.startsWith("en") && (
        v.name.toLowerCase().includes("google") ||
        v.name.toLowerCase().includes("daniel") ||
        v.name.toLowerCase().includes("samantha") ||
        v.name.toLowerCase().includes("alex")
      )
    );
    if (preferred) utter.voice = preferred;

    utter.onstart = () => {
      speakingRef.current = true;
      setIsSpeaking(true);
      setCurrentCharIndex(0);
    };

    utter.onboundary = (event) => {
      if (event.name === 'word') {
        const text = utter.text;
        const index = event.charIndex;
        const nextSpace = text.indexOf(' ', index);
        const wordEnd = nextSpace === -1 ? text.length : nextSpace;
        setCurrentCharIndex(wordEnd);
      }
    };

    const interval = setInterval(() => {
      if (!speakingRef.current) {
        clearInterval(interval);
        return;
      }
      setCurrentCharIndex(prev => {
        if (prev < sentence.length) return prev + 2;
        return prev;
      });
    }, 100);

    utter.onend = () => {
      clearInterval(interval);
      speakingRef.current = false;
      setCurrentCharIndex(sentence.length);
      setTimeout(() => {
        setSpokenCount(c => c + 1);
        setCurrentCharIndex(0);
        if (queueRef.current.length > 0) {
          speakNext();
        } else {
          setIsSpeaking(false);
          onAllSentencesDoneRef.current?.();
        }
      }, 300);
    };

    utter.onerror = () => {
      clearInterval(interval);
      speakingRef.current = false;
      setSpokenCount(c => c + 1);
      speakNext();
    };

    window.speechSynthesis?.speak(utter);
  }, [isSpeaking]);

  const enqueue = useCallback((text: string) => {
    if (!window.speechSynthesis) return;
    queueRef.current.push(text);
    if (!speakingRef.current) speakNext();
  }, [speakNext]);

  const cancel = useCallback(() => {
    queueRef.current = [];
    speakingRef.current = false;
    setIsSpeaking(false);
    setSpokenCount(0);
    setCurrentCharIndex(0);
    window.speechSynthesis?.cancel();
  }, []);

  return { enqueue, cancel, isSpeaking, spokenCount, currentCharIndex };
}

/**
 * TypingMessage — renders progressively at natural speed (no voice sync).
 */
const TypingMessage = ({ content, isStreaming }: { content: string; isStreaming: boolean }) => {
  const [displayedText, setDisplayedText] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (index < content.length) {
      const char = content[index];
      let delay = Math.floor(Math.random() * 10) + 15;
      if ([".", "!", "?"].includes(char)) delay = 200;
      else if ([",", ";", ":"].includes(char)) delay = 80;
      if (content.length - index > 150) delay = 5;
      else if (content.length - index > 50) delay = 10;
      const t = setTimeout(() => {
        setDisplayedText(p => p + char);
        setIndex(p => p + 1);
      }, delay);
      return () => clearTimeout(t);
    }
  }, [content, index]);

  const cursor = isStreaming && index >= content.length - 1 ? displayedText + " ▌" : displayedText;

  return (
    <div className="prose prose-sm max-w-none text-[#1F2937] prose-headings:text-[#1F2937] prose-headings:font-bold prose-strong:text-[#1F2937] prose-code:text-[#B45309] prose-code:bg-[#B45309]/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none font-sans">
      <ReactMarkdown>{cursor}</ReactMarkdown>
      {isStreaming && index < content.length && <span className="typing-cursor border-l-2 border-[#B45309]" />}
    </div>
  );
};

/** Single sentence that types at a fixed character delay (speech-matched speed). */
const SpeechPacedSentence = ({
  text, charDelay, onDone, isActive
}: { text: string; charDelay: number; onDone: () => void; isActive: boolean }) => {
  const [displayed, setDisplayed] = useState("");
  const [idx, setIdx] = useState(0);
  const calledDone = useRef(false);

  useEffect(() => {
    setDisplayed("");
    setIdx(0);
    calledDone.current = false;
  }, [text]);

  useEffect(() => {
    if (idx < text.length) {
      const char = text[idx];
      let delay = charDelay;
      if ([".", "!", "?"].includes(char)) delay = Math.max(delay, 250);
      else if ([",", ";", ":"].includes(char)) delay = Math.max(delay, 120);
      const t = setTimeout(() => {
        setDisplayed(p => p + char);
        setIdx(p => p + 1);
      }, delay);
      return () => clearTimeout(t);
    } else if (idx === text.length && text.length > 0 && !calledDone.current) {
      calledDone.current = true;
      // Small buffer after typing finishes before signaling done
      const t = setTimeout(onDone, 200);
      return () => clearTimeout(t);
    }
  }, [text, idx, charDelay, onDone]);

  return (
    <span className={isActive ? "relative" : ""}>
      {displayed}
      {isActive && idx < text.length && <span className="typing-cursor" />}
    </span>
  );
};

/**
 * SyncedMessage — voice-controlled sentence-by-sentence display.
 */
const SyncedMessage = ({
  sentences, spokenCount, isStreaming, isSpeaking, currentCharIndex, voiceAutoEnabled
}: { 
  sentences: string[]; 
  spokenCount: number; 
  isStreaming: boolean; 
  isSpeaking: boolean; 
  currentCharIndex: number;
  voiceAutoEnabled: boolean;
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [typedSentenceIdx, setTypedSentenceIdx] = useState(0);

  // Sync typing with spokenCount
  useEffect(() => {
    if (voiceAutoEnabled) {
      setTypedSentenceIdx(spokenCount);
    } else {
      setTypedSentenceIdx(sentences.length - 1);
    }
  }, [spokenCount, sentences.length, voiceAutoEnabled]);

  useEffect(() => {
    if (isStreaming || isSpeaking) {
      scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [sentences.length, spokenCount, currentCharIndex, isStreaming, isSpeaking]);

  const proseClass = "prose prose-sm max-w-none text-[#1F2937] prose-headings:text-[#1F2937] prose-headings:font-bold prose-strong:text-[#1F2937] prose-code:text-[#B45309] prose-code:bg-[#B45309]/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none space-y-4 font-sans";

  return (
    <div className={proseClass}>
      {sentences.length === 0 && (isStreaming || isSpeaking) ? (
        <div className="flex gap-1 py-4">
          <div className="w-1.5 h-1.5 rounded-full bg-[#B45309]/40 animate-bounce [animation-delay:-0.3s]" />
          <div className="w-1.5 h-1.5 rounded-full bg-[#B45309]/40 animate-bounce [animation-delay:-0.15s]" />
          <div className="w-1.5 h-1.5 rounded-full bg-[#B45309]/40 animate-bounce" />
        </div>
      ) : (
        sentences.map((sentence, i) => {
          if (i < typedSentenceIdx) {
            // Already spoken: show full, static
            return (
              <motion.div 
                key={i} 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="opacity-90 leading-relaxed"
              >
                <ReactMarkdown>{sentence}</ReactMarkdown>
              </motion.div>
            );
          }
          
          if (i === typedSentenceIdx) {
            // Current sentence: active
            const isActuallySpeaking = isSpeaking && voiceAutoEnabled;
            
            return (
              <div key={i} className="relative min-h-[1.5em]">
                {isActuallySpeaking && (
                  <div className="absolute -top-6 left-0 flex items-center gap-2 py-1 px-2 bg-[#B45309]/5 rounded-md border border-[#B45309]/10 mb-2">
                    <span className="flex gap-0.5 items-end h-2">
                      {[0.2, 0.4, 0.3].map((d, idx) => (
                        <motion.span
                          key={idx}
                          className="w-0.5 bg-[#B45309] rounded-full"
                          animate={{ height: ["4px", "10px", "4px"] }}
                          transition={{ duration: 0.6, repeat: Infinity, delay: d }}
                        />
                      ))}
                    </span>
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#B45309]">
                      Speaking...
                    </span>
                  </div>
                )}
                
                <div className={`transition-all duration-300 ${isActuallySpeaking ? "bg-[#B45309]/5 p-3 rounded-xl border border-[#B45309]/10 shadow-sm" : ""}`}>
                  {voiceAutoEnabled ? (
                    <span className="leading-relaxed">
                      {sentence.substring(0, currentCharIndex)}
                      {currentCharIndex < sentence.length && (
                        <motion.span 
                          animate={{ opacity: [1, 0] }}
                          transition={{ duration: 0.5, repeat: Infinity }}
                          className="inline-block w-1.5 h-4 bg-[#B45309] ml-1 align-middle"
                        />
                      )}
                    </span>
                  ) : (
                    <SpeechPacedSentence
                      text={sentence}
                      charDelay={50} // Slightly faster for natural feel
                      isActive={true}
                      onDone={() => {}}
                    />
                  )}
                </div>
              </div>
            );
          }
          
          // Future sentences
          return null;
        })
      )}
      <div ref={scrollRef} />
    </div>
  );
};

type Msg = { role: "user" | "assistant"; content: string };
type Mode = "chat" | "research" | "draft";

const MODE_CONFIG: Record<Mode, { label: string; icon: typeof MessageSquare; description: string }> = {
  chat: { label: "Legal Chat", icon: MessageSquare, description: "Ask questions about Indian law" },
  research: { label: "Research", icon: Search, description: "Find laws, precedents & judgments" },
  draft: { label: "Draft", icon: FileEdit, description: "Generate legal documents" },
};

const QUICK_PROMPTS: Record<Mode, string[]> = {
  chat: [
    "What are the grounds for bail under CrPC?",
    "Explain Section 498A of IPC",
    "What is anticipatory bail?",
  ],
  research: [
    "Find precedents for landlord-tenant disputes in India",
    "Research consumer protection laws for defective products",
    "Find landmark Supreme Court cases on right to privacy",
  ],
  draft: [
    "Draft a legal notice for breach of contract",
    "Draft a bail application under Section 439 CrPC",
    "Draft a petition for consumer complaint",
  ],
};

export default function Agent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<Mode>((searchParams.get("mode") as Mode) || "chat");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  const [showCasePicker, setShowCasePicker] = useState(false);
  const [preloaded, setPreloaded] = useState(false);
  const [voiceAutoEnabled, setVoiceAutoEnabled] = useState(false);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [showModeSelection, setShowModeSelection] = useState(false);
  // Maps message index to its parsed sentence array (for SyncedMessage)
  const [msgSentences, setMsgSentences] = useState<Record<number, string[]>>({});
  const chatEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const voiceQueue = useVoiceQueue({
    onAllSentencesDone: () => {
      if (isVoiceMode) {
        // Small delay to prevent catching own tail of speech
        setTimeout(() => {
          if (isVoiceMode && !isStreaming) speechRecognition.startListening();
        }, 800);
      }
    }
  });
  // Sentence buffer for streaming TTS
  const sentenceBufferRef = useRef("");

  const speechRecognition = useSpeechRecognition({
    onResult: (text) => setInput(text),
    onEnd: (finalText) => {
      if (finalText.trim()) {
        send(finalText);
      }
    },
  });

  // Smart Interrupt: If user starts speaking, stop AI speaking
  useEffect(() => {
    if (speechRecognition.isListening && voiceQueue.isSpeaking) {
      voiceQueue.cancel();
    }
  }, [speechRecognition.isListening, voiceQueue]);

  // Sync voiceAutoEnabled with isVoiceMode
  useEffect(() => {
    if (isVoiceMode) {
      setVoiceAutoEnabled(true);
      // Initial start if nothing is happening
      if (!isStreaming && !voiceQueue.isSpeaking && !speechRecognition.isListening) {
        speechRecognition.startListening();
      }
    }
  }, [isVoiceMode, isStreaming, voiceQueue.isSpeaking, speechRecognition.isListening]);


  // Focus input when listening starts
  useEffect(() => {
    if (speechRecognition.isListening) {
      inputRef.current?.focus();
    }
  }, [speechRecognition.isListening]);

  const { data: cases = [] } = useQuery({
    queryKey: ["cases"],
    queryFn: fetchCases,
  });

  // Pre-load case from URL params
  const preloadCaseId = searchParams.get("caseId");
  const { data: preloadedCase } = useQuery({
    queryKey: ["case", preloadCaseId],
    queryFn: () => fetchCaseById(preloadCaseId!),
    enabled: !!preloadCaseId && !preloaded,
  });

  useEffect(() => {
    if (preloadedCase && !preloaded) {
      setSelectedCase(preloadedCase);
      setPreloaded(true);
    }
  }, [preloadedCase, preloaded]);

  // Unified auto-scroll that triggers on message changes AND streaming
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  const [isCrossDocSearch, setIsCrossDocSearch] = useState(false);

  const send = useCallback(async (text: string, forceMode?: "voice" | "text") => {
    if (!text.trim() || isStreaming) return;

    // PRE-SELECTION LOGIC: If no mode forced and not in continuous voice mode, ask user
    if (!forceMode && !isVoiceMode) {
      setPendingText(text);
      setShowModeSelection(true);
      return;
    }

    const modeToUse = forceMode || (isVoiceMode ? "voice" : "text");
    const speakEnabled = modeToUse === "voice";
    setVoiceAutoEnabled(speakEnabled);
    setShowModeSelection(false);
    setPendingText(null);

    const userMsg: Msg = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setIsStreaming(true);
    voiceQueue.cancel();
    sentenceBufferRef.current = "";

    const controller = new AbortController();
    abortRef.current = controller;

    let assistantSoFar = "";
    const sentenceEnd = /[.?!]["'\u201C\u201D]?\s+/;

    const flushSentences = (buf: string, assistantIdx: number): string => {
      let remaining = buf;
      let match: RegExpExecArray | null;
      const re = /[^.?!]*[.?!]["'\u201C\u201D]?\s*/g;
      
      while ((match = re.exec(buf)) !== null) {
        const sentence = match[0].trim();
        if (sentence.length > 3) {
          setMsgSentences(prev => {
            const current = prev[assistantIdx] || [];
            if (!current.includes(sentence)) {
              return { ...prev, [assistantIdx]: [...current, sentence] };
            }
            return prev;
          });

          if (speakEnabled) {
            const plain = sentence
              .replace(/[#*`>_~\[\]]/g, "")
              .replace(/\s+/g, " ")
              .trim();
            if (plain) voiceQueue.enqueue(plain);
          }
        }
        remaining = buf.slice(re.lastIndex);
      }
      return remaining;
    };

    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      let assistantIdx = -1;

      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          assistantIdx = prev.length - 1;
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        assistantIdx = prev.length;
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });

      sentenceBufferRef.current += chunk;
      if (sentenceEnd.test(sentenceBufferRef.current) && assistantIdx !== -1) {
        sentenceBufferRef.current = flushSentences(sentenceBufferRef.current, assistantIdx);
      }
    };

    // RAG: Check if this is a cross-document query
    let context = "";
    if (isCrossDocSearch || /\b(case|cases|all|summary|compare|urgent|fraud|financial|id)\b/i.test(text)) {
      try {
        console.log("Performing RAG search for:", text);
        const results = await crossDocumentSearch(text) as any[];
        if (results && results.length > 0) {
          context = "\n\nRelevant Context from other cases:\n" + results.map((r: any) => `- ${r.content || r.text}`).join("\n");
        }
      } catch (e) {
        console.warn("RAG Search failed", e);
      }
    }

    try {
      const explainHint = `\n\n(IMPORTANT: Explain your reasoning step-by-step. Show the 'WHY' behind your answer and cite relevant case details or laws if available.)${context ? `\n\nUSE THIS CONTEXT TO ANSWER: ${context}` : ""}`;
      await streamAgent({
        messages: [...newMessages, { role: "user", content: explainHint }],
        mode,
        caseId: selectedCase?.id,
        onDelta: upsertAssistant,
        onDone: () => {
          const remaining = sentenceBufferRef.current.trim();
          setMessages(prev => {
            const assistantIdx = prev.length - 1;
            if (prev[assistantIdx]?.role === "assistant") {
              if (remaining.length > 3) {
                setMsgSentences(ps => {
                  const current = ps[assistantIdx] || [];
                  if (!current.includes(remaining)) {
                    return { ...ps, [assistantIdx]: [...current, remaining] };
                  }
                  return ps;
                });
                if (speakEnabled) {
                  voiceQueue.enqueue(remaining.replace(/[#*`>_~\[\]]/g, "").replace(/\s+/g, " ").trim());
                }
              }
            }
            return prev;
          });
          sentenceBufferRef.current = "";
          setIsStreaming(false);
        },
        signal: controller.signal,
      });
    } catch (e: any) {
      if (e.name === "AbortError") return;
      console.error(e);
      toast.error(e.message || "Agent failed");
      setIsStreaming(false);
    }
  }, [messages, mode, selectedCase, isStreaming, isVoiceMode, voiceQueue, isCrossDocSearch]);

  const handleStop = () => {
    abortRef.current?.abort();
    voiceQueue.cancel();
    setIsStreaming(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setInput("");
  };
  return (
    <div className="min-h-screen bg-[#F8F1E3] flex flex-col transition-colors duration-300 font-sans">
      {/* Header */}
      <header className="border-b border-[#E2DDD6]/50 bg-white sticky top-0 z-20 flex-shrink-0 transition-colors">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="text-[#64748B] hover:text-[#1F2937] transition-colors group">
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            </button>
            <div className="w-8 h-8 rounded-xl bg-[#B45309] flex items-center justify-center shadow-lg shadow-[#B45309]/20">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-[#1F2937] tracking-tight">JusticeBridge AI</h1>
              <p className="text-[10px] text-[#64748B] font-bold uppercase tracking-wider">{MODE_CONFIG[mode].label}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Case context badge */}
            <div className="hidden sm:flex items-center gap-2">
              {selectedCase && (
                <div className="flex items-center gap-1.5 bg-[#B45309]/10 text-[#B45309] text-[10px] font-bold px-3 py-1.5 rounded-full border border-[#B45309]/20">
                  <Scale className="h-3 w-3" />
                  <span className="max-w-[100px] truncate">{selectedCase.title}</span>
                  <button onClick={() => setSelectedCase(null)} className="hover:text-[#B45309]/70 transition-colors">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
              <button
                onClick={() => setShowCasePicker(!showCasePicker)}
                className="text-[10px] font-bold uppercase tracking-widest text-[#64748B] hover:text-[#B45309] border border-[#E2DDD6] rounded-full px-4 py-1.5 transition-all hover:bg-[#F8F1E3]"
              >
                {selectedCase ? "Switch" : "Attach Case"}
              </button>
            </div>
            <div className="h-4 w-[1px] bg-[#E2DDD6] mx-1" />

            {/* Continuous Voice Mode Toggle */}
            <button
              onClick={() => {
                if (isVoiceMode) {
                  speechRecognition.stopListening();
                  voiceQueue.cancel();
                }
                setIsVoiceMode((v) => !v);
              }}
              title={isVoiceMode ? "Exit Hands-Free Mode" : "Enter Hands-Free Mode"}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border ${
                isVoiceMode
                  ? "bg-[#B45309] text-white border-[#B45309] shadow-md shadow-[#B45309]/20"
                  : "border-[#E2DDD6] text-[#64748B] hover:text-[#B45309] hover:bg-[#F8F1E3]"
              }`}
            >
              <Headphones className={`h-3 w-3 ${isVoiceMode ? "animate-pulse" : ""}`} />
              <span className="hidden sm:inline">{isVoiceMode ? "Hands-Free Active" : "Hands-Free"}</span>
            </button>

            {/* Status Indicator */}
            {(isStreaming || voiceQueue.isSpeaking) && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-[#B45309]/5 rounded-full border border-[#B45309]/10">
                <div className="flex items-end gap-[2px] h-3">
                  {[1, 2, 3].map((b) => (
                    <motion.div
                      key={b}
                      className="w-0.5 rounded-full bg-[#B45309]"
                      animate={{ height: ["3px", `${6 + b * 2}px`, "3px"] }}
                      transition={{ duration: 0.5 + b * 0.1, repeat: Infinity, ease: "easeInOut" }}
                    />
                  ))}
                </div>
                <span className="text-[9px] font-black uppercase tracking-tighter text-[#B45309]">
                  {voiceQueue.isSpeaking ? "Speaking" : "Generating"}
                </span>
              </div>
            )}

            <div className="h-4 w-[1px] bg-[#E2DDD6] mx-1" />
            <div className="opacity-0 pointer-events-none w-0 h-0"><ThemeToggle /></div>
          </div>
        </div>
      </header>

      {/* Mode Selection Overlay */}
      <AnimatePresence>
        {showModeSelection && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white border border-[#E2DDD6] rounded-[2.5rem] p-10 shadow-2xl max-w-md w-full text-center space-y-8 font-sans"
            >
              <div className="w-20 h-20 rounded-3xl bg-[#B45309]/10 flex items-center justify-center mx-auto shadow-inner">
                <Bot className="h-10 w-10 text-[#B45309]" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-black text-[#1F2937] tracking-tight">Choose Response Mode</h2>
                <p className="text-xs text-[#64748B] font-bold">How would you like the Judicial Assistant to respond?</p>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                <button 
                  onClick={() => pendingText && send(pendingText, "voice")}
                  className="group relative flex items-center gap-6 p-6 bg-[#B45309] text-white rounded-3xl text-left transition-all hover:scale-[1.02] shadow-xl shadow-[#B45309]/20"
                >
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                    <Volume2 className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-sm font-black uppercase tracking-widest mb-1">Voice + Text</div>
                    <div className="text-[10px] font-bold opacity-70 leading-tight">AI speaks and types in perfect synchronization.</div>
                  </div>
                </button>

                <button 
                  onClick={() => pendingText && send(pendingText, "text")}
                  className="group relative flex items-center gap-6 p-6 bg-white border border-[#E2DDD6] rounded-3xl text-left transition-all hover:scale-[1.02] hover:border-[#B45309]/30"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#F8F1E3] flex items-center justify-center shrink-0">
                    <MessageSquare className="h-6 w-6 text-[#1F2937]" />
                  </div>
                  <div>
                    <div className="text-sm font-black uppercase tracking-widest mb-1 text-[#1F2937]">Text Only</div>
                    <div className="text-[10px] font-bold text-[#64748B] leading-tight">Fast generation with no audio output.</div>
                  </div>
                </button>
              </div>

              <button 
                onClick={() => { setShowModeSelection(false); setPendingText(null); }}
                className="text-[10px] font-black uppercase tracking-[0.2em] text-[#64748B] hover:text-[#1F2937] transition-colors"
              >
                Cancel Query
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Case picker dropdown */}
      <AnimatePresence>
        {showCasePicker && cases.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-b border-[#E2DDD6]/50 bg-white overflow-hidden transition-colors"
          >
            <div className="max-w-4xl mx-auto px-4 py-3 flex flex-wrap gap-2">
              {cases.map((c) => (
                <button
                  key={c.id}
                  onClick={() => { setSelectedCase(c); setShowCasePicker(false); }}
                  className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full border transition-colors ${
                    selectedCase?.id === c.id
                      ? "border-[#B45309] bg-[#B45309]/10 text-[#B45309]"
                      : "border-[#E2DDD6] text-[#64748B] hover:text-[#1F2937] hover:border-[#B45309]/30 hover:bg-[#F8F1E3]"
                  }`}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mode tabs */}
      <div className="border-b border-[#E2DDD6]/50 bg-white flex-shrink-0 transition-colors">
        <div className="max-w-4xl mx-auto px-4 flex gap-1">
          {(Object.keys(MODE_CONFIG) as Mode[]).map((m) => {
            const { label, icon: Icon } = MODE_CONFIG[m];
            return (
              <button
                key={m}
                onClick={() => { setMode(m); clearChat(); }}
                className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
                  mode === m
                    ? "border-[#B45309] text-[#B45309]"
                    : "border-transparent text-[#64748B] hover:text-[#1F2937]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar overflow-x-hidden">
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-8">
              <div className="w-16 h-16 rounded-2xl bg-[#B45309]/10 flex items-center justify-center shadow-inner">
                <Bot className="h-8 w-8 text-[#B45309]" />
              </div>
              <div className="text-center space-y-2">
                <h2 className="text-lg font-bold text-[#1F2937] tracking-tight">
                  {MODE_CONFIG[mode].label}
                </h2>
                <p className="text-xs text-[#64748B] max-w-sm font-bold">
                  {mode === "chat" && "Ask me anything about Indian law, legal procedures, or case strategy."}
                  {mode === "research" && "I'll research laws, precedents, and landmark judgments for you."}
                  {mode === "draft" && "Tell me what document you need and I'll draft it for you."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center max-w-lg">
                {QUICK_PROMPTS[mode].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => send(prompt)}
                    className="text-[11px] font-bold bg-white border border-[#E2DDD6] rounded-xl px-4 py-2.5 text-[#64748B] hover:text-[#B45309] hover:border-[#B45309]/30 transition-all hover:scale-[1.02] shadow-sm text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex gap-4 ${msg.role === "user" ? "justify-end" : ""}`}
              >
                {msg.role === "assistant" && (
                  <div className="w-8 h-8 rounded-xl bg-[#B45309]/10 flex items-center justify-center flex-shrink-0 mt-0.5 border border-[#B45309]/20">
                    <Bot className="h-4 w-4 text-[#B45309]" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-[1.25rem] px-5 py-4 text-sm shadow-sm transition-colors ${
                    msg.role === "user"
                      ? "bg-[#1F2937] text-white font-bold"
                      : "bg-white border border-[#E2DDD6] text-[#1F2937]"
                  }`}
                >
                   {msg.role === "assistant" ? (
                    <SyncedMessage 
                      sentences={msgSentences[i] || []} 
                      spokenCount={i === messages.length - 1 ? voiceQueue.spokenCount : (msgSentences[i]?.length || 0)} 
                      isStreaming={isStreaming && i === messages.length - 1}
                      isSpeaking={voiceQueue.isSpeaking && i === messages.length - 1}
                      currentCharIndex={i === messages.length - 1 ? voiceQueue.currentCharIndex : 1000}
                      voiceAutoEnabled={voiceAutoEnabled}
                    />
                  ) : (
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  )}
                </div>

                {/* Voice Player — shown after assistant message is done, ONLY if voice was NOT already played */}
                {msg.role === "assistant" && !(isStreaming && i === messages.length - 1) && !msgSentences[i] && (
                  <div className="mt-2 ml-12">
                    <VoicePlayer text={msg.content} label="Explain in Voice" />
                  </div>
                )}
                {msg.role === "user" && (
                  <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center flex-shrink-0 mt-0.5 border border-[#E2DDD6]">
                    <User className="h-4 w-4 text-[#64748B]" />
                  </div>
                )}
              </motion.div>
            ))
          )}

          {isStreaming && messages[messages.length - 1]?.role !== "assistant" && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-xl bg-[#B45309]/10 flex items-center justify-center flex-shrink-0 border border-[#B45309]/20">
                <Bot className="h-4 w-4 text-[#B45309] animate-pulse" />
              </div>
              <div className="bg-white border border-[#E2DDD6] rounded-[1.25rem] px-5 py-4 shadow-sm">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#B45309]/40 animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-1.5 h-1.5 rounded-full bg-[#B45309]/40 animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-1.5 h-1.5 rounded-full bg-[#B45309]/40 animate-bounce" />
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Floating AI Avatar Judge */}
      <div className="fixed bottom-32 right-8 z-50 pointer-events-none">
        <AnimatePresence>
          {(voiceAutoEnabled || isVoiceMode) && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 20 }}
              className="pointer-events-auto"
            >
              <div className="relative group">
                {/* Speech Bubble / Status */}
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="absolute bottom-full right-0 mb-4 bg-white/90 backdrop-blur-xl border border-[#E2DDD6] p-4 rounded-2xl shadow-2xl min-w-[200px] max-w-[300px]"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-2 h-2 rounded-full ${voiceQueue.isSpeaking ? 'bg-[#B45309] animate-pulse' : speechRecognition.isListening ? 'bg-red-500 animate-ping' : 'bg-[#64748B]'}`} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#64748B]">
                      {voiceQueue.isSpeaking ? "Judge Assistant Speaking" : speechRecognition.isListening ? "Listening to User..." : "Standing By"}
                    </span>
                  </div>
                  {voiceQueue.isSpeaking && (
                    <p className="text-[11px] text-[#1F2937] font-bold leading-tight italic">
                      "Analyzing case merits and procedural requirements..."
                    </p>
                  )}
                  {!voiceQueue.isSpeaking && !speechRecognition.isListening && (
                    <p className="text-[11px] text-[#64748B] font-bold leading-tight">
                      Click the mic or speak to begin judicial consultation.
                    </p>
                  )}
                </motion.div>

                <AIAvatar 
                  isSpeaking={voiceQueue.isSpeaking} 
                  isListening={speechRecognition.isListening} 
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input bar */}
      <div className="border-t border-[#E2DDD6]/50 bg-white/50 backdrop-blur-md flex-shrink-0 transition-colors py-4">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-end gap-3 bg-white border border-[#E2DDD6] rounded-2xl p-2.5 focus-within:border-[#B45309]/50 focus-within:ring-4 focus-within:ring-[#B45309]/5 transition-all shadow-sm">
            {speechRecognition.isSupported ? (
              <button
                onClick={() => {
                  if (speechRecognition.isListening) speechRecognition.stopListening();
                  else speechRecognition.startListening();
                }}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all flex-shrink-0 relative ${
                  speechRecognition.isListening
                    ? "bg-red-500 text-white shadow-lg shadow-red-500/20"
                    : "bg-[#F8F1E3] text-[#64748B] hover:text-[#B45309]"
                }`}
              >
                {speechRecognition.isListening ? (
                  <>
                    <MicOff className="h-5 w-5 z-10" />
                    <motion.div
                      className="absolute inset-0 bg-red-500 rounded-xl"
                      animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </>
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </button>
            ) : (
              <div 
                title="Speech recognition not supported in this browser"
                className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#F8F1E3] text-[#64748B]/30 cursor-not-allowed flex-shrink-0"
              >
                <MicOff className="h-5 w-5" />
              </div>
            )}
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                speechRecognition.isListening ? "Listening..."
                : mode === "chat" ? "Ask a legal question…"
                : mode === "research" ? "What should I research?"
                : "What document should I draft?"
              }
              rows={1}
              className="flex-1 bg-transparent text-sm text-[#1F2937] placeholder:text-[#64748B]/50 resize-none outline-none max-h-48 py-2 px-3 font-bold"
              style={{ minHeight: "24px" }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = "auto";
                target.style.height = target.scrollHeight + "px";
              }}
            />
            {isStreaming ? (
              <button
                onClick={handleStop}
                className="w-10 h-10 rounded-xl bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-all flex-shrink-0 shadow-lg shadow-red-500/20 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              <button
                onClick={() => send(input)}
                disabled={!input.trim()}
                className="w-10 h-10 rounded-xl bg-[#B45309] flex items-center justify-center text-white hover:bg-[#92400E] transition-all disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0 shadow-lg shadow-[#B45309]/20 active:scale-95 group"
              >
                <Send className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            )}
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#64748B] text-center mt-4 opacity-60">
            JusticeBridge Legal Engine • Verification Recommended
          </p>
        </div>
      </div>
    </div>
  );
}

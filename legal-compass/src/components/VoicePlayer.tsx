import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Volume2, Play, Pause, Square, RotateCcw, Loader2 } from "lucide-react";

interface VoicePlayerProps {
  text: string;
  label?: string;
}

/**
 * Strips markdown syntax from a string to produce plain-text suitable for TTS.
 */
function stripMarkdown(md: string): string {
  return md
    .replace(/#{1,6}\s+/g, "") // headers
    .replace(/\*\*(.+?)\*\*/g, "$1") // bold
    .replace(/\*(.+?)\*/g, "$1")      // italic
    .replace(/`(.+?)`/g, "$1")        // inline code
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links
    .replace(/[-*+]\s+/g, "")         // list bullets
    .replace(/\d+\.\s+/g, "")         // numbered lists
    .replace(/>\s+/g, "")              // blockquotes
    .replace(/\n{2,}/g, ". ")          // double newlines to period+space
    .replace(/\n/g, " ")               // newlines to space
    .replace(/\s{2,}/g, " ")           // multiple spaces
    .trim();
}

/**
 * Produces a focused TTS-friendly summary (targeting ~60-90 seconds of speech).
 * Extracts Case Classification, Applicable Laws, and Recommended Actions sections.
 */
function buildSpeechText(rawText: string): string {
  const plain = stripMarkdown(rawText);

  // If the text is short enough, just speak it all
  const WORD_LIMIT = 180; // ~90 seconds at ~2 words/sec
  const words = plain.split(/\s+/);
  if (words.length <= WORD_LIMIT) return plain;

  // Try to extract key sections from the judicial format
  const sections: string[] = [];

  const pick = (label: string, pattern: RegExp) => {
    const match = rawText.match(pattern);
    if (match) {
      sections.push(`${label}. ${stripMarkdown(match[1].trim())}`);
    }
  };

  pick(
    "Case Classification",
    /CASE CLASSIFICATION[\s\S]*?([\s\S]*?)(?=\n#{1,3}|\n\d+\.\s|\n\*\*[A-Z]|$)/i
  );
  pick(
    "Applicable Laws",
    /APPLICABLE LAWS[\s\S]*?([\s\S]*?)(?=\n#{1,3}|\n\d+\.\s|\n\*\*[A-Z]|$)/i
  );
  pick(
    "Recommended Actions",
    /RECOMMENDED ACTIONS[\s\S]*?([\s\S]*?)(?=\n#{1,3}|\n\d+\.\s|\n\*\*[A-Z]|$)/i
  );
  pick(
    "Next Best Action",
    /NEXT BEST ACTION[\s\S]*?([\s\S]*?)(?=\n#{1,3}|\n\d+\.\s|\n\*\*[A-Z]|$)/i
  );

  if (sections.length > 0) {
    return sections.join(". ").split(/\s+/).slice(0, WORD_LIMIT).join(" ");
  }

  // Fallback: just take first WORD_LIMIT words
  return words.slice(0, WORD_LIMIT).join(" ") + "...";
}

type PlayState = "idle" | "loading" | "playing" | "paused";

export default function VoicePlayer({ text, label = "Explain in Voice" }: VoicePlayerProps) {
  const [playState, setPlayState] = useState<PlayState>("idle");
  const [supported, setSupported] = useState(true);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setSupported(false);
    }
    return () => {
      // Stop speech when component unmounts
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = useCallback(() => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel(); // Cancel any previous utterance
    setPlayState("loading");

    const speechText = buildSpeechText(text);
    const utter = new SpeechSynthesisUtterance(speechText);

    // Voice settings
    utter.rate = 0.92;   // Slightly slower than default for professionalism
    utter.pitch = 1.0;
    utter.volume = 1.0;

    // Prefer a professional English voice
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(
      (v) =>
        v.lang.startsWith("en") &&
        (v.name.toLowerCase().includes("google") ||
          v.name.toLowerCase().includes("daniel") ||
          v.name.toLowerCase().includes("alex") ||
          v.name.toLowerCase().includes("samantha") ||
          v.name.toLowerCase().includes("karen"))
    );
    if (preferred) utter.voice = preferred;

    utter.onstart = () => setPlayState("playing");
    utter.onend = () => setPlayState("idle");
    utter.onerror = () => setPlayState("idle");

    utteranceRef.current = utter;
    window.speechSynthesis.speak(utter);
  }, [text]);

  const handlePlay = () => {
    if (playState === "paused") {
      window.speechSynthesis.resume();
      setPlayState("playing");
    } else {
      speak();
    }
  };

  const handlePause = () => {
    window.speechSynthesis.pause();
    setPlayState("paused");
  };

  const handleStop = () => {
    window.speechSynthesis.cancel();
    setPlayState("idle");
  };

  const handleReplay = () => {
    window.speechSynthesis.cancel();
    speak();
  };

  if (!supported) return null;

  return (
    <div className="flex flex-col gap-3 mt-4">
      {/* Primary trigger button */}
      {playState === "idle" && (
        <button
          onClick={handlePlay}
          className="flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-[#B45309]/10 border border-[#B45309]/20 text-[#B45309] hover:bg-[#B45309]/20 transition-all active:scale-95 text-xs font-bold uppercase tracking-widest group w-fit"
        >
          <Volume2 className="h-4 w-4 transition-transform group-hover:scale-110" />
          🔊 {label}
        </button>
      )}

      {/* Player controls while active */}
      <AnimatePresence>
        {(playState === "loading" || playState === "playing" || playState === "paused") && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-4 px-5 py-3.5 rounded-2xl bg-[#1F2937] border border-[#E2DDD6]/20 shadow-lg w-fit"
          >
            {/* Waveform animation */}
            <div className="flex items-end gap-[3px] h-5">
              {[1, 2, 3, 4, 5].map((bar) => (
                <motion.div
                  key={bar}
                  className="w-1 rounded-full bg-[#B45309]"
                  animate={
                    playState === "playing"
                      ? {
                          height: [
                            `${8 + Math.random() * 8}px`,
                            `${14 + Math.random() * 6}px`,
                            `${6 + Math.random() * 10}px`,
                          ],
                        }
                      : { height: "4px" }
                  }
                  transition={{
                    duration: 0.4 + bar * 0.07,
                    repeat: Infinity,
                    repeatType: "reverse",
                    ease: "easeInOut",
                  }}
                />
              ))}
            </div>

            {/* Status label */}
            <span className="text-[11px] font-bold text-white uppercase tracking-widest min-w-[120px]">
              {playState === "loading" ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Preparing voice...
                </span>
              ) : playState === "paused" ? (
                "Paused"
              ) : (
                "Speaking..."
              )}
            </span>

            {/* Controls */}
            <div className="flex items-center gap-2 border-l border-white/10 pl-4">
              {playState === "playing" ? (
                <button
                  onClick={handlePause}
                  title="Pause"
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={handlePlay}
                  title="Resume"
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                  <Play className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                onClick={handleReplay}
                title="Replay"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={handleStop}
                title="Stop"
                className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-white hover:text-red-400 transition-colors"
              >
                <Square className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

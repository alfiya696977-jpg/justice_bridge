import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { Scale } from "lucide-react";

interface AIAvatarProps {
  isSpeaking: boolean;
  isListening: boolean;
}

export default function AIAvatar({ isSpeaking, isListening }: AIAvatarProps) {
  // Mouth movement based on speaking state
  const mouthVariants = {
    idle: { scaleY: 0.1, transition: { duration: 0.5, repeat: Infinity, repeatType: "reverse" as const } },
    speaking: { 
      scaleY: [0.1, 1, 0.3, 0.8, 0.1], 
      transition: { duration: 0.4, repeat: Infinity, ease: "easeInOut" as const } 
    }
  };

  return (
    <div className="relative w-32 h-32 flex items-center justify-center">
      {/* Background Pulse for Listening */}
      {isListening && (
        <motion.div 
          className="absolute inset-0 bg-primary/20 rounded-full"
          animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}

      {/* Main Avatar Container (Floating effect) */}
      <motion.div 
        className="relative w-24 h-24 bg-[#1F2937] rounded-full border-2 border-[#B45309]/30 shadow-2xl flex flex-col items-center justify-center overflow-hidden"
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* Glow effect */}
        <div className={`absolute inset-0 bg-gradient-to-b from-[#B45309]/10 to-transparent transition-opacity duration-500 ${isSpeaking ? 'opacity-100' : 'opacity-30'}`} />

        {/* Head/Face Structure */}
        <div className="relative w-16 h-16 mt-2">
          {/* Eyes (Blinking) */}
          <div className="flex justify-between w-10 mx-auto mt-4">
            {[0, 1].map((i) => (
              <motion.div 
                key={i}
                className="w-2 h-2 bg-[#B45309] rounded-full shadow-[0_0_8px_rgba(180,83,9,0.8)]"
                animate={{ scaleY: [1, 0.1, 1] }}
                transition={{ duration: 3, repeat: Infinity, delay: i * 0.1, repeatDelay: 4 }}
              />
            ))}
          </div>

          {/* Mouth (Synced with speaking) */}
          <motion.div 
            className="w-6 h-1 bg-[#B45309]/80 mx-auto mt-6 rounded-full"
            variants={mouthVariants}
            animate={isSpeaking ? "speaking" : "idle"}
          />
        </div>

        {/* Professional Robe/Shoulder hint */}
        <div className="absolute bottom-0 w-full h-6 bg-[#1F2937]/90 border-t border-[#B45309]/10 flex items-center justify-center">
           <Scale className="w-3 h-3 text-[#B45309]/40" />
        </div>
      </motion.div>

      {/* Status Indicators */}
      <div className="absolute -bottom-2 right-4 flex gap-1">
        {isListening && (
          <span className="flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
        )}
        {isSpeaking && (
          <span className="flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
          </span>
        )}
      </div>
    </div>
  );
}

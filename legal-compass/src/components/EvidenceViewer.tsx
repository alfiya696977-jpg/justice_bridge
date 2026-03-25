import { useState, useEffect } from "react";
import { 
  X, 
  Download, 
  ExternalLink, 
  ZoomIn, 
  ZoomOut, 
  RotateCw,
  Maximize2,
  FileText,
  Image as ImageIcon,
  Film,
  Music
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getEvidenceUrl } from "@/lib/api";
import { toast } from "react-hot-toast";

interface EvidenceViewerProps {
  isOpen: boolean;
  onClose: () => void;
  filePath: string;
  fileType: string;
  fileName: string;
}

export default function EvidenceViewer({ isOpen, onClose, filePath, fileType, fileName }: EvidenceViewerProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (isOpen && filePath) {
      setLoading(true);
      getEvidenceUrl(filePath)
        .then(setUrl)
        .catch(err => {
          console.error(err);
          toast.error("Failed to load secure stream");
        })
        .finally(() => setLoading(false));
    } else {
      setUrl(null);
      setZoom(1);
      setRotation(0);
    }
  }, [isOpen, filePath]);

  const renderViewer = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center h-[500px] gap-4">
          <div className="w-12 h-12 border-4 border-[#B45309]/30 border-t-[#B45309] rounded-full animate-spin" />
          <p className="text-sm font-bold text-[#64748B] uppercase tracking-widest font-sans">Securing Stream...</p>
        </div>
      );
    }

    if (!url) return null;

    if (fileType.startsWith("image/")) {
      return (
        <div className="relative overflow-hidden flex items-center justify-center bg-[#F8F1E3]/50 rounded-2xl h-[600px]">
          <motion.img 
            src={url} 
            alt={fileName}
            animate={{ scale: zoom, rotate: rotation }}
            className="max-w-full max-h-full object-contain shadow-2xl"
          />
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-[#1F2937]/90 backdrop-blur-md p-2 rounded-xl border border-white/10">
            <button onClick={() => setZoom(prev => Math.max(0.5, prev - 0.25))} className="p-2 hover:bg-white/10 rounded-lg text-white transition-colors">
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="text-[10px] font-black text-white w-12 text-center uppercase tabular-nums">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(prev => Math.min(3, prev + 0.25))} className="p-2 hover:bg-white/10 rounded-lg text-white transition-colors">
              <ZoomIn className="h-4 w-4" />
            </button>
            <div className="w-px h-4 bg-white/10 mx-1" />
            <button onClick={() => setRotation(prev => prev + 90)} className="p-2 hover:bg-white/10 rounded-lg text-white transition-colors">
              <RotateCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      );
    }

    if (fileType === "application/pdf") {
      return (
        <div className="h-[700px] w-full rounded-2xl overflow-hidden border border-[#E2DDD6] bg-white">
          <iframe 
            src={`${url}#toolbar=0`} 
            className="w-full h-full border-none"
            title="PDF Viewer"
          />
        </div>
      );
    }

    if (fileType.startsWith("video/")) {
      return (
        <div className="rounded-2xl overflow-hidden bg-black shadow-2xl aspect-video">
          <video controls className="w-full h-full" autoPlay>
            <source src={url} type={fileType} />
            Your browser does not support the video tag.
          </video>
        </div>
      );
    }

    if (fileType.startsWith("audio/")) {
      return (
        <div className="flex flex-col items-center justify-center h-[300px] gap-8 bg-white rounded-[2.5rem] border border-[#E2DDD6] p-10">
          <div className="w-20 h-20 rounded-3xl bg-[#B45309]/10 flex items-center justify-center text-[#B45309]">
            <Music className="h-10 w-10" />
          </div>
          <audio controls className="w-full max-w-md h-12">
            <source src={url} type={fileType} />
            Your browser does not support the audio element.
          </audio>
          <div className="text-center font-sans">
            <p className="text-xs font-bold text-[#64748B] uppercase tracking-[0.2em]">{fileName}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center h-[400px] gap-6 text-center">
        <div className="w-20 h-20 rounded-3xl bg-[#F8F1E3] flex items-center justify-center text-[#64748B]">
          <FileText className="h-10 w-10" />
        </div>
        <div>
          <p className="text-[#64748B] font-bold mb-4 font-sans">Preview not available for this format</p>
          <a 
            href={url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#B45309] text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:opacity-90 transition-all shadow-lg font-sans"
          >
            Open in External Browser
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 lg:p-10 overflow-hidden">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
             onClick={onClose}
            className="absolute inset-0 bg-[#F8F1E3]/80 backdrop-blur-xl"
          />
                    <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-6xl max-h-[90vh] bg-white border border-[#E2DDD6] rounded-[3rem] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Watermark Overlay */}
             <div className="absolute inset-0 pointer-events-none z-50 flex items-center justify-center opacity-[0.03] select-none">
              <div className="text-[120px] font-black uppercase tracking-[0.5em] rotate-[-25deg] whitespace-nowrap text-[#B45309]">
                JUSTICEBRIDGE
              </div>
            </div>

             {/* Header */}
            <div className="flex items-center justify-between px-10 py-6 border-b border-[#E2DDD6]/50 bg-white/50 backdrop-blur-md">
              <div className="flex items-center gap-4 min-w-0">
                <div className="p-2.5 bg-[#F8F1E3] rounded-xl text-[#B45309] shrink-0">
                  {fileType.startsWith("image/") ? <ImageIcon className="h-5 w-5" /> : 
                   fileType.startsWith("video/") ? <Film className="h-5 w-5" /> :
                   fileType.startsWith("audio/") ? <Music className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                </div>
                 <div className="min-w-0 font-sans">
                  <h3 className="text-sm font-black text-[#1F2937] truncate max-w-[300px] tracking-tight uppercase">{fileName}</h3>
                   <div className="flex items-center gap-2 mt-0.5 font-sans">
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-1">
                      <div className="w-1 h-1 rounded-full bg-emerald-600 animate-pulse" />
                      Secure Stream
                    </span>
                    <span className="text-[#E2DDD6] font-bold">•</span>
                    <span className="text-[10px] font-black text-[#64748B] uppercase tracking-tighter tabular-nums">{fileType}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                 {url && (
                  <a 
                    href={url} 
                    download={fileName}
                    className="p-3 bg-white border border-[#E2DDD6] rounded-2xl text-[#64748B] hover:text-[#B45309] transition-all hover:border-[#B45309]/20 group"
                  >
                    <Download className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  </a>
                )}
                <button 
                  onClick={onClose}
                  className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-500 hover:bg-rose-500 hover:text-white transition-all hover:scale-105 active:scale-95 shadow-lg group"
                >
                  <X className="h-5 w-5 group-hover:rotate-90 transition-transform" />
                </button>
              </div>
            </div>

             {/* Content Area */}
            <div className="flex-1 overflow-auto p-10 bg-[#F8F1E3]/20">
              {renderViewer()}
            </div>

             {/* Footer / Status */}
            <div className="px-10 py-4 border-t border-[#E2DDD6]/50 bg-white/50 text-[9px] font-bold uppercase tracking-[0.4em] text-[#64748B] flex justify-between items-center font-sans">
               <div className="flex items-center gap-2">
                 <Maximize2 className="h-3 w-3" />
                 Encrypted View Mode Enabled
               </div>
               <div className="text-[#64748B]/60">Protected by JusticeBridge Secure Gateway</div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

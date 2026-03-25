import { useState, useCallback, useRef, useEffect } from "react";
import { 
  Upload, 
  FileText, 
  Loader2, 
  X, 
  CheckCircle2, 
  AlertCircle,
  FileImage,
  FileAudio,
  FileVideo,
  FileCode,
  Clipboard,
  Type
} from "lucide-react";
import { analyzeCase, uploadEvidenceFile, ALLOWED_FILE_TYPES, FILE_LIMITS, triggerLegalWebhook } from "@/lib/api";
import { toast } from "react-hot-toast";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";

interface FileUploadProps {
  onAnalysisComplete: () => void;
}

interface UploadingFile {
  id: string;
  file?: File;
  text?: string;
  name: string;
  progress: number;
  status: "pending" | "uploading" | "completed" | "error";
  error?: string;
  previewUrl?: string;
  type: string;
}

export default function FileUpload({ onAnalysisComplete }: FileUploadProps) {
  const { user } = useAuth();
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [isPasting, setIsPasting] = useState(false);
  const [pastedText, setPastedText] = useState("");
  const pasteAreaRef = useRef<HTMLTextAreaElement>(null);

  const getFileIcon = (type: string) => {
    if (type.startsWith("image/")) return FileImage;
    if (type.startsWith("audio/")) return FileAudio;
    if (type.startsWith("video/")) return FileVideo;
    if (type === "application/pdf" || type.includes("word") || type.includes("presentation")) return FileText;
    return FileCode;
  };

  const processFile = useCallback(async (uploadFile: UploadingFile) => {
    const { id, file, text: directText, name, type: fileType } = uploadFile;
    
    setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, status: "uploading", progress: 10 } : f));

    // Webhook loading toast for specific n8n intake
    const loadingToastId = toast.loading("Analyzing case using AI...");

    try {
      const caseId = self.crypto.randomUUID();
      let path = "";
      let finalType = fileType;
      let analysisText = directText || "";

      // Phase 1: Upload to Storage (if it's a file)
      if (file) {
        setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, progress: 20 } : f));
        
        try {
          const progressInterval = setInterval(() => {
            setUploadingFiles(prev => prev.map(f => {
              if (f.id === id && f.progress < 60) {
                return { ...f, progress: f.progress + 5 };
              }
              return f;
            }));
          }, 300);

          const uploadResult = await uploadEvidenceFile(file, caseId);
          clearInterval(progressInterval);
          
          path = uploadResult.path;
          finalType = uploadResult.type;
          setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, progress: 60 } : f));
        } catch (uploadErr: any) {
          if (uploadErr.message.includes("bucket") || uploadErr.message.includes("Bucket")) {
            console.warn("Storage upload failed, proceeding with local analysis only", uploadErr);
            path = "";
          } else {
            toast.dismiss(loadingToastId);
            throw uploadErr;
          }
        }

        // Phase 2: Extract text for analysis
        setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, progress: 70 } : f));
        if (file.type === "text/plain") {
          analysisText = await file.text();
        } else {
          analysisText = `[Metadata Only] Name: ${file.name}, Size: ${file.size}, Type: ${file.type}`;
        }
      }

      // Phase 3: AI Analysis (Internal)
      setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, progress: 85 } : f));
      await analyzeCase(user?.id || null, analysisText, name, path, finalType, caseId);

      // Phase 4: Production-Level n8n Webhook Intake (Real-time AI)
      try {
        await triggerLegalWebhook(analysisText, user?.email || undefined);
        toast.dismiss(loadingToastId);
        toast.success("Case submitted for AI analysis & legal review");
      } catch (webhookErr) {
        console.error("Webhook submission failed:", webhookErr);
        toast.dismiss(loadingToastId);
        toast.error("Partial Success: Database updated, but n8n workflow failed.");
      }
      
      setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, status: "completed", progress: 100 } : f));
      onAnalysisComplete();
    } catch (err) {
      console.error("Upload/Analysis error:", err);
      toast.dismiss(loadingToastId);
      setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, status: "error", error: "Process failed" } : f));
      toast.error(err instanceof Error ? err.message : "Server error, try again");
    }
  }, [onAnalysisComplete]);

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    const validFiles = Array.from(files).filter(file => {
      if (file.size > FILE_LIMITS.maxSize) {
        toast.error(`File ${file.name} is too large (>20MB)`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    const newFiles = validFiles.map(file => {
      const fileName = file.name.toLowerCase();
      // More robust extension check
      const supportedExtensions = [".pdf", ".jpg", ".jpeg", ".png", ".mp3", ".wav", ".mp4", ".txt", ".docx", ".doc", ".pptx", ".ppt"];
      const isAllowedExt = supportedExtensions.some(ext => fileName.endsWith(ext));
      
      // Fallback: If it's a known legal type even without extension (unlikely but safe)
      const isAllowedMime = ALLOWED_FILE_TYPES.some(type => {
        if (type.includes("*")) return file.type.startsWith(type.split("*")[0]);
        return file.type === type;
      });

      if (!isAllowedExt && !isAllowedMime) {
        toast.error(`Format not supported: ${file.name}`);
        return null;
      }

      return {
        id: Math.random().toString(36).substr(2, 9),
        file,
        name: file.name,
        type: file.type || "application/octet-stream",
        progress: 0,
        status: "pending" as const,
        previewUrl: (file.type && file.type.startsWith("image/")) ? URL.createObjectURL(file) : undefined
      };
    }).filter(Boolean) as UploadingFile[];

    setUploadingFiles(prev => [...prev, ...newFiles]);
    newFiles.forEach(processFile);
  }, [processFile]);

  const handlePasteText = () => {
    if (!pastedText.trim()) {
      toast.error("Please paste some text first");
      return;
    }

    const newFile: UploadingFile = {
      id: Math.random().toString(36).substr(2, 9),
      name: `Pasted Text (${new Date().toLocaleTimeString()})`,
      text: pastedText,
      type: "text/plain",
      progress: 0,
      status: "pending" as const
    };

    setUploadingFiles(prev => [...prev, newFile]);
    processFile(newFile);
    setPastedText("");
    setIsPasting(false);
  };

  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      if (isPasting || document.activeElement?.tagName === "TEXTAREA" || document.activeElement?.tagName === "INPUT") return;
      
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image") !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            // Convert file to FileList-like object for handleFiles
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            handleFiles(dataTransfer.files);
          }
          return;
        }
        if (items[i].type === "text/plain") {
          items[i].getAsString((text) => {
            if (text.length > 50) { 
              setIsPasting(true);
              setPastedText(text);
            }
          });
        }
      }
    };

    window.addEventListener("paste", handleGlobalPaste);
    return () => window.removeEventListener("paste", handleGlobalPaste);
  }, [isPasting, handleFiles]);

  const removeFile = (id: string) => {
    setUploadingFiles(prev => {
      const filtered = prev.filter(f => f.id !== id);
      const removed = prev.find(f => f.id === id);
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      return filtered;
    });
  };

  const retryUpload = (id: string) => {
    const fileToRetry = uploadingFiles.find(f => f.id === id);
    if (fileToRetry) {
      setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, status: "pending", progress: 0, error: undefined } : f));
      processFile({ ...fileToRetry, status: "pending", progress: 0, error: undefined });
    }
  };

  const isAnyFileUploading = uploadingFiles.some(f => f.status === "uploading");

  return (
    <div className="space-y-10">
      <motion.div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); }}
        className={`space-y-10 ${isAnyFileUploading ? 'pointer-events-none opacity-40' : ''} font-sans`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 border-t border-l border-[#E2DDD6]">
          <motion.div
            animate={{ 
              borderColor: isDragging ? "#B45309" : "transparent",
              backgroundColor: isDragging ? "#B45309/5" : "transparent",
            }}
            className="relative border-r border-b border-[#E2DDD6] p-16 text-center transition-all cursor-pointer group rounded-tl-3xl"
          >
            <label className={`flex flex-col items-center gap-8 ${isAnyFileUploading ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
              <motion.div 
                animate={{ y: isDragging ? -2 : 0 }}
                className="w-12 h-12 border border-[#E2DDD6] flex items-center justify-center text-[#64748B] group-hover:text-[#B45309] group-hover:border-[#B45309] transition-all rounded-xl"
              >
                <Upload className="h-5 w-5" />
              </motion.div>
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#1F2937]">Deposit Legal Assets</h3>
                <p className="text-[10px] text-[#64748B] max-w-[220px] mx-auto font-medium tracking-wide italic">
                  PDF / Word / PPT / Images / Audio
                </p>
              </div>
              <div className="flex gap-4 flex-wrap justify-center mt-2 opacity-30">
                {["System.PDF", "Archive.DOCX", "Meta.PPTX"].map(tag => (
                  <span key={tag} className="text-[8px] font-bold uppercase tracking-[0.2em] text-[#B45309]">
                    {tag}
                  </span>
                ))}
              </div>
              <input
                type="file"
                className="hidden"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,image/*,audio/*,video/*"
                onChange={(e) => handleFiles(e.target.files)}
                disabled={isAnyFileUploading}
              />
            </label>
          </motion.div>

          <div className="relative border-r border-b border-[#E2DDD6] p-16 bg-white transition-all flex flex-col justify-center gap-10 rounded-tr-3xl">
            {!isPasting ? (
              <button 
                onClick={() => setIsPasting(true)}
                disabled={isAnyFileUploading}
                className={`flex flex-col items-center gap-8 group ${isAnyFileUploading ? 'cursor-not-allowed' : ''}`}
              >
                <div className="w-12 h-12 border border-[#E2DDD6] flex items-center justify-center text-[#64748B] group-hover:text-[#B45309] group-hover:border-[#B45309] transition-all rounded-xl">
                  <Clipboard className="h-5 w-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#1F2937]">Cognitive Paste</h3>
                  <p className="text-[10px] text-[#64748B] max-w-[220px] mx-auto font-medium tracking-wide italic">
                    Direct textual input for AI distillation.
                  </p>
                </div>
              </button>
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col gap-6 h-full"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold uppercase tracking-[0.4em] text-[#64748B] flex items-center gap-4">
                    <Type className="h-3 w-3 text-[#B45309]" />
                    Input Stream
                  </span>
                  <button onClick={() => setIsPasting(false)} className="text-[#64748B] hover:text-[#1F2937] transition-colors">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  ref={pasteAreaRef}
                  autoFocus
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Insert case parameters..."
                  className="flex-1 min-h-[140px] bg-[#F8F1E3]/30 border border-[#E2DDD6] p-6 text-[11px] font-medium tracking-wide focus:border-[#B45309]/30 outline-none resize-none placeholder:text-[#64748B]/30 text-[#1F2937] rounded-2xl"
                />
                <button
                  onClick={handlePasteText}
                  disabled={!pastedText.trim() || isAnyFileUploading}
                  className="w-full py-4 bg-[#B45309] text-white text-[9px] font-bold uppercase tracking-[0.3em] hover:bg-[#92400E] transition-all disabled:opacity-20 rounded-xl shadow-lg shadow-[#B45309]/20"
                >
                  Initiate Analysis
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {uploadingFiles.length > 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-0 border-t border-l border-[#E2DDD6] rounded-b-3xl overflow-hidden"
          >
            {uploadingFiles.map((f) => {
              const Icon = f.file ? getFileIcon(f.file.type) : FileText;
              return (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white p-8 border-r border-b border-[#E2DDD6] flex items-center gap-8 relative group"
                >
                  <div className="w-10 h-10 border border-[#E2DDD6] flex-shrink-0 flex items-center justify-center grayscale opacity-40 bg-[#F8F1E3] rounded-lg">
                    {f.previewUrl ? (
                      <img src={f.previewUrl} alt="preview" className="w-full h-full object-cover" />
                    ) : (
                      <Icon className="h-5 w-5" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0 space-y-3">
                    <p className="text-[11px] font-bold text-[#1F2937] truncate pr-8 uppercase tracking-widest">
                      {f.name}
                    </p>
                    <div className="flex items-center gap-4">
                      <div className="flex-1 h-[1px] bg-[#E2DDD6] relative overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${f.progress}%` }}
                          className={`h-full ${
                            f.status === "error" ? "bg-red-500" : 
                            f.status === "completed" ? "bg-[#B45309]" : "bg-[#B45309]/40"
                          }`}
                        />
                      </div>
                      <span className="text-[9px] font-bold text-[#B45309]/40 tabular-nums">
                        {Math.round(f.progress)}%
                      </span>
                    </div>
                    {f.status === "completed" && (
                      <p className="text-[9px] text-emerald-600 uppercase tracking-widest flex items-center gap-2 italic font-bold">
                        <CheckCircle2 className="h-2.5 w-2.5" /> Vectorization Complete
                      </p>
                    )}
                    {f.status === "error" && (
                      <div className="flex items-center gap-4">
                        <p className="text-[9px] text-red-500 uppercase tracking-widest flex items-center gap-2">
                          <AlertCircle className="h-2.5 w-2.5" /> IO Error
                        </p>
                        <button 
                          onClick={() => retryUpload(f.id)}
                          className="text-[9px] font-bold uppercase tracking-widest text-[#B45309] hover:text-[#92400E] underline underline-offset-4"
                        >
                          Retry
                        </button>
                      </div>
                    )}
                  </div>

                  <button 
                    onClick={() => removeFile(f.id)}
                    className="absolute top-4 right-4 p-1 text-[#64748B]/30 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                    disabled={f.status === "uploading"}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { motion, AnimatePresence } from "framer-motion";
import { 
  X, 
  ShieldAlert, 
  TrendingDown, 
  DollarSign, 
  Flame, 
  BrainCircuit, 
  CheckCircle2, 
  ExternalLink,
  ChevronRight
} from "lucide-react";
import type { Case } from "@/lib/api";
import { useNavigate } from "react-router-dom";

interface CaseDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  caseData: Case | null;
}

const MetricCard = ({ icon: Icon, label, value, color }: { icon: any, label: string, value: number, color: string }) => (
  <div className="bg-white p-6 border border-[#E2DDD6] transition-colors font-sans">
    <div className="flex items-center justify-between mb-4">
      <div className={`text-[#B45309] transition-colors`}>
        <Icon className="h-4 w-4" />
      </div>
      <span className="text-[10px] font-bold tabular-nums tracking-tighter text-[#1F2937]">{value}%</span>
    </div>
    <p className="text-[9px] font-bold text-[#64748B] uppercase tracking-[0.2em]">{label}</p>
    <div className="mt-4 h-[2px] w-full bg-[#F8F1E3] overflow-hidden transition-colors relative">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        className="h-full bg-[#B45309]"
      />
    </div>
  </div>
);

export default function CaseDrawer({ isOpen, onClose, caseData }: CaseDrawerProps) {
  const navigate = useNavigate();

  if (!caseData) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#F8F1E3]/80 backdrop-blur-sm z-[50] transition-colors"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300, mass: 0.8 }}
            className="fixed top-0 right-0 h-full w-full max-w-lg bg-white z-[51] border-l border-[#E2DDD6] shadow-2xl transition-colors flex flex-col font-sans"
          >
            {/* Header */}
            <div className="p-10 border-b border-[#E2DDD6] bg-white sticky top-0 z-10 transition-colors flex items-center justify-between">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-[#1F2937] tracking-tight leading-tight pr-12 font-sans">
                  {caseData.title}
                </h2>
                <div className="flex items-center gap-4">
                  <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-[0.4em] border border-[#E2DDD6] px-2 py-0.5 font-sans">
                    REF: {caseData.id.slice(0, 12)}
                  </span>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 text-[#64748B] hover:text-[#1F2937] transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-10 space-y-12 custom-scrollbar">
              {/* Risk Metrics Grid */}
              <div className="grid grid-cols-2 gap-0 border-t border-l border-[#E2DDD6]">
                <MetricCard 
                  icon={Flame} 
                  label="Violence Risk" 
                  value={caseData.violence_score || 0} 
                  color="text-black"
                />
                <MetricCard 
                  icon={ShieldAlert} 
                  label="Fraud Prob." 
                  value={caseData.fraud_score || 0} 
                  color="text-black"
                />
                <MetricCard 
                  icon={DollarSign} 
                  label="Financial Impact" 
                  value={caseData.financial_damage_score || 0} 
                  color="text-black"
                />
                <MetricCard 
                  icon={TrendingDown} 
                  label="Urgency Level" 
                  value={caseData.urgency_level || 0} 
                  color="text-black"
                />
              </div>

              {/* AI Analysis Section */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-bold text-[#1F2937] opacity-60 uppercase tracking-[0.4em] flex items-center gap-4 font-sans">
                    <BrainCircuit className="h-4 w-4 text-[#B45309]" />
                    Strategic Intelligence
                  </h3>
                  <div className="flex items-center gap-3 px-3 py-1 border border-[#B45309]/20 bg-[#B45309]/5 rounded-lg">
                    <CheckCircle2 className="h-3 w-3 text-[#B45309]" />
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#B45309]">
                      {caseData.confidence_score || 95}% Veracity
                    </span>
                  </div>
                </div>
                
                <div className="bg-[#F8F1E3]/30 border border-[#E2DDD6] p-8 transition-colors rounded-2xl">
                  <ul className="space-y-6">
                    {(caseData.risk_explanation || ["Automatic risk assessment initiated", "Scanning case documents for keywords"]).map((point, i) => (
                      <motion.li 
                        key={i}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.1 * i }}
                        className="flex gap-6 text-[11px] text-[#64748B] font-medium leading-relaxed italic font-sans"
                      >
                        <div className="h-[1px] w-4 bg-[#B45309]/30 mt-2.5 flex-shrink-0" />
                        {point}
                      </motion.li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Quick Summary */}
              <div className="space-y-4 pt-4 border-t border-[#E2DDD6]">
                 <h4 className="text-[9px] font-bold text-[#64748B] uppercase tracking-[0.4em] font-sans">Contextual Synopsis</h4>
                 <p className="text-xs text-[#1F2937] font-medium leading-relaxed tracking-wide italic pl-4 border-l border-[#B45309]/20 font-sans">
                   {caseData.summary}
                 </p>
              </div>
            </div>

            {/* Footer Action */}
            <div className="p-10 border-t border-[#E2DDD6] bg-white mt-auto transition-colors">
              <button
                onClick={() => {
                  onClose();
                  navigate(`/case/${caseData.id}`);
                }}
                className="w-full bg-[#B45309] text-white py-5 font-bold text-[10px] uppercase tracking-[0.4em] flex items-center justify-center gap-4 hover:bg-[#92400E] transition-all rounded-2xl shadow-lg font-sans"
              >
                <span>Full Archive Access</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

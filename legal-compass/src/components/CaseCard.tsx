import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Calendar, TrendingUp, Gavel } from "lucide-react";
import type { Case } from "@/lib/api";

function getPriorityStyles(priority: string | null) {
  switch (priority) {
    case "High": return "bg-[#B45309] text-white border-none shadow-sm shadow-[#B45309]/20 font-bold";
    case "Medium": return "bg-[#D97706]/10 text-[#D97706] border-[#D97706]/20 font-bold";
    case "Low": return "bg-emerald-50 text-emerald-700 border-emerald-100 font-bold";
    default: return "bg-[#F8F1E3] text-[#64748B] border-[#E2DDD6] font-bold";
  }
}

export default function CaseCard({ caseData }: { caseData: Case }) {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.01 }}
      onClick={() => navigate(`/case/${caseData.id}`)}
      className="group relative bg-white p-5 rounded-2xl border border-[#E2DDD6]/50 shadow-sm hover:shadow-xl hover:border-[#B45309]/20 cursor-pointer transition-all font-sans"
    >
      <div className="flex justify-between items-start mb-4">
        <span className={`text-[10px] font-bold uppercase tracking-[0.1em] px-2.5 py-1 rounded-full border ${getPriorityStyles(caseData.priority)}`}>
          {caseData.priority || "Normal"}
        </span>
        <div className="flex items-center gap-1.5 text-muted-foreground group-hover:text-primary transition-colors">
          <TrendingUp className="h-3.5 w-3.5" />
          <span className="text-xs font-bold tabular-nums">
            {caseData.win_probability ?? "—"}%
          </span>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        <h3 className="text-sm font-bold text-foreground leading-snug group-hover:text-primary transition-colors line-clamp-2">
          {caseData.title}
        </h3>
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed font-medium">
          {caseData.summary || "No case summary analyzed yet."}
        </p>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-border/50">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Gavel className="h-3 w-3" />
          <span className="text-[10px] font-bold uppercase tracking-wider">
            {caseData.case_type || "Legal"}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Calendar className="h-3 w-3" />
          <span className="text-[10px] font-medium tabular-nums uppercase">
            {new Date(caseData.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

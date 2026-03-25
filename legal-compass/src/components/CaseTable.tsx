import { motion } from "framer-motion";
import { 
  ArrowRight, 
  ChevronUp,
  ChevronDown,
  Gavel
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Case } from "@/lib/api";
import { useState } from "react";

interface CaseTableProps {
  cases: Case[];
  onSelectCase: (caseId: string) => void;
}

function getPriorityConfig(priority: string | null) {
  switch (priority) {
    case "Very High": return { 
      label: "Critical", 
      dot: "bg-red-600",
      text: "text-red-700",
      bg: "bg-red-50"
    };
    case "High": return { 
      label: "High", 
      dot: "bg-orange-500",
      text: "text-orange-700",
      bg: "bg-orange-50"
    };
    case "Medium": return { 
      label: "Medium", 
      dot: "bg-amber-500",
      text: "text-amber-700",
      bg: "bg-amber-50"
    };
    case "Low": return { 
      label: "Low", 
      dot: "bg-emerald-500",
      text: "text-emerald-700",
      bg: "bg-emerald-50"
    };
    default: return { 
      label: "Normal", 
      dot: "bg-stone-400",
      text: "text-stone-600",
      bg: "bg-stone-50"
    };
  }
}

export default function CaseTable({ cases, onSelectCase }: CaseTableProps) {
  const navigate = useNavigate();
  const [sortConfig, setSortConfig] = useState<{ key: keyof Case; direction: "asc" | "desc" } | null>({
    key: "priority_score",
    direction: "desc"
  });

  const getEffectiveScore = (c: Case) => {
    if (c.priority_score !== null && c.priority_score !== undefined) return c.priority_score;
    switch (c.priority) {
      case "Very High": return 90;
      case "High": return 75;
      case "Medium": return 50;
      case "Low": return 25;
      default: return 10;
    }
  };

  const sortedCases = [...cases].sort((a, b) => {
    if (!sortConfig) return 0;
    
    // Custom logic for priority_score to use the effective score
    if (sortConfig.key === "priority_score") {
      const aScore = getEffectiveScore(a);
      const bScore = getEffectiveScore(b);
      if (aScore !== bScore) {
        return sortConfig.direction === "asc" ? aScore - bScore : bScore - aScore;
      }
      // Secondary sort by date
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }

    const aVal = a[sortConfig.key];
    const bVal = b[sortConfig.key];
    
    if (aVal === null || aVal === undefined) return 1;
    if (bVal === null || bVal === undefined) return -1;
    
    if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
    
    // Secondary sort by date for other columns too
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const requestSort = (key: keyof Case) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: keyof Case) => {
    if (sortConfig?.key !== key) return null;
    return sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3 opacity-40" /> : <ChevronDown className="w-3 h-3 opacity-40" />;
  };

  return (
    <div className="glass-card-static overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr style={{ background: 'rgba(31,41,55,0.02)' }}>
              <th className="px-8 py-5 text-[9px] font-bold uppercase tracking-[0.2em] cursor-pointer transition-colors" style={{ color: '#64748B' }} onClick={() => requestSort("title")}>
                <div className="flex items-center gap-2">Case Archive {getSortIcon("title")}</div>
              </th>
              <th className="px-8 py-5 text-[9px] font-bold uppercase tracking-[0.2em]" style={{ color: '#64748B' }}>
                Synopsis
              </th>
              <th className="px-8 py-5 text-[9px] font-bold uppercase tracking-[0.2em] cursor-pointer transition-colors" style={{ color: '#64748B' }} onClick={() => requestSort("priority")}>
                <div className="flex items-center gap-2">Classification {getSortIcon("priority")}</div>
              </th>
              <th className="px-8 py-5 text-[9px] font-bold uppercase tracking-[0.2em] cursor-pointer transition-colors" style={{ color: '#64748B' }} onClick={() => requestSort("priority_score")}>
                <div className="flex items-center gap-2">Score {getSortIcon("priority_score")}</div>
              </th>
              <th className="px-8 py-5 text-[9px] font-bold uppercase tracking-[0.2em] text-right" style={{ color: '#64748B' }}>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedCases.map((c, idx) => {
              const priorityConfig = getPriorityConfig(c.priority);
              const score = getEffectiveScore(c);
              
              return (
                <motion.tr
                   key={c.id}
                   initial={{ opacity: 0 }}
                   animate={{ opacity: 1 }}
                   transition={{ delay: idx * 0.03 }}
                   className={`group cursor-pointer transition-all duration-200 ${
                     c.priority === "Very High" ? "relative z-10" : ""
                   }`}
                   style={{ 
                     borderBottom: '1px solid #E2DDD6',
                     boxShadow: c.priority === "Very High" ? 'inset 4px 0 0 0 #dc2626' : 'none'
                   }}
                   onMouseEnter={(e) => {
                     (e.currentTarget as HTMLElement).style.background = c.priority === "Very High" 
                       ? 'rgba(220, 38, 38, 0.03)' 
                       : 'rgba(31,41,55,0.02)';
                   }}
                   onMouseLeave={(e) => {
                     (e.currentTarget as HTMLElement).style.background = 'transparent';
                   }}
                   onClick={() => onSelectCase(c.id)}
                >
                  <td className="px-8 py-7">
                    <div className="space-y-2.5">
                       <p className="text-[15px] font-sans font-bold tracking-tight group-hover:translate-x-1 transition-transform" style={{ color: '#1F2937' }}>
                          {c.title}
                       </p>
                       <div className="flex items-center gap-3 text-[9px] font-bold uppercase tracking-widest" style={{ color: '#64748B' }}>
                          <Gavel className="h-2.5 w-2.5 opacity-40" />
                          {c.case_type || "Standard"}
                       </div>
                    </div>
                  </td>
                   <td className="px-8 py-7">
                    <p className="text-[11px] leading-relaxed max-w-sm line-clamp-2 italic font-light font-sans" style={{ color: '#64748B' }}>
                      {c.summary || "Pending strategic distillation..."}
                    </p>
                  </td>
                  <td className="px-8 py-7">
                    <div className="flex items-center gap-2.5">
                       <div className={`w-2 h-2 rounded-full ${priorityConfig.dot}`} />
                       <span className={`text-[10px] font-bold uppercase tracking-wider ${priorityConfig.text}`}>
                        {priorityConfig.label}
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-7">
                     <div className="flex flex-col gap-2.5 min-w-[120px]">
                       <div className="flex justify-between items-center text-[9px] font-bold tabular-nums" style={{ color: '#64748B' }}>
                        <span>{score}<span className="opacity-40"> / 100</span></span>
                       </div>
                       <div className="h-[3px] w-full rounded-full overflow-hidden" style={{ background: 'rgba(31,41,55,0.06)' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${score}%` }}
                          transition={{ duration: 0.8, delay: idx * 0.05 }}
                           className="h-full rounded-full"
                           style={{ background: '#B45309' }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-7">
                    <div className="flex items-center justify-end">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                           navigate(`/case/${c.id}`);
                         }}
                         className="p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-[#B45309]/5"
                         style={{ color: '#B45309' }}
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {sortedCases.length === 0 && (
         <div className="text-center py-32">
          <p className="text-xs uppercase tracking-widest font-bold font-sans" style={{ color: '#64748B' }}>
            No records identified in current scope.
          </p>
        </div>
      )}
    </div>
  );
}

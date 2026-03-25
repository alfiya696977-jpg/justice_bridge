import type { Case } from "@/lib/api";
import CaseCard from "./CaseCard";

interface PriorityColumnProps {
  priority: string;
  cases: Case[];
  color: string;
}

export default function PriorityColumn({ priority, cases, color }: PriorityColumnProps) {
  return (
    <div className="flex-1 min-w-[300px] flex flex-col gap-6">
      <div className="flex items-center gap-3 px-1">
        <div className={`w-3 h-3 rounded-full shadow-sm`} style={{ backgroundColor: color }} />
        <h2 className="text-sm font-bold uppercase tracking-widest text-[#1F2937] font-sans">
          {priority} Priority
        </h2>
        <div className="ml-auto bg-[#B45309]/5 text-[#B45309] text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums border border-[#B45309]/10">
          {cases.length}
        </div>
      </div>
      <div className="space-y-4">
        {cases.length === 0 ? (
          <div className="text-xs font-bold text-[#64748B] px-4 py-12 text-center border-2 border-dashed border-[#E2DDD6] rounded-2xl bg-[#F8F1E3]/50 font-sans">
            No {priority.toLowerCase()} priority cases
          </div>
        ) : (
          cases.map((c) => <CaseCard key={c.id} caseData={c} />)
        )}
      </div>
    </div>
  );
}

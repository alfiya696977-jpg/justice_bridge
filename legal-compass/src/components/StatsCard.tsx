import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  color?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  isGold?: boolean;
}

export default function StatsCard({ 
  label, 
  value, 
  icon: Icon, 
  description, 
  color = "text-primary",
  trend,
  isGold = false
}: StatsCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.25 }}
      className="p-7 relative overflow-hidden"
      style={{
        background: '#FFFFFF',
        border: '1px solid #E2DDD6',
        borderRadius: '0.5rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      }}
    >
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-5">
          <div 
            className="p-2.5 rounded-lg transition-colors"
            style={{
              background: isGold ? 'rgba(180,83,9,0.08)' : 'rgba(31,41,55,0.04)',
              color: isGold ? '#B45309' : '#64748B',
            }}
          >
            <Icon className="h-4 w-4" />
          </div>
          {trend && (
            <div className={`text-[10px] font-semibold tracking-wide px-2 py-0.5 rounded-full ${
              trend.isPositive 
                ? 'text-emerald-700 bg-emerald-50' 
                : 'text-rose-700 bg-rose-50'
            }`}>
              {trend.isPositive ? '↑' : '↓'} {trend.value}%
            </div>
          )}
        </div>
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em]" style={{ color: '#64748B' }}>
            {label}
          </p>
          <div className="flex items-baseline gap-2.5">
            <h3 className="text-3xl font-sans tabular-nums tracking-tight font-bold" style={{ color: '#1F2937' }}>
              {value}
            </h3>
            {description && (
              <span className="text-[9px] italic" style={{ color: '#64748B' }}>
                {description}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

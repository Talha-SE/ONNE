import { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface StatsCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'indigo' | 'amber';
}

const colorClasses = {
  blue: 'bg-blue-500/10 text-blue-600 dark:bg-sky-500/10 dark:text-sky-400',
  green: 'bg-green-500/10 text-green-600 dark:bg-green-500/10 dark:text-green-400',
  purple: 'bg-purple-500/10 text-purple-600 dark:bg-purple-500/10 dark:text-purple-400',
  orange: 'bg-orange-500/10 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400',
  red: 'bg-red-500/10 text-red-600 dark:bg-red-500/10 dark:text-red-400',
  indigo: 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
  amber: 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
};

const bgGradients = {
  blue: 'from-blue-500/5 to-transparent',
  green: 'from-green-500/5 to-transparent',
  purple: 'from-purple-500/5 to-transparent',
  orange: 'from-orange-500/5 to-transparent',
  red: 'from-red-500/5 to-transparent',
  indigo: 'from-indigo-500/5 to-transparent',
  amber: 'from-amber-500/5 to-transparent',
};

export default function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  trendUp,
  color = 'blue',
}: StatsCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -8, transition: { duration: 0.3 } }}
      transition={{ duration: 0.4 }}
      className="relative h-full flex flex-col justify-between overflow-hidden bg-white/60 dark:bg-white/[0.02] backdrop-blur-xl rounded-2xl sm:rounded-3xl p-4 sm:p-5 lg:p-6 border border-border/50 dark:border-white/[0.04] shadow-sm hover:shadow-xl dark:hover:shadow-[0_8px_32px_rgba(0,0,0,0.2)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.15)] hover:shadow-primary/5 transition-all duration-500 group dark:hover:border-white/[0.08]"
    >
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${bgGradients[color]} rounded-bl-full -mr-8 -mt-8 opacity-20 group-hover:opacity-40 transition-opacity duration-500`} />
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent dark:from-white/[0.02] dark:to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      <div className="relative z-10 flex-1 flex flex-col justify-between gap-4 sm:gap-6">
        <div className="flex items-start justify-between gap-2">
          <div className={`p-2.5 sm:p-3.5 rounded-2xl shrink-0 ${colorClasses[color]} bg-opacity-10 dark:bg-opacity-20 shadow-inner group-hover:scale-110 transition-transform duration-500`}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        
          {trend && (
            <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 ${
              trendUp
                ? 'bg-green-500/10 text-green-500 border border-green-500/20 dark:bg-green-500/[0.06] dark:border-green-500/15 dark:text-green-400'
                : 'bg-red-500/10 text-red-500 border border-red-500/20 dark:bg-red-500/[0.06] dark:border-red-500/15 dark:text-red-400'
            }`}>
              <span>{trendUp ? '↑' : '↓'}</span>
              <span>{trend}</span>
            </div>
          )}
        </div>
        
        <div className="space-y-1 min-w-0">
          <h3 className="text-3xl sm:text-4xl font-black text-foreground tracking-tighter group-hover:text-primary transition-colors duration-500 truncate">{value}</h3>
          <p className="text-[11px] sm:text-xs font-black text-muted-foreground uppercase tracking-widest truncate">{title}</p>
        </div>
      </div>
    </motion.div>
  );
}

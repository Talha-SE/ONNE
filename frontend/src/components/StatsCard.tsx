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
  blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  green: 'bg-green-500/10 text-green-600 dark:text-green-400',
  purple: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
  orange: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
  red: 'bg-red-500/10 text-red-600 dark:text-red-400',
  indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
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
      className="relative overflow-hidden bg-white/60 dark:bg-card/20 backdrop-blur-xl rounded-3xl p-4 sm:p-6 border border-border/50 dark:border-white/5 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 group"
    >
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${bgGradients[color]} rounded-bl-full -mr-8 -mt-8 opacity-20 group-hover:opacity-40 transition-opacity duration-500`} />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <div className={`p-3 sm:p-4 rounded-2xl ${colorClasses[color]} bg-opacity-10 dark:bg-opacity-20 shadow-inner group-hover:scale-110 transition-transform duration-500`}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        
          {trend && (
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-widest ${
              trendUp
                ? 'bg-green-500/10 text-green-500 border border-green-500/20'
                : 'bg-red-500/10 text-red-500 border border-red-500/20'
            }`}>
              {trendUp ? '↑' : '↓'} {trend}
            </div>
          )}
        </div>
        
        <div className="space-y-1">
          <h3 className="text-4xl font-black text-foreground tracking-tighter group-hover:text-primary transition-colors duration-500">{value}</h3>
          <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">{title}</p>
        </div>
      </div>
    </motion.div>
  );
}

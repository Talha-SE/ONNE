import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';

interface ActivityChartProps {
  data: Array<{ _id?: string; date?: string; count: number }>;
}

export default function ActivityChart({ data }: ActivityChartProps) {
  const formattedData = data.map(item => ({
    date: new Date(item.date || item._id || '').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    messages: item.count,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="bg-white/60 dark:bg-white/[0.02] backdrop-blur-xl rounded-3xl p-4 sm:p-8 border border-border/50 dark:border-white/[0.04] h-[450px] shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.15)]"
    >
      <div className="flex items-center justify-between mb-8">
        <div>
          <h3 className="text-xl font-black text-foreground mb-1 tracking-tight">Message Activity</h3>
          <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Global message volume across clusters</p>
        </div>
        <div className="px-4 py-2 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest rounded-xl border border-primary/20 shadow-sm">
          Live Status
        </div>
      </div>
      
      <div className="h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={formattedData}>
            <defs>
              <linearGradient id="colorMessages" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="rgb(var(--primary))" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="rgb(var(--primary))" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/30 dark:stroke-white/5" />
            <XAxis 
              dataKey="date" 
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'rgb(var(--muted-foreground))', fontSize: 10, fontWeight: 700 }}
              dy={15}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'rgb(var(--muted-foreground))', fontSize: 10, fontWeight: 700 }}
              dx={-15}
            />
            <Tooltip
              cursor={{ stroke: 'rgb(var(--primary))', strokeWidth: 1, strokeDasharray: '5 5' }}
              contentStyle={{
                backgroundColor: 'rgba(var(--card), 0.8)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(var(--primary), 0.1)',
                borderRadius: '1.25rem',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                padding: '1.25rem',
              }}
              labelStyle={{ color: 'rgb(var(--muted-foreground))', fontSize: '0.65rem', marginBottom: '0.5rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }}
              itemStyle={{ color: 'rgb(var(--primary))', fontWeight: 900, fontSize: '1rem', textTransform: 'uppercase' }}
              formatter={(value: number) => [`${value.toLocaleString()}`, 'Total Messages']}
            />
            <Area
              type="monotone"
              dataKey="messages"
              stroke="rgb(var(--primary))"
              strokeWidth={4}
              fillOpacity={1}
              fill="url(#colorMessages)"
              animationDuration={2000}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

import { motion } from 'framer-motion';
import { User, TrendingUp } from 'lucide-react';

interface TopUsersProps {
  users: Array<{ _id: string; messageCount: number; username?: string; avatar?: string }>;
}

export default function TopUsers({ users }: TopUsersProps) {
  const maxMessages = Math.max(...users.map(u => u.messageCount));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="bg-card rounded-xl p-4 sm:p-6 border border-border/50 dark:border-white/[0.04] dark:shadow-[0_4px_20px_rgba(0,0,0,0.15)] dark:bg-white/[0.02]"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Top Active Users</h3>
        <TrendingUp className="w-5 h-5 text-green-500" />
      </div>
      
      <div className="space-y-4">
        {users.slice(0, 5).map((user, index) => {
          const percentage = (user.messageCount / maxMessages) * 100;
          
          return (
            <div key={user._id} className="space-y-2 p-3 rounded-xl hover:bg-muted/30 dark:hover:bg-white/[0.03] transition-colors">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-3">
                  <span className={`font-bold w-6 text-center ${index === 0 ? 'text-yellow-500 text-lg' : index === 1 ? 'text-muted-foreground text-lg' : index === 2 ? 'text-amber-700 text-lg' : 'text-muted-foreground'}`}>
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                  </span>
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-violet-500 flex items-center justify-center overflow-hidden ring-2 ring-background shadow-sm">
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.username} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-5 h-5 text-white" />
                    )}
                  </div>
                  <div>
                    <span className="font-semibold block text-foreground">{user.username || `User ${user._id}`}</span>
                    <span className="text-xs text-muted-foreground">Level {Math.floor(user.messageCount / 100) + 1}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-foreground block">
                    {user.messageCount.toLocaleString()}
                  </span>
                  <span className="text-xs text-muted-foreground">msgs</span>
                </div>
              </div>
              
              <div className="w-full bg-muted dark:bg-white/[0.04] rounded-full h-1.5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.5, delay: 0.3 + index * 0.1 }}
                  className="h-full bg-gradient-to-r from-primary to-violet-500 rounded-full"
                />
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

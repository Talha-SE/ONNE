import { motion } from 'framer-motion';
import { Hash, Users, MessageSquare, AlertCircle } from 'lucide-react';

interface ChannelActivityProps {
  channels: Array<{
    _id: string;
    messageCount: number;
    uniqueUserCount: number;
  }>;
}

export default function ChannelActivity({ channels }: ChannelActivityProps) {
  const sortedChannels = [...channels].sort((a, b) => b.messageCount - a.messageCount);
  const deadChannels = sortedChannels.filter(c => c.messageCount < 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="bg-card rounded-xl p-6 border border-border/50 dark:border-white/[0.03]"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-foreground">Channel Activity</h3>
        {deadChannels.length > 0 && (
          <div className="flex items-center space-x-2 px-3 py-1 bg-orange-100 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-full text-sm border border-orange-200 dark:border-orange-500/20">
            <AlertCircle className="w-4 h-4" />
            <span>{deadChannels.length} low activity</span>
          </div>
        )}
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-sm text-muted-foreground border-b border-border/50 dark:border-white/5">
              <th className="pb-3 font-medium">Channel</th>
              <th className="pb-3 font-medium text-center">Messages</th>
              <th className="pb-3 font-medium text-center">Active Users</th>
              <th className="pb-3 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50 dark:divide-white/5">
            {sortedChannels.map((channel, index) => {
              const isLowActivity = channel.messageCount < 100;
              
              return (
                <motion.tr
                  key={channel._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.4 + index * 0.05 }}
                  className="hover:bg-muted/30 dark:hover:bg-white/5 transition-colors"
                >
                  <td className="py-4">
                    <div className="flex items-center space-x-2">
                      <Hash className="w-4 h-4 text-muted-foreground" />
                      <span className="font-medium text-foreground">{channel._id}</span>
                    </div>
                  </td>
                  <td className="py-4 text-center">
                    <div className="flex items-center justify-center space-x-1">
                      <MessageSquare className="w-4 h-4 text-primary" />
                      <span className="text-foreground">{channel.messageCount.toLocaleString()}</span>
                    </div>
                  </td>
                  <td className="py-4 text-center">
                    <div className="flex items-center justify-center space-x-1">
                      <Users className="w-4 h-4 text-green-500" />
                      <span className="text-foreground">{channel.uniqueUserCount}</span>
                    </div>
                  </td>
                  <td className="py-4 text-right">
                    <span
                      className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                        isLowActivity
                          ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400 border border-orange-200 dark:border-orange-500/20'
                          : 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400 border border-green-200 dark:border-green-500/20'
                      }`}
                    >
                      {isLowActivity ? 'Low Activity' : 'Active'}
                    </span>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { Trophy, Medal, Award, Search } from 'lucide-react';
import { motion } from 'framer-motion';

// API URL helper
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function PublicLeaderboard() {
  const router = useRouter();
  const { guildId } = router.query;
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any[]>([]);
  const [guildName, setGuildName] = useState('Server');
  const [guildIcon, setGuildIcon] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!guildId) return;

    fetch(`${API_URL}/api/levels/${guildId}/leaderboard?limit=100`)
      .then(res => res.json())
      .then(res => {
        if (res.data) {
          setData(res.data);
          setGuildName(res.guildName);
          setGuildIcon(res.guildIcon);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [guildId]);

  const filteredData = data.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    u.discriminator?.includes(search)
  );

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans selection:bg-indigo-500/30">
      <Head>
        <title>Leaderboard - {guildName}</title>
      </Head>

      {/* Header */}
      <div className="bg-gray-800/50 border-b border-gray-700/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {guildIcon ? (
              <img src={guildIcon} alt={guildName} className="w-10 h-10 rounded-full ring-2 ring-indigo-500/50" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-lg">
                {guildName.charAt(0)}
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold">{guildName}</h1>
              <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Leaderboard</p>
            </div>
          </div>
          
          <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
             <input 
               type="text" 
               placeholder="Search user..." 
               value={search}
               onChange={(e) => setSearch(e.target.value)}
               className="bg-gray-900/50 border border-gray-700 rounded-full pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all w-64 text-gray-200 placeholder-gray-500"
             />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-12">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
             <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
             <p className="text-gray-400 animate-pulse">Loading rankings...</p>
          </div>
        ) : (
          <div className="bg-gray-800/40 rounded-2xl border border-gray-700/50 overflow-hidden shadow-xl backdrop-blur-sm">
             <table className="w-full text-left border-collapse">
               <thead>
                 <tr className="border-b border-gray-700/50 bg-gray-800/80">
                   <th className="px-6 py-4 font-bold text-gray-400 text-xs uppercase tracking-wider w-24 text-center">Rank</th>
                   <th className="px-6 py-4 font-bold text-gray-400 text-xs uppercase tracking-wider">User</th>
                   <th className="px-6 py-4 font-bold text-gray-400 text-xs uppercase tracking-wider text-center">Level</th>
                   <th className="px-6 py-4 font-bold text-gray-400 text-xs uppercase tracking-wider text-right">Total XP</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-700/30">
                 {filteredData.map((user, index) => {
                    let RankIcon = null;
                    if (index === 0) RankIcon = <Trophy className="w-6 h-6 text-yellow-400" />;
                    else if (index === 1) RankIcon = <Medal className="w-6 h-6 text-gray-300" />;
                    else if (index === 2) RankIcon = <Award className="w-6 h-6 text-amber-600" />;

                    return (
                      <motion.tr 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        key={user.userId} 
                        className={`group hover:bg-gray-700/30 transition-colors ${index < 3 ? 'bg-indigo-500/5' : ''}`}
                      >
                        <td className="px-6 py-4 text-center">
                          <div className="flex justify-center items-center font-bold text-lg">
                            {RankIcon || <span className="text-gray-500 w-6">#{index + 1}</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                           <div className="flex items-center gap-4">
                             <div className="relative">
                               <img 
                                 src={user.avatar || 'https://cdn.discordapp.com/embed/avatars/0.png'} 
                                 alt={user.username} 
                                 className={`w-10 h-10 rounded-full object-cover ring-2 ${index === 0 ? 'ring-yellow-400' : index === 1 ? 'ring-gray-300' : index === 2 ? 'ring-amber-600' : 'ring-transparent'}`} 
                               />
                               {index < 3 && <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800" />}
                             </div>
                             <div>
                               <div className="font-bold text-white group-hover:text-indigo-400 transition-colors">
                                 {user.username}
                               </div>
                               <div className="text-xs text-gray-500 font-mono">
                                 XP: {user.xp.toLocaleString()}
                               </div>
                             </div>
                           </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-3 py-1 rounded-full bg-gray-700/50 border border-gray-600 text-sm font-bold text-indigo-300">
                            Lvl {user.level}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-gray-300">
                          {user.xp.toLocaleString()}
                        </td>
                      </motion.tr>
                    );
                 })}
                 
                 {filteredData.length === 0 && (
                   <tr>
                     <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                        No users found matching "{search}"
                     </td>
                   </tr>
                 )}
               </tbody>
             </table>
          </div>
        )}
      </div>
    </div>
  );
}

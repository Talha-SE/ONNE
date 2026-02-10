import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { Trophy, Medal, Award, Search, Globe } from 'lucide-react';
import { motion } from 'framer-motion';

// API URL helper
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const translations = {
  en: {
    leaderboard: "Leaderboard",
    search_placeholder: "Search user...",
    loading: "Loading rankings...",
    rank: "Rank",
    user: "User",
    level: "Level",
    total_xp: "Total XP",
    no_users: "No users found matching",
    lvl_prefix: "Lvl"
  },
  ja: {
    leaderboard: "リーダーボード",
    search_placeholder: "ユーザーを検索...",
    loading: "ランキングを読み込み中...",
    rank: "ランク",
    user: "ユーザー",
    level: "レベル",
    total_xp: "合計XP",
    no_users: "一致するユーザーが見つかりません",
    lvl_prefix: "Lv"
  },
  ko: {
    leaderboard: "순위표",
    search_placeholder: "사용자 검색...",
    loading: "순위 불러오는 중...",
    rank: "순위",
    user: "사용자",
    level: "레벨",
    total_xp: "총 XP",
    no_users: "일치하는 사용자가 없습니다",
    lvl_prefix: "Lv"
  },
  fr: {
    leaderboard: "Classement",
    search_placeholder: "Rechercher un utilisateur...",
    loading: "Chargement du classement...",
    rank: "Rang",
    user: "Utilisateur",
    level: "Niveau",
    total_xp: "XP Total",
    no_users: "Aucun utilisateur trouvé pour",
    lvl_prefix: "Niv"
  },
  es: {
    leaderboard: "Tabla de clasificación",
    search_placeholder: "Buscar usuario...",
    loading: "Cargando clasificación...",
    rank: "Rango",
    user: "Usuario",
    level: "Nivel",
    total_xp: "XP Total",
    no_users: "No se encontraron usuarios para",
    lvl_prefix: "Nivel"
  },
  de: {
    leaderboard: "Bestenliste",
    search_placeholder: "Benutzer suchen...",
    loading: "Lade Rangliste...",
    rank: "Rang",
    user: "Benutzer",
    level: "Level",
    total_xp: "Gesamt-XP",
    no_users: "Keine Benutzer gefunden für",
    lvl_prefix: "Lvl"
  },
  tr: {
    leaderboard: "Liderlik Tablosu",
    search_placeholder: "Kullanıcı ara...",
    loading: "Sıralama yükleniyor...",
    rank: "Sıra",
    user: "Kullanıcı",
    level: "Seviye",
    total_xp: "Toplam XP",
    no_users: "Eşleşen kullanıcı bulunamadı",
    lvl_prefix: "Svy"
  },
  ar: {
    leaderboard: "لوحة المتصدرين",
    search_placeholder: "بحث عن مستخدم...",
    loading: "جارٍ تحميل التصنيفات...",
    rank: "الرتبة",
    user: "المستخدم",
    level: "المستوى",
    total_xp: "مجموع XP",
    no_users: "لم يتم العثور على مستخدمين مطابقين لـ",
    lvl_prefix: "مستوى"
  },
  pt: {
    leaderboard: "Classificação",
    search_placeholder: "Pesquisar usuário...",
    loading: "Carregando classificação...",
    rank: "Ranking",
    user: "Usuário",
    level: "Nível",
    total_xp: "XP Total",
    no_users: "Nenhum usuário encontrado para",
    lvl_prefix: "Nvl"
  },
  zh: {
    leaderboard: "排行榜",
    search_placeholder: "搜尋用戶...",
    loading: "正在加載排名...",
    rank: "排名",
    user: "用戶",
    level: "等級",
    total_xp: "總 XP",
    no_users: "未找到符合的用戶",
    lvl_prefix: "Lv"
  },
  ru: {
    leaderboard: "Таблица лидеров",
    search_placeholder: "Поиск пользователя...",
    loading: "Загрузка рейтинга...",
    rank: "Ранг",
    user: "Пользователь",
    level: "Уровень",
    total_xp: "Всего XP",
    no_users: "Пользователи не найдены",
    lvl_prefix: "Ур"
  }
};

const languages = [
  { code: 'en', name: 'English', flagCode: 'us' },
  { code: 'ja', name: '日本語', flagCode: 'jp' },
  { code: 'ko', name: '한국어', flagCode: 'kr' },
  { code: 'fr', name: 'Français', flagCode: 'fr' },
  { code: 'es', name: 'Español', flagCode: 'es' },
  { code: 'de', name: 'Deutsch', flagCode: 'de' },
  { code: 'tr', name: 'Türkçe', flagCode: 'tr' },
  { code: 'ar', name: 'العربية', flagCode: 'sa' },
  { code: 'pt', name: 'Português', flagCode: 'pt' },
  { code: 'zh', name: '中文', flagCode: 'cn' },
  { code: 'ru', name: 'Русский', flagCode: 'ru' },
];

export default function PublicLeaderboard() {
  const router = useRouter();
  const { guildId } = router.query;
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any[]>([]);
  const [guildName, setGuildName] = useState('Server');
  const [guildIcon, setGuildIcon] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [lang, setLang] = useState<keyof typeof translations>('en');

  useEffect(() => {
    // Auto-detect language on mount
    if (typeof window !== 'undefined') {
      const browserLang = navigator.language.split('-')[0];
      const isSupported = languages.some(l => l.code === browserLang);
      
      if (isSupported) {
        setLang(browserLang as keyof typeof translations);
      }
    }
  }, []);

  const t = translations[lang];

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
              <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">{t.leaderboard}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Language Selector */}
            <div className="relative group">
               <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-900/50 border border-gray-700 hover:bg-gray-800 transition-colors">
                  <Globe className="w-4 h-4 text-gray-400" />
                  <img 
                    src={`https://flagcdn.com/w40/${languages.find(l => l.code === lang)?.flagCode}.png`}
                    alt={lang}
                    className="w-5 h-3 object-cover rounded-sm"
                  />
               </button>
               
               <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top-right z-50 max-h-64 overflow-y-auto">
                  {languages.map((language) => (
                    <button
                      key={language.code}
                      onClick={() => setLang(language.code as any)}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-700 flex items-center gap-3 ${lang === language.code ? 'bg-indigo-500/10 text-indigo-400' : 'text-gray-300'}`}
                    >
                      <img 
                        src={`https://flagcdn.com/w40/${language.flagCode}.png`}
                        alt={language.name}
                        className="w-5 h-3 object-cover rounded-sm"
                      />
                      <span>{language.name}</span>
                    </button>
                  ))}
               </div>
            </div>

            <div className="relative">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
               <input 
                 type="text" 
                 placeholder={t.search_placeholder} 
                 value={search}
                 onChange={(e) => setSearch(e.target.value)}
                 className="bg-gray-900/50 border border-gray-700 rounded-full pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all w-64 text-gray-200 placeholder-gray-500"
               />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-12">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
             <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
             <p className="text-gray-400 animate-pulse">{t.loading}</p>
          </div>
        ) : (
          <div className="bg-gray-800/40 rounded-2xl border border-gray-700/50 overflow-hidden shadow-xl backdrop-blur-sm">
             <table className="w-full text-left border-collapse">
               <thead>
                 <tr className="border-b border-gray-700/50 bg-gray-800/80">
                   <th className="px-6 py-4 font-bold text-gray-400 text-xs uppercase tracking-wider w-24 text-center">{t.rank}</th>
                   <th className="px-6 py-4 font-bold text-gray-400 text-xs uppercase tracking-wider">{t.user}</th>
                   <th className="px-6 py-4 font-bold text-gray-400 text-xs uppercase tracking-wider text-center">{t.level}</th>
                   <th className="px-6 py-4 font-bold text-gray-400 text-xs uppercase tracking-wider text-right">{t.total_xp}</th>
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
                            {t.lvl_prefix} {user.level}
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
                        {t.no_users} "{search}"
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

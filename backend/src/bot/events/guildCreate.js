import { ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { config } from '../../config/config.js';

export const name = 'guildCreate';
export const once = false;

const translations = {
  en: {
    flag: '🇺🇸',
    label: 'English',
    title: 'Thanks For Inviting {botName}!',
    desc: 'Nearly every setting can be configured per-server with absolutely zero paywalls!\n\n**⚙️ Web Dashboard**\nFull control over your server settings via our [dashboard]({dashboardUrl}).\n\n**🛡️ AI Moderation & Security**\nAdvanced auto-mod, anti-raid, toxicity detection, and logging.\n\n**� Leveling & Social**\nXP system, rank cards, leaderboards, and reputation tracking.\n\n**🎫 Support Tickets**\nCustomizable ticket panels, transcripts, and support team management.\n\n**👋 Welcome & Birthdays**\nCustomizable welcome cards, auto-roles, and birthday celebrations.\n\n**📊 Engagement Tools**\nPolls, giveaways, suggestions, and activity analytics.\n\n**🌍 Utilities & Translation**\nReal-time message translation, server backups, and more.\n\n**❓ Need Help?**\nJoin our [Support Server]({supportUrl}) or use `/help`.',
    footer: 'ServerIQ • Powering Modern Communities',
    dashboard: 'Dashboard',
    support: 'Support Server'
  },
  es: {
    flag: '🇪🇸',
    label: 'Español',
    title: '¡Gracias por invitar a {botName}!',
    desc: '¡Casi todas las configuraciones se pueden ajustar por servidor sin ningún muro de pago!\n\n**⚙️ Panel Web**\nControl total sobre la configuración de tu servidor a través de nuestro [panel]({dashboardUrl}).\n\n**🛡️ Moderación IA y Seguridad**\nAuto-mod avanzado, anti-raid, detección de toxicidad y registros.\n\n**📈 Niveles y Social**\nSistema de XP, tarjetas de rango, tablas de clasificación y reputación.\n\n**🎫 Tickets de Soporte**\nPaneles de tickets personalizables, transcripciones y gestión de equipos.\n\n**👋 Bienvenida y Cumpleaños**\nTarjetas de bienvenida, auto-roles y celebraciones de cumpleaños.\n\n**📊 Herramientas de Participación**\nEncuestas, sorteos, sugerencias y análisis de actividad.\n\n**🌍 Utilidades y Traducción**\nTraducción en tiempo real, copias de seguridad del servidor y más.\n\n**❓ ¿Necesitas ayuda?**\nÚnete a nuestro [Servidor de Soporte]({supportUrl}) o usa `/help`.',
    footer: 'ServerIQ • Impulsando Comunidades Modernas',
    dashboard: 'Panel de Control',
    support: 'Servidor de Soporte'
  },
  fr: {
    flag: '🇫🇷',
    label: 'Français',
    title: 'Merci d\'avoir invité {botName} !',
    desc: 'Presque tous les paramètres peuvent être configurés par serveur sans aucun paywall !\n\n**⚙️ Tableau de bord Web**\nContrôle total via notre [tableau de bord]({dashboardUrl}).\n\n**🛡️ Modération IA & Sécurité**\nAuto-mod avancé, anti-raid, détection de toxicidad et journaux.\n\n**� Niveaux & Social**\nSystème d\'XP, cartes de rang, classements et réputation.\n\n**🎫 Tickets de Support**\nPanneaux de tickets personnalisables, transcriptions et gestion d\'équipe.\n\n**👋 Bienvenue & Anniversaires**\nCartes de bienvenue, rôles automatiques et anniversaires.\n\n**📊 Outils d\'Engagement**\nSondages, concours, suggestions et analyses d\'activité.\n\n**🌍 Utilitaires & Traduction**\nTraduction en temps réel, sauvegardes de serveur et plus.\n\n**❓ Besoin d\'aide ?**\nRejoignez notre [Serveur de Support]({supportUrl}) ou utilisez `/help`.',
    footer: 'ServerIQ • Propulser les Communautés Modernes',
    dashboard: 'Tableau de Bord',
    support: 'Serveur de Support'
  },
  de: {
    flag: '🇩🇪',
    label: 'Deutsch',
    title: 'Danke, dass du {botName} eingeladen hast!',
    desc: 'Fast jede Einstellung kann pro Server konfiguriert werden – absolut ohne Paywalls!\n\n**⚙️ Web-Dashboard**\nVolle Kontrolle über dein [Dashboard]({dashboardUrl}).\n\n**🛡️ KI-Moderation & Sicherheit**\nErweiterter Auto-Mod, Anti-Raid, Toxizitätserkennung und Logs.\n\n**� Leveling & Soziales**\nXP-System, Ranglisten und Reputationsverfolgung.\n\n**🎫 Support-Tickets**\nAnpassbare Ticket-Panels, Transkripte und Team-Management.\n\n**👋 Willkommen & Geburtstage**\nWillkommenskarten, Auto-Rollen und Geburtstagsfeiern.\n\n**📊 Engagement-Tools**\nUmfragen, Gewinnspiele, Vorschläge und Aktivitätsanalysen.\n\n**🌍 Dienstprogramme & Übersetzung**\nEchtzeit-Übersetzung, Server-Backups und mehr.\n\n**❓ Brauchst du Hilfe?**\nTritt unserem [Support-Server]({supportUrl}) bei oder nutze `/help`.',
    footer: 'ServerIQ • Moderne Communities stärken',
    dashboard: 'Dashboard',
    support: 'Support-Server'
  },
  it: {
    flag: '🇮🇹',
    label: 'Italiano',
    title: 'Grazie per aver invitato {botName}!',
    desc: 'Quasi ogni impostazione può essere configurata per server senza alcun paywall!\n\n**⚙️ Dashboard Web**\nControllo completo tramite la nostra [dashboard]({dashboardUrl}).\n\n**🛡️ Moderazione IA & Sicurezza**\nAuto-mod avanzato, anti-raid, rilevamento tossicità e log.\n\n**� Livelli & Social**\nSistema XP, carte rango, classifiche e reputazione.\n\n**🎫 Ticket di Supporto**\nPannelli ticket personalizzabili, trascrizioni e gestione team.\n\n**👋 Benvenuto & Compleanni**\nCartoline di benvenuto, ruoli automatici e compleanni.\n\n**📊 Strumenti di Coinvolgimento**\nSondaggi, giveaway, suggerimenti e analisi attività.\n\n**🌍 Utilità & Traduzione**\nTraduzione in tempo reale, backup del server e altro.\n\n**❓ Serve aiuto?**\nUnisciti al nostro [Server di Supporto]({supportUrl}) o usa `/help`.',
    footer: 'ServerIQ • Potenziare le Comunità Moderne',
    dashboard: 'Dashboard',
    support: 'Server di Supporto'
  },
  pt: {
    flag: '🇧🇷',
    label: 'Português',
    title: 'Obrigado por convidar o {botName}!',
    desc: 'Quase todas as configurações podem ser ajustadas por servidor sem nenhum paywall!\n\n**⚙️ Painel Web**\nControle total através do nosso [painel]({dashboardUrl}).\n\n**🛡️ Moderação IA & Segurança**\nAuto-mod avançado, anti-raid, detecção de toxicidade e logs.\n\n**� Níveis & Social**\nSistema de XP, cartões de rank, placares e reputação.\n\n**🎫 Tickets de Suporte**\nPainéis de tickets personalizáveis, transcrições e gestão de equipe.\n\n**👋 Boas-vindas & Aniversários**\nCartões de boas-vindas, auto-cargos e aniversários.\n\n**📊 Ferramentas de Engajamento**\nEnquetes, sorteios, sugestões e análise de atividade.\n\n**🌍 Utilitários & Tradução**\nTradução em tempo real, backups de servidor e mais.\n\n**❓ Precisa de ajuda?**\nEntre em nosso [Servidor de Suporte]({supportUrl}) ou use `/help`.',
    footer: 'ServerIQ • Impulsionando Comunidades Modernas',
    dashboard: 'Painel de Controle',
    support: 'Servidor de Suporte'
  },
  ru: {
    flag: '🇷🇺',
    label: 'Русский',
    title: 'Спасибо за приглашение {botName}!',
    desc: 'Почти все настройки бесплатны для каждого сервера!\n\n**⚙️ Веб-панель**\nПолный контроль через нашу [панель]({dashboardUrl}).\n\n**🛡️ ИИ Модерация и Защита**\nАвто-мод, анти-рейд, фильтр токсичности и логи.\n\n**� Уровни и Рейтинг**\nСистема XP, карточки рангов и таблицы лидеров.\n\n**🎫 Тикеты Поддержки**\nНастраиваемые панели тикетов, транскрипты и управление.\n\n**👋 Приветствия и Дни Рождения**\nКарточки приветствия, авто-роли и поздравления.\n\n**📊 Вовлечение**\nОпросы, розыгрыши, предложения и аналитика.\n\n**🌍 Утилиты и Перевод**\nПеревод в реальном времени, бэкапы и многое другое.\n\n**❓ Нужна помощь?**\nЗаходите на [Сервер Поддержки]({supportUrl}) или пишите `/help`.',
    footer: 'ServerIQ • Создание современных сообществ',
    dashboard: 'Панель управления',
    support: 'Сервер поддержки'
  },
  ja: {
    flag: '🇯🇵',
    label: '日本語',
    title: '{botName}を招待していただきありがとうございます！',
    desc: 'ほぼすべての設定をサーバーごとに無料で設定できます！\n\n**⚙️ ウェブダッシュボード**\n[ダッシュボード]({dashboardUrl})ですべての設定を管理。\n\n**🛡️ AIモデレーション＆セキュリティ**\n高度な自動モデレーション、アンチレイド、毒性検知。\n\n**📈 レベル＆ソーシャル**\nXPシステム、ランクカード、リーダーボード。\n\n**🎫 サポートチケット**\nカスタマイズ可能なチケットパネル、ログ保存、チーム管理。\n\n**👋 ウェルカム＆誕生日**\nウェルカムカード、自動ロール、誕生日のお祝い。\n\n**📊 エンゲージメントツール**\n投票、プレゼント企画、提案、アクティビティ分析。\n\n**🌍 ユーティリティ＆翻訳**\nリアルタイム翻訳、サーバーバックアップなど。\n\n**❓ ヘルプが必要ですか？**\n[サポートサーバー]({supportUrl})に参加するか、`/help`を使用してください。',
    footer: 'ServerIQ • 現代のコミュニティを支援',
    dashboard: 'ダッシュボード',
    support: 'サポートサーバー'
  },
  ko: {
    flag: '🇰🇷',
    label: '한국어',
    title: '{botName}를 초대해 주셔서 감사합니다!',
    desc: '거의 모든 설정을 무료로 서버별로 구성할 수 있습니다!\n\n**⚙️ 웹 대시보드**\n[대시보드]({dashboardUrl})를 통해 서버 설정을 완벽하게 제어하세요.\n\n**🛡️ AI 중재 및 보안**\n고급 자동 중재, 안티 레이드, 독성 감지 및 로깅.\n\n**📈 레벨링 및 소셜**\nXP 시스템, 랭크 카드, 리더보드 및 평판.\n\n**🎫 지원 티켓**\n사용자 정의 가능한 티켓 패널, 기록 및 팀 관리.\n\n**👋 환영 및 생일**\n환영 카드, 자동 역할 및 생일 축하.\n\n**📊 참여 도구**\n투표, 경품, 제안 및 활동 분석.\n\n**🌍 유틸리티 및 번역**\n실시간 번역, 서버 백업 및 기타.\n\n**❓ 도움이 필요하신가요?**\n[지원 서버]({supportUrl})에 참여하거나 `/help`를 사용하세요.',
    footer: 'ServerIQ • 현대 커뮤니티 강화',
    dashboard: '대시보드',
    support: '지원 서버'
  },
  zh: {
    flag: '🇨🇳',
    label: '中文',
    title: '感谢您邀请 {botName}！',
    desc: '几乎所有设置都可以按服务器免费配置！\n\n**⚙️ 网页仪表板**\n通过我们的[仪表板]({dashboardUrl})完全控制您的设置。\n\n**🛡️ AI 审核与安全**\n高级自动审核、反袭击、毒性检测和日志记录。\n\n**📈 等级与社交**\nXP 系统、等级卡、排行榜和声望。\n\n**🎫 支持工单**\n可自定义的工单面板、记录和团队管理。\n\n**👋 欢迎与生日**\n欢迎卡、自动角色和生日庆祝。\n\n**📊 互动工具**\n投票、赠品、建议和活动分析。\n\n**🌍 实用工具与翻译**\n实时翻译、服务器备份等。\n\n**❓ 需要帮助？**\n加入我们的 [支持服务器]({supportUrl}) 或使用 `/help`。',
    footer: 'ServerIQ •以此构建现代社区',
    dashboard: '仪表板',
    support: '支持服务器'
  },
  hi: {
    flag: '🇮🇳',
    label: 'हिन्दी',
    title: '{botName} को आमंत्रित करने के लिए धन्यवाद!',
    desc: 'लगभग हर सेटिंग को बिना किसी शुल्क के कॉन्फ़िगर किया जा सकता है!\n\n**⚙️ वेब डैशबोर्ड**\nहमारे [डैशबोर्ड]({dashboardUrl}) के माध्यम से पूर्ण नियंत्रण।\n\n**🛡️ AI मॉडरेशन और सुरक्षा**\nउन्नत ऑटो-मॉड, एंटी-रेड, विषाक्तता का पता लगाना और लॉग।\n\n**📈 लेवलिंग और सोशल**\nXP सिस्टम, रैंक कार्ड, लीडरबोर्ड और प्रतिष्ठा।\n\n**🎫 सपोर्ट टिकट**\nअनुकूलन योग्य टिकट पैनल, टेप और टीम प्रबंधन।\n\n**👋 स्वागत और जन्मदिन**\nस्वागत कार्ड, ऑटो-रोल और जन्मदिन समारोह।\n\n**📊 एंगेजमेंट टूल्स**\nपोल, गिवअवे, सुझाव और गतिविधि विश्लेषण।\n\n**🌍 उपयोगिताएँ और अनुवाद**\nरीयल-टाइम अनुवाद, सर्वर बैकअप और बहुत कुछ।\n\n**❓ मदद चाहिए?**\nहमारे [सपोर्ट सर्वर]({supportUrl}) से जुड़ें या `/help` का उपयोग करें।',
    footer: 'ServerIQ • आधुनिक समुदायों को सशक्त बनाना',
    dashboard: 'डैशबोर्ड',
    support: 'सपोर्ट सर्वर'
  }
};

export async function execute(guild) {
  console.log(`✨ Joined new server: ${guild.name} (${guild.id})`);

  // Find a suitable channel to send the welcome message
  let targetChannel = null;

  // Try system channel first
  if (guild.systemChannel && guild.systemChannel.permissionsFor(guild.members.me).has(PermissionFlagsBits.SendMessages)) {
    targetChannel = guild.systemChannel;
  } else {
    // Find first text channel where bot can send messages
    const channels = guild.channels.cache
      .filter(channel => 
        channel.type === ChannelType.GuildText &&
        channel.permissionsFor(guild.members.me).has(PermissionFlagsBits.SendMessages)
      )
      .sort((a, b) => a.position - b.position);
    
    targetChannel = channels.first();
  }

  if (!targetChannel) {
    console.log(`⚠️ Could not find a channel to send welcome message in ${guild.name}`);
    return;
  }

  // Send welcome message
  try {
    const dashboardUrl = 'https://onne.brevios.com/dashboard';
    const supportUrl = 'https://discord.gg/serveriq';

    const getWelcomePayload = (langCode) => {
      const t = translations[langCode] || translations['en'];
      
      // Description with replaced URLs and bot name
      const description = t.desc
        .replace(/{dashboardUrl}/g, dashboardUrl)
        .replace(/{supportUrl}/g, supportUrl);
        
      const title = t.title.replace(/{botName}/g, guild.client.user.username);

      // Components
      const rows = [];

      // Row 1: Main Action Buttons
      const mainRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel(t.dashboard)
          .setURL(dashboardUrl)
          .setStyle(ButtonStyle.Link)
          .setEmoji('⚙️'),
        new ButtonBuilder()
          .setLabel(t.support)
          .setURL(supportUrl)
          .setStyle(ButtonStyle.Link)
          .setEmoji('🛡️')
      );
      rows.push(mainRow);

      // Language Selection Rows (5 buttons per row max)
      const langCodes = Object.keys(translations);
      
      // Helper to split array into chunks
      const chunk = (arr, size) => Array.from({ length: Math.ceil(arr.length / size) }, (v, i) =>
        arr.slice(i * size, i * size + size)
      );

      const langChunks = chunk(langCodes, 5);

      langChunks.forEach(chunk => {
        const langRow = new ActionRowBuilder();
        chunk.forEach(code => {
          const langData = translations[code];
          langRow.addComponents(
            new ButtonBuilder()
              .setCustomId(`welcome_lang_${code}`)
              .setEmoji(langData.flag)
              .setStyle(code === langCode ? ButtonStyle.Primary : ButtonStyle.Secondary) // Highlight current lang
          );
        });
        rows.push(langRow);
      });

      return {
        embeds: [{
          color: 0x6366f1,
          title: title,
          description: description,
          footer: {
            text: t.footer,
            icon_url: guild.client.user.displayAvatarURL()
          },
          timestamp: new Date(),
          thumbnail: {
            url: guild.client.user.displayAvatarURL()
          }
        }],
        components: rows
      };
    };

    const message = await targetChannel.send(getWelcomePayload('en'));

    // Create collector for language buttons
    const collector = message.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 24 * 60 * 60 * 1000 // Listen for 24 hours
    });

    collector.on('collect', async (i) => {
      if (i.customId.startsWith('welcome_lang_')) {
        const newLang = i.customId.replace('welcome_lang_', '');
        await i.update(getWelcomePayload(newLang));
      }
    });

    console.log(`✅ Sent welcome message to ${guild.name}`);
  } catch (error) {
    console.error(`❌ Failed to send welcome message to ${guild.name}:`, error);
  }

  // Log the guild count
  console.log(`📊 Now serving ${guild.client.guilds.cache.size} servers`);
}

import { ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { config } from '../../config/config.js';

export const name = 'guildCreate';
export const once = false;

const translations = {
  en: {
    flag: 'ðŸ‡ºðŸ‡¸',
    label: 'English',
    title: 'Thanks For Inviting {botName}!',
    desc: 'Nearly every setting can be configured per-server with absolutely zero paywalls!\n\n**âš™ï¸ Web Dashboard**\nFull control over your server settings via our [dashboard]({dashboardUrl}).\n\n**ðŸ›¡ï¸ AI Moderation & Security**\nAdvanced auto-mod, anti-raid, toxicity detection, and logging.\n\n**ï¿½ Leveling & Social**\nXP system, rank cards, leaderboards, and reputation tracking.\n\n**ðŸŽ« Support Tickets**\nCustomizable ticket panels, transcripts, and support team management.\n\n**ðŸ‘‹ Welcome & Birthdays**\nCustomizable welcome cards, auto-roles, and birthday celebrations.\n\n**ðŸ“Š Engagement Tools**\nPolls, giveaways, suggestions, and activity analytics.\n\n**ðŸŒ Utilities & Translation**\nReal-time message translation, server backups, and more.\n\n**â“ Need Help?**\nJoin our [Support Server]({supportUrl}) or use `/help`.',
    footer: 'ServerIQ â€¢ Powering Modern Communities',
    dashboard: 'Dashboard',
    support: 'Support Server'
  },
  es: {
    flag: 'ðŸ‡ªðŸ‡¸',
    label: 'EspaÃ±ol',
    title: 'Â¡Gracias por invitar a {botName}!',
    desc: 'Â¡Casi todas las configuraciones se pueden ajustar por servidor sin ningÃºn muro de pago!\n\n**âš™ï¸ Panel Web**\nControl total sobre la configuraciÃ³n de tu servidor a travÃ©s de nuestro [panel]({dashboardUrl}).\n\n**ðŸ›¡ï¸ ModeraciÃ³n IA y Seguridad**\nAuto-mod avanzado, anti-raid, detecciÃ³n de toxicidad y registros.\n\n**ðŸ“ˆ Niveles y Social**\nSistema de XP, tarjetas de rango, tablas de clasificaciÃ³n y reputaciÃ³n.\n\n**ðŸŽ« Tickets de Soporte**\nPaneles de tickets personalizables, transcripciones y gestiÃ³n de equipos.\n\n**ðŸ‘‹ Bienvenida y CumpleaÃ±os**\nTarjetas de bienvenida, auto-roles y celebraciones de cumpleaÃ±os.\n\n**ðŸ“Š Herramientas de ParticipaciÃ³n**\nEncuestas, sorteos, sugerencias y anÃ¡lisis de actividad.\n\n**ðŸŒ Utilidades y TraducciÃ³n**\nTraducciÃ³n en tiempo real, copias de seguridad del servidor y mÃ¡s.\n\n**â“ Â¿Necesitas ayuda?**\nÃšnete a nuestro [Servidor de Soporte]({supportUrl}) o usa `/help`.',
    footer: 'ServerIQ â€¢ Impulsando Comunidades Modernas',
    dashboard: 'Panel de Control',
    support: 'Servidor de Soporte'
  },
  fr: {
    flag: 'ðŸ‡«ðŸ‡·',
    label: 'FranÃ§ais',
    title: 'Merci d\'avoir invitÃ© {botName} !',
    desc: 'Presque tous les paramÃ¨tres peuvent Ãªtre configurÃ©s par serveur sans aucun paywall !\n\n**âš™ï¸ Tableau de bord Web**\nContrÃ´le total via notre [tableau de bord]({dashboardUrl}).\n\n**ðŸ›¡ï¸ ModÃ©ration IA & SÃ©curitÃ©**\nAuto-mod avancÃ©, anti-raid, dÃ©tection de toxicidad et journaux.\n\n**ï¿½ Niveaux & Social**\nSystÃ¨me d\'XP, cartes de rang, classements et rÃ©putation.\n\n**ðŸŽ« Tickets de Support**\nPanneaux de tickets personnalisables, transcriptions et gestion d\'Ã©quipe.\n\n**ðŸ‘‹ Bienvenue & Anniversaires**\nCartes de bienvenue, rÃ´les automatiques et anniversaires.\n\n**ðŸ“Š Outils d\'Engagement**\nSondages, concours, suggestions et analyses d\'activitÃ©.\n\n**ðŸŒ Utilitaires & Traduction**\nTraduction en temps rÃ©el, sauvegardes de serveur et plus.\n\n**â“ Besoin d\'aide ?**\nRejoignez notre [Serveur de Support]({supportUrl}) ou utilisez `/help`.',
    footer: 'ServerIQ â€¢ Propulser les CommunautÃ©s Modernes',
    dashboard: 'Tableau de Bord',
    support: 'Serveur de Support'
  },
  de: {
    flag: 'ðŸ‡©ðŸ‡ª',
    label: 'Deutsch',
    title: 'Danke, dass du {botName} eingeladen hast!',
    desc: 'Fast jede Einstellung kann pro Server konfiguriert werden â€“ absolut ohne Paywalls!\n\n**âš™ï¸ Web-Dashboard**\nVolle Kontrolle Ã¼ber dein [Dashboard]({dashboardUrl}).\n\n**ðŸ›¡ï¸ KI-Moderation & Sicherheit**\nErweiterter Auto-Mod, Anti-Raid, ToxizitÃ¤tserkennung und Logs.\n\n**ï¿½ Leveling & Soziales**\nXP-System, Ranglisten und Reputationsverfolgung.\n\n**ðŸŽ« Support-Tickets**\nAnpassbare Ticket-Panels, Transkripte und Team-Management.\n\n**ðŸ‘‹ Willkommen & Geburtstage**\nWillkommenskarten, Auto-Rollen und Geburtstagsfeiern.\n\n**ðŸ“Š Engagement-Tools**\nUmfragen, Gewinnspiele, VorschlÃ¤ge und AktivitÃ¤tsanalysen.\n\n**ðŸŒ Dienstprogramme & Ãœbersetzung**\nEchtzeit-Ãœbersetzung, Server-Backups und mehr.\n\n**â“ Brauchst du Hilfe?**\nTritt unserem [Support-Server]({supportUrl}) bei oder nutze `/help`.',
    footer: 'ServerIQ â€¢ Moderne Communities stÃ¤rken',
    dashboard: 'Dashboard',
    support: 'Support-Server'
  },
  it: {
    flag: 'ðŸ‡®ðŸ‡¹',
    label: 'Italiano',
    title: 'Grazie per aver invitato {botName}!',
    desc: 'Quasi ogni impostazione puÃ² essere configurata per server senza alcun paywall!\n\n**âš™ï¸ Dashboard Web**\nControllo completo tramite la nostra [dashboard]({dashboardUrl}).\n\n**ðŸ›¡ï¸ Moderazione IA & Sicurezza**\nAuto-mod avanzato, anti-raid, rilevamento tossicitÃ  e log.\n\n**ï¿½ Livelli & Social**\nSistema XP, carte rango, classifiche e reputazione.\n\n**ðŸŽ« Ticket di Supporto**\nPannelli ticket personalizzabili, trascrizioni e gestione team.\n\n**ðŸ‘‹ Benvenuto & Compleanni**\nCartoline di benvenuto, ruoli automatici e compleanni.\n\n**ðŸ“Š Strumenti di Coinvolgimento**\nSondaggi, giveaway, suggerimenti e analisi attivitÃ .\n\n**ðŸŒ UtilitÃ  & Traduzione**\nTraduzione in tempo reale, backup del server e altro.\n\n**â“ Serve aiuto?**\nUnisciti al nostro [Server di Supporto]({supportUrl}) o usa `/help`.',
    footer: 'ServerIQ â€¢ Potenziare le ComunitÃ  Moderne',
    dashboard: 'Dashboard',
    support: 'Server di Supporto'
  },
  pt: {
    flag: 'ðŸ‡§ðŸ‡·',
    label: 'PortuguÃªs',
    title: 'Obrigado por convidar o {botName}!',
    desc: 'Quase todas as configuraÃ§Ãµes podem ser ajustadas por servidor sem nenhum paywall!\n\n**âš™ï¸ Painel Web**\nControle total atravÃ©s do nosso [painel]({dashboardUrl}).\n\n**ðŸ›¡ï¸ ModeraÃ§Ã£o IA & SeguranÃ§a**\nAuto-mod avanÃ§ado, anti-raid, detecÃ§Ã£o de toxicidade e logs.\n\n**ï¿½ NÃ­veis & Social**\nSistema de XP, cartÃµes de rank, placares e reputaÃ§Ã£o.\n\n**ðŸŽ« Tickets de Suporte**\nPainÃ©is de tickets personalizÃ¡veis, transcriÃ§Ãµes e gestÃ£o de equipe.\n\n**ðŸ‘‹ Boas-vindas & AniversÃ¡rios**\nCartÃµes de boas-vindas, auto-cargos e aniversÃ¡rios.\n\n**ðŸ“Š Ferramentas de Engajamento**\nEnquetes, sorteios, sugestÃµes e anÃ¡lise de atividade.\n\n**ðŸŒ UtilitÃ¡rios & TraduÃ§Ã£o**\nTraduÃ§Ã£o em tempo real, backups de servidor e mais.\n\n**â“ Precisa de ajuda?**\nEntre em nosso [Servidor de Suporte]({supportUrl}) ou use `/help`.',
    footer: 'ServerIQ â€¢ Impulsionando Comunidades Modernas',
    dashboard: 'Painel de Controle',
    support: 'Servidor de Suporte'
  },
  ru: {
    flag: 'ðŸ‡·ðŸ‡º',
    label: 'Ð ÑƒÑÑÐºÐ¸Ð¹',
    title: 'Ð¡Ð¿Ð°ÑÐ¸Ð±Ð¾ Ð·Ð° Ð¿Ñ€Ð¸Ð³Ð»Ð°ÑˆÐµÐ½Ð¸Ðµ {botName}!',
    desc: 'ÐŸÐ¾Ñ‡Ñ‚Ð¸ Ð²ÑÐµ Ð½Ð°ÑÑ‚Ñ€Ð¾Ð¹ÐºÐ¸ Ð±ÐµÑÐ¿Ð»Ð°Ñ‚Ð½Ñ‹ Ð´Ð»Ñ ÐºÐ°Ð¶Ð´Ð¾Ð³Ð¾ ÑÐµÑ€Ð²ÐµÑ€Ð°!\n\n**âš™ï¸ Ð’ÐµÐ±-Ð¿Ð°Ð½ÐµÐ»ÑŒ**\nÐŸÐ¾Ð»Ð½Ñ‹Ð¹ ÐºÐ¾Ð½Ñ‚Ñ€Ð¾Ð»ÑŒ Ñ‡ÐµÑ€ÐµÐ· Ð½Ð°ÑˆÑƒ [Ð¿Ð°Ð½ÐµÐ»ÑŒ]({dashboardUrl}).\n\n**ðŸ›¡ï¸ Ð˜Ð˜ ÐœÐ¾Ð´ÐµÑ€Ð°Ñ†Ð¸Ñ Ð¸ Ð—Ð°Ñ‰Ð¸Ñ‚Ð°**\nÐÐ²Ñ‚Ð¾-Ð¼Ð¾Ð´, Ð°Ð½Ñ‚Ð¸-Ñ€ÐµÐ¹Ð´, Ñ„Ð¸Ð»ÑŒÑ‚Ñ€ Ñ‚Ð¾ÐºÑÐ¸Ñ‡Ð½Ð¾ÑÑ‚Ð¸ Ð¸ Ð»Ð¾Ð³Ð¸.\n\n**ï¿½ Ð£Ñ€Ð¾Ð²Ð½Ð¸ Ð¸ Ð ÐµÐ¹Ñ‚Ð¸Ð½Ð³**\nÐ¡Ð¸ÑÑ‚ÐµÐ¼Ð° XP, ÐºÐ°Ñ€Ñ‚Ð¾Ñ‡ÐºÐ¸ Ñ€Ð°Ð½Ð³Ð¾Ð² Ð¸ Ñ‚Ð°Ð±Ð»Ð¸Ñ†Ñ‹ Ð»Ð¸Ð´ÐµÑ€Ð¾Ð².\n\n**ðŸŽ« Ð¢Ð¸ÐºÐµÑ‚Ñ‹ ÐŸÐ¾Ð´Ð´ÐµÑ€Ð¶ÐºÐ¸**\nÐÐ°ÑÑ‚Ñ€Ð°Ð¸Ð²Ð°ÐµÐ¼Ñ‹Ðµ Ð¿Ð°Ð½ÐµÐ»Ð¸ Ñ‚Ð¸ÐºÐµÑ‚Ð¾Ð², Ñ‚Ñ€Ð°Ð½ÑÐºÑ€Ð¸Ð¿Ñ‚Ñ‹ Ð¸ ÑƒÐ¿Ñ€Ð°Ð²Ð»ÐµÐ½Ð¸Ðµ.\n\n**ðŸ‘‹ ÐŸÑ€Ð¸Ð²ÐµÑ‚ÑÑ‚Ð²Ð¸Ñ Ð¸ Ð”Ð½Ð¸ Ð Ð¾Ð¶Ð´ÐµÐ½Ð¸Ñ**\nÐšÐ°Ñ€Ñ‚Ð¾Ñ‡ÐºÐ¸ Ð¿Ñ€Ð¸Ð²ÐµÑ‚ÑÑ‚Ð²Ð¸Ñ, Ð°Ð²Ñ‚Ð¾-Ñ€Ð¾Ð»Ð¸ Ð¸ Ð¿Ð¾Ð·Ð´Ñ€Ð°Ð²Ð»ÐµÐ½Ð¸Ñ.\n\n**ðŸ“Š Ð’Ð¾Ð²Ð»ÐµÑ‡ÐµÐ½Ð¸Ðµ**\nÐžÐ¿Ñ€Ð¾ÑÑ‹, Ñ€Ð¾Ð·Ñ‹Ð³Ñ€Ñ‹ÑˆÐ¸, Ð¿Ñ€ÐµÐ´Ð»Ð¾Ð¶ÐµÐ½Ð¸Ñ Ð¸ Ð°Ð½Ð°Ð»Ð¸Ñ‚Ð¸ÐºÐ°.\n\n**ðŸŒ Ð£Ñ‚Ð¸Ð»Ð¸Ñ‚Ñ‹ Ð¸ ÐŸÐµÑ€ÐµÐ²Ð¾Ð´**\nÐŸÐµÑ€ÐµÐ²Ð¾Ð´ Ð² Ñ€ÐµÐ°Ð»ÑŒÐ½Ð¾Ð¼ Ð²Ñ€ÐµÐ¼ÐµÐ½Ð¸, Ð±ÑÐºÐ°Ð¿Ñ‹ Ð¸ Ð¼Ð½Ð¾Ð³Ð¾Ðµ Ð´Ñ€ÑƒÐ³Ð¾Ðµ.\n\n**â“ ÐÑƒÐ¶Ð½Ð° Ð¿Ð¾Ð¼Ð¾Ñ‰ÑŒ?**\nÐ—Ð°Ñ…Ð¾Ð´Ð¸Ñ‚Ðµ Ð½Ð° [Ð¡ÐµÑ€Ð²ÐµÑ€ ÐŸÐ¾Ð´Ð´ÐµÑ€Ð¶ÐºÐ¸]({supportUrl}) Ð¸Ð»Ð¸ Ð¿Ð¸ÑˆÐ¸Ñ‚Ðµ `/help`.',
    footer: 'ServerIQ â€¢ Ð¡Ð¾Ð·Ð´Ð°Ð½Ð¸Ðµ ÑÐ¾Ð²Ñ€ÐµÐ¼ÐµÐ½Ð½Ñ‹Ñ… ÑÐ¾Ð¾Ð±Ñ‰ÐµÑÑ‚Ð²',
    dashboard: 'ÐŸÐ°Ð½ÐµÐ»ÑŒ ÑƒÐ¿Ñ€Ð°Ð²Ð»ÐµÐ½Ð¸Ñ',
    support: 'Ð¡ÐµÑ€Ð²ÐµÑ€ Ð¿Ð¾Ð´Ð´ÐµÑ€Ð¶ÐºÐ¸'
  },
  ja: {
    flag: 'ðŸ‡¯ðŸ‡µ',
    label: 'æ—¥æœ¬èªž',
    title: '{botName}ã‚’æ‹›å¾…ã—ã¦ã„ãŸã ãã‚ã‚ŠãŒã¨ã†ã”ã–ã„ã¾ã™ï¼',
    desc: 'ã»ã¼ã™ã¹ã¦ã®è¨­å®šã‚’ã‚µãƒ¼ãƒãƒ¼ã”ã¨ã«ç„¡æ–™ã§è¨­å®šã§ãã¾ã™ï¼\n\n**âš™ï¸ ã‚¦ã‚§ãƒ–ãƒ€ãƒƒã‚·ãƒ¥ãƒœãƒ¼ãƒ‰**\n[ãƒ€ãƒƒã‚·ãƒ¥ãƒœãƒ¼ãƒ‰]({dashboardUrl})ã§ã™ã¹ã¦ã®è¨­å®šã‚’ç®¡ç†ã€‚\n\n**ðŸ›¡ï¸ AIãƒ¢ãƒ‡ãƒ¬ãƒ¼ã‚·ãƒ§ãƒ³ï¼†ã‚»ã‚­ãƒ¥ãƒªãƒ†ã‚£**\né«˜åº¦ãªè‡ªå‹•ãƒ¢ãƒ‡ãƒ¬ãƒ¼ã‚·ãƒ§ãƒ³ã€ã‚¢ãƒ³ãƒãƒ¬ã‚¤ãƒ‰ã€æ¯’æ€§æ¤œçŸ¥ã€‚\n\n**ðŸ“ˆ ãƒ¬ãƒ™ãƒ«ï¼†ã‚½ãƒ¼ã‚·ãƒ£ãƒ«**\nXPã‚·ã‚¹ãƒ†ãƒ ã€ãƒ©ãƒ³ã‚¯ã‚«ãƒ¼ãƒ‰ã€ãƒªãƒ¼ãƒ€ãƒ¼ãƒœãƒ¼ãƒ‰ã€‚\n\n**ðŸŽ« ã‚µãƒãƒ¼ãƒˆãƒã‚±ãƒƒãƒˆ**\nã‚«ã‚¹ã‚¿ãƒžã‚¤ã‚ºå¯èƒ½ãªãƒã‚±ãƒƒãƒˆãƒ‘ãƒãƒ«ã€ãƒ­ã‚°ä¿å­˜ã€ãƒãƒ¼ãƒ ç®¡ç†ã€‚\n\n**ðŸ‘‹ ã‚¦ã‚§ãƒ«ã‚«ãƒ ï¼†èª•ç”Ÿæ—¥**\nã‚¦ã‚§ãƒ«ã‚«ãƒ ã‚«ãƒ¼ãƒ‰ã€è‡ªå‹•ãƒ­ãƒ¼ãƒ«ã€èª•ç”Ÿæ—¥ã®ãŠç¥ã„ã€‚\n\n**ðŸ“Š ã‚¨ãƒ³ã‚²ãƒ¼ã‚¸ãƒ¡ãƒ³ãƒˆãƒ„ãƒ¼ãƒ«**\næŠ•ç¥¨ã€ãƒ—ãƒ¬ã‚¼ãƒ³ãƒˆä¼ç”»ã€ææ¡ˆã€ã‚¢ã‚¯ãƒ†ã‚£ãƒ“ãƒ†ã‚£åˆ†æžã€‚\n\n**ðŸŒ ãƒ¦ãƒ¼ãƒ†ã‚£ãƒªãƒ†ã‚£ï¼†ç¿»è¨³**\nãƒªã‚¢ãƒ«ã‚¿ã‚¤ãƒ ç¿»è¨³ã€ã‚µãƒ¼ãƒãƒ¼ãƒãƒƒã‚¯ã‚¢ãƒƒãƒ—ãªã©ã€‚\n\n**â“ ãƒ˜ãƒ«ãƒ—ãŒå¿…è¦ã§ã™ã‹ï¼Ÿ**\n[ã‚µãƒãƒ¼ãƒˆã‚µãƒ¼ãƒãƒ¼]({supportUrl})ã«å‚åŠ ã™ã‚‹ã‹ã€`/help`ã‚’ä½¿ç”¨ã—ã¦ãã ã•ã„ã€‚',
    footer: 'ServerIQ â€¢ ç¾ä»£ã®ã‚³ãƒŸãƒ¥ãƒ‹ãƒ†ã‚£ã‚’æ”¯æ´',
    dashboard: 'ãƒ€ãƒƒã‚·ãƒ¥ãƒœãƒ¼ãƒ‰',
    support: 'ã‚µãƒãƒ¼ãƒˆã‚µãƒ¼ãƒãƒ¼'
  },
  ko: {
    flag: 'ðŸ‡°ðŸ‡·',
    label: 'í•œêµ­ì–´',
    title: '{botName}ë¥¼ ì´ˆëŒ€í•´ ì£¼ì…”ì„œ ê°ì‚¬í•©ë‹ˆë‹¤!',
    desc: 'ê±°ì˜ ëª¨ë“  ì„¤ì •ì„ ë¬´ë£Œë¡œ ì„œë²„ë³„ë¡œ êµ¬ì„±í•  ìˆ˜ ìžˆìŠµë‹ˆë‹¤!\n\n**âš™ï¸ ì›¹ ëŒ€ì‹œë³´ë“œ**\n[ëŒ€ì‹œë³´ë“œ]({dashboardUrl})ë¥¼ í†µí•´ ì„œë²„ ì„¤ì •ì„ ì™„ë²½í•˜ê²Œ ì œì–´í•˜ì„¸ìš”.\n\n**ðŸ›¡ï¸ AI ì¤‘ìž¬ ë° ë³´ì•ˆ**\nê³ ê¸‰ ìžë™ ì¤‘ìž¬, ì•ˆí‹° ë ˆì´ë“œ, ë…ì„± ê°ì§€ ë° ë¡œê¹….\n\n**ðŸ“ˆ ë ˆë²¨ë§ ë° ì†Œì…œ**\nXP ì‹œìŠ¤í…œ, ëž­í¬ ì¹´ë“œ, ë¦¬ë”ë³´ë“œ ë° í‰íŒ.\n\n**ðŸŽ« ì§€ì› í‹°ì¼“**\nì‚¬ìš©ìž ì •ì˜ ê°€ëŠ¥í•œ í‹°ì¼“ íŒ¨ë„, ê¸°ë¡ ë° íŒ€ ê´€ë¦¬.\n\n**ðŸ‘‹ í™˜ì˜ ë° ìƒì¼**\ní™˜ì˜ ì¹´ë“œ, ìžë™ ì—­í•  ë° ìƒì¼ ì¶•í•˜.\n\n**ðŸ“Š ì°¸ì—¬ ë„êµ¬**\níˆ¬í‘œ, ê²½í’ˆ, ì œì•ˆ ë° í™œë™ ë¶„ì„.\n\n**ðŸŒ ìœ í‹¸ë¦¬í‹° ë° ë²ˆì—­**\nì‹¤ì‹œê°„ ë²ˆì—­, ì„œë²„ ë°±ì—… ë° ê¸°íƒ€.\n\n**â“ ë„ì›€ì´ í•„ìš”í•˜ì‹ ê°€ìš”?**\n[ì§€ì› ì„œë²„]({supportUrl})ì— ì°¸ì—¬í•˜ê±°ë‚˜ `/help`ë¥¼ ì‚¬ìš©í•˜ì„¸ìš”.',
    footer: 'ServerIQ â€¢ í˜„ëŒ€ ì»¤ë®¤ë‹ˆí‹° ê°•í™”',
    dashboard: 'ëŒ€ì‹œë³´ë“œ',
    support: 'ì§€ì› ì„œë²„'
  },
  zh: {
    flag: 'ðŸ‡¨ðŸ‡³',
    label: 'ä¸­æ–‡',
    title: 'æ„Ÿè°¢æ‚¨é‚€è¯· {botName}ï¼',
    desc: 'å‡ ä¹Žæ‰€æœ‰è®¾ç½®éƒ½å¯ä»¥æŒ‰æœåŠ¡å™¨å…è´¹é…ç½®ï¼\n\n**âš™ï¸ ç½‘é¡µä»ªè¡¨æ¿**\né€šè¿‡æˆ‘ä»¬çš„[ä»ªè¡¨æ¿]({dashboardUrl})å®Œå…¨æŽ§åˆ¶æ‚¨çš„è®¾ç½®ã€‚\n\n**ðŸ›¡ï¸ AI å®¡æ ¸ä¸Žå®‰å…¨**\né«˜çº§è‡ªåŠ¨å®¡æ ¸ã€åè¢­å‡»ã€æ¯’æ€§æ£€æµ‹å’Œæ—¥å¿—è®°å½•ã€‚\n\n**ðŸ“ˆ ç­‰çº§ä¸Žç¤¾äº¤**\nXP ç³»ç»Ÿã€ç­‰çº§å¡ã€æŽ’è¡Œæ¦œå’Œå£°æœ›ã€‚\n\n**ðŸŽ« æ”¯æŒå·¥å•**\nå¯è‡ªå®šä¹‰çš„å·¥å•é¢æ¿ã€è®°å½•å’Œå›¢é˜Ÿç®¡ç†ã€‚\n\n**ðŸ‘‹ æ¬¢è¿Žä¸Žç”Ÿæ—¥**\næ¬¢è¿Žå¡ã€è‡ªåŠ¨è§’è‰²å’Œç”Ÿæ—¥åº†ç¥ã€‚\n\n**ðŸ“Š äº’åŠ¨å·¥å…·**\næŠ•ç¥¨ã€èµ å“ã€å»ºè®®å’Œæ´»åŠ¨åˆ†æžã€‚\n\n**ðŸŒ å®žç”¨å·¥å…·ä¸Žç¿»è¯‘**\nå®žæ—¶ç¿»è¯‘ã€æœåŠ¡å™¨å¤‡ä»½ç­‰ã€‚\n\n**â“ éœ€è¦å¸®åŠ©ï¼Ÿ**\nåŠ å…¥æˆ‘ä»¬çš„ [æ”¯æŒæœåŠ¡å™¨]({supportUrl}) æˆ–ä½¿ç”¨ `/help`ã€‚',
    footer: 'ServerIQ â€¢ä»¥æ­¤æž„å»ºçŽ°ä»£ç¤¾åŒº',
    dashboard: 'ä»ªè¡¨æ¿',
    support: 'æ”¯æŒæœåŠ¡å™¨'
  },
  hi: {
    flag: 'ðŸ‡®ðŸ‡³',
    label: 'à¤¹à¤¿à¤¨à¥à¤¦à¥€',
    title: '{botName} à¤•à¥‹ à¤†à¤®à¤‚à¤¤à¥à¤°à¤¿à¤¤ à¤•à¤°à¤¨à¥‡ à¤•à¥‡ à¤²à¤¿à¤ à¤§à¤¨à¥à¤¯à¤µà¤¾à¤¦!',
    desc: 'à¤²à¤—à¤­à¤— à¤¹à¤° à¤¸à¥‡à¤Ÿà¤¿à¤‚à¤— à¤•à¥‹ à¤¬à¤¿à¤¨à¤¾ à¤•à¤¿à¤¸à¥€ à¤¶à¥à¤²à¥à¤• à¤•à¥‡ à¤•à¥‰à¤¨à¥à¤«à¤¼à¤¿à¤—à¤° à¤•à¤¿à¤¯à¤¾ à¤œà¤¾ à¤¸à¤•à¤¤à¤¾ à¤¹à¥ˆ!\n\n**âš™ï¸ à¤µà¥‡à¤¬ à¤¡à¥ˆà¤¶à¤¬à¥‹à¤°à¥à¤¡**\nà¤¹à¤®à¤¾à¤°à¥‡ [à¤¡à¥ˆà¤¶à¤¬à¥‹à¤°à¥à¤¡]({dashboardUrl}) à¤•à¥‡ à¤®à¤¾à¤§à¥à¤¯à¤® à¤¸à¥‡ à¤ªà¥‚à¤°à¥à¤£ à¤¨à¤¿à¤¯à¤‚à¤¤à¥à¤°à¤£à¥¤\n\n**ðŸ›¡ï¸ AI à¤®à¥‰à¤¡à¤°à¥‡à¤¶à¤¨ à¤”à¤° à¤¸à¥à¤°à¤•à¥à¤·à¤¾**\nà¤‰à¤¨à¥à¤¨à¤¤ à¤‘à¤Ÿà¥‹-à¤®à¥‰à¤¡, à¤à¤‚à¤Ÿà¥€-à¤°à¥‡à¤¡, à¤µà¤¿à¤·à¤¾à¤•à¥à¤¤à¤¤à¤¾ à¤•à¤¾ à¤ªà¤¤à¤¾ à¤²à¤—à¤¾à¤¨à¤¾ à¤”à¤° à¤²à¥‰à¤—à¥¤\n\n**ðŸ“ˆ à¤²à¥‡à¤µà¤²à¤¿à¤‚à¤— à¤”à¤° à¤¸à¥‹à¤¶à¤²**\nXP à¤¸à¤¿à¤¸à¥à¤Ÿà¤®, à¤°à¥ˆà¤‚à¤• à¤•à¤¾à¤°à¥à¤¡, à¤²à¥€à¤¡à¤°à¤¬à¥‹à¤°à¥à¤¡ à¤”à¤° à¤ªà¥à¤°à¤¤à¤¿à¤·à¥à¤ à¤¾à¥¤\n\n**ðŸŽ« à¤¸à¤ªà¥‹à¤°à¥à¤Ÿ à¤Ÿà¤¿à¤•à¤Ÿ**\nà¤…à¤¨à¥à¤•à¥‚à¤²à¤¨ à¤¯à¥‹à¤—à¥à¤¯ à¤Ÿà¤¿à¤•à¤Ÿ à¤ªà¥ˆà¤¨à¤², à¤Ÿà¥‡à¤ª à¤”à¤° à¤Ÿà¥€à¤® à¤ªà¥à¤°à¤¬à¤‚à¤§à¤¨à¥¤\n\n**ðŸ‘‹ à¤¸à¥à¤µà¤¾à¤—à¤¤ à¤”à¤° à¤œà¤¨à¥à¤®à¤¦à¤¿à¤¨**\nà¤¸à¥à¤µà¤¾à¤—à¤¤ à¤•à¤¾à¤°à¥à¤¡, à¤‘à¤Ÿà¥‹-à¤°à¥‹à¤² à¤”à¤° à¤œà¤¨à¥à¤®à¤¦à¤¿à¤¨ à¤¸à¤®à¤¾à¤°à¥‹à¤¹à¥¤\n\n**ðŸ“Š à¤à¤‚à¤—à¥‡à¤œà¤®à¥‡à¤‚à¤Ÿ à¤Ÿà¥‚à¤²à¥à¤¸**\nà¤ªà¥‹à¤², à¤—à¤¿à¤µà¤…à¤µà¥‡, à¤¸à¥à¤à¤¾à¤µ à¤”à¤° à¤—à¤¤à¤¿à¤µà¤¿à¤§à¤¿ à¤µà¤¿à¤¶à¥à¤²à¥‡à¤·à¤£à¥¤\n\n**ðŸŒ à¤‰à¤ªà¤¯à¥‹à¤—à¤¿à¤¤à¤¾à¤à¤ à¤”à¤° à¤…à¤¨à¥à¤µà¤¾à¤¦**\nà¤°à¥€à¤¯à¤²-à¤Ÿà¤¾à¤‡à¤® à¤…à¤¨à¥à¤µà¤¾à¤¦, à¤¸à¤°à¥à¤µà¤° à¤¬à¥ˆà¤•à¤…à¤ª à¤”à¤° à¤¬à¤¹à¥à¤¤ à¤•à¥à¤›à¥¤\n\n**â“ à¤®à¤¦à¤¦ à¤šà¤¾à¤¹à¤¿à¤?**\nà¤¹à¤®à¤¾à¤°à¥‡ [à¤¸à¤ªà¥‹à¤°à¥à¤Ÿ à¤¸à¤°à¥à¤µà¤°]({supportUrl}) à¤¸à¥‡ à¤œà¥à¤¡à¤¼à¥‡à¤‚ à¤¯à¤¾ `/help` à¤•à¤¾ à¤‰à¤ªà¤¯à¥‹à¤— à¤•à¤°à¥‡à¤‚à¥¤',
    footer: 'ServerIQ â€¢ à¤†à¤§à¥à¤¨à¤¿à¤• à¤¸à¤®à¥à¤¦à¤¾à¤¯à¥‹à¤‚ à¤•à¥‹ à¤¸à¤¶à¤•à¥à¤¤ à¤¬à¤¨à¤¾à¤¨à¤¾',
    dashboard: 'à¤¡à¥ˆà¤¶à¤¬à¥‹à¤°à¥à¤¡',
    support: 'à¤¸à¤ªà¥‹à¤°à¥à¤Ÿ à¤¸à¤°à¥à¤µà¤°'
  }
};

export async function execute(guild) {
  console.log(`âœ¨ Joined new server: ${guild.name} (${guild.id})`);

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
    console.log(`âš ï¸ Could not find a channel to send welcome message in ${guild.name}`);
    return;
  }

  // Send welcome message
  try {
    const dashboardUrl = 'https://Saya.brevios.com/dashboard';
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
          .setEmoji('âš™ï¸'),
        new ButtonBuilder()
          .setLabel(t.support)
          .setURL(supportUrl)
          .setStyle(ButtonStyle.Link)
          .setEmoji('ðŸ›¡ï¸')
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

    console.log(`âœ… Sent welcome message to ${guild.name}`);
  } catch (error) {
    console.error(`âŒ Failed to send welcome message to ${guild.name}:`, error);
  }

  // Log the guild count
  console.log(`ðŸ“Š Now serving ${guild.client.guilds.cache.size} servers`);
}

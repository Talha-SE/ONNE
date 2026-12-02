import { ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { config } from '../../config/config.js';

export const name = 'guildCreate';
export const once = false;

const translations = {
  en: {
        flag: '🇺🇸',
    label: 'English',
    title: 'Thanks For Inviting {botName}!',
    desc: 'Nearly every setting can be configured per-server with absolutely zero paywalls!\n\n**�a"️ Web Dashboard**\nFull control over your server settings via our [dashboard]({dashboardUrl}).\n\n**�x:�️ AI Moderation & Security**\nAdvanced auto-mod, anti-raid, toxicity detection, and logging.\n\n**� Leveling & Social**\nXP system, rank cards, leaderboards, and reputation tracking.\n\n**�x}� Support Tickets**\nCustomizable ticket panels, transcripts, and support team management.\n\n**�x9 Welcome & Birthdays**\nCustomizable welcome cards, auto-roles, and birthday celebrations.\n\n**�x` Engagement Tools**\nPolls, giveaways, suggestions, and activity analytics.\n\n**�xR� Utilities & Translation**\nReal-time message translation, server backups, and more.\n\n**� Need Help?**\nJoin our [Support Server]({supportUrl}) or use `/help`.',
    footer: 'Saya ⬢ Powering Modern Communities',
    dashboard: 'Dashboard',
    support: 'Support Server'
  },
  es: {
        flag: '🇪🇸',
    label: 'Español',
    title: '¡Gracias por invitar a {botName}!',
    desc: '¡Casi todas las configuraciones se pueden ajustar por servidor sin ningún muro de pago!\n\n**�a"️ Panel Web**\nControl total sobre la configuración de tu servidor a través de nuestro [panel]({dashboardUrl}).\n\n**�x:�️ Moderación IA y Seguridad**\nAuto-mod avanzado, anti-raid, detección de toxicidad y registros.\n\n**�x� Niveles y Social**\nSistema de XP, tarjetas de rango, tablas de clasificación y reputación.\n\n**�x}� Tickets de Soporte**\nPaneles de tickets personalizables, transcripciones y gestión de equipos.\n\n**�x9 Bienvenida y Cumpleaños**\nTarjetas de bienvenida, auto-roles y celebraciones de cumpleaños.\n\n**�x` Herramientas de Participación**\nEncuestas, sorteos, sugerencias y análisis de actividad.\n\n**�xR� Utilidades y Traducción**\nTraducción en tiempo real, copias de seguridad del servidor y más.\n\n**� ¿Necesitas ayuda?**\n�anete a nuestro [Servidor de Soporte]({supportUrl}) o usa `/help`.',
    footer: 'Saya ⬢ Impulsando Comunidades Modernas',
    dashboard: 'Panel de Control',
    support: 'Servidor de Soporte'
  },
  fr: {
        flag: '🇫🇷',
    label: 'Français',
    title: 'Merci d\'avoir invité {botName} !',
    desc: 'Presque tous les paramètres peuvent être configurés par serveur sans aucun paywall !\n\n**�a"️ Tableau de bord Web**\nContrôle total via notre [tableau de bord]({dashboardUrl}).\n\n**�x:�️ Modération IA & Sécurité**\nAuto-mod avancé, anti-raid, détection de toxicidad et journaux.\n\n**� Niveaux & Social**\nSystème d\'XP, cartes de rang, classements et réputation.\n\n**�x}� Tickets de Support**\nPanneaux de tickets personnalisables, transcriptions et gestion d\'équipe.\n\n**�x9 Bienvenue & Anniversaires**\nCartes de bienvenue, rôles automatiques et anniversaires.\n\n**�x` Outils d\'Engagement**\nSondages, concours, suggestions et analyses d\'activité.\n\n**�xR� Utilitaires & Traduction**\nTraduction en temps réel, sauvegardes de serveur et plus.\n\n**� Besoin d\'aide ?**\nRejoignez notre [Serveur de Support]({supportUrl}) ou utilisez `/help`.',
    footer: 'Saya ⬢ Propulser les Communautés Modernes',
    dashboard: 'Tableau de Bord',
    support: 'Serveur de Support'
  },
  de: {
        flag: '🇩🇪',
    label: 'Deutsch',
    title: 'Danke, dass du {botName} eingeladen hast!',
    desc: 'Fast jede Einstellung kann pro Server konfiguriert werden � absolut ohne Paywalls!\n\n**�a"️ Web-Dashboard**\nVolle Kontrolle über dein [Dashboard]({dashboardUrl}).\n\n**�x:�️ KI-Moderation & Sicherheit**\nErweiterter Auto-Mod, Anti-Raid, Toxizitätserkennung und Logs.\n\n**� Leveling & Soziales**\nXP-System, Ranglisten und Reputationsverfolgung.\n\n**�x}� Support-Tickets**\nAnpassbare Ticket-Panels, Transkripte und Team-Management.\n\n**�x9 Willkommen & Geburtstage**\nWillkommenskarten, Auto-Rollen und Geburtstagsfeiern.\n\n**�x` Engagement-Tools**\nUmfragen, Gewinnspiele, Vorschläge und Aktivitätsanalysen.\n\n**�xR� Dienstprogramme & �Sbersetzung**\nEchtzeit-�Sbersetzung, Server-Backups und mehr.\n\n**� Brauchst du Hilfe?**\nTritt unserem [Support-Server]({supportUrl}) bei oder nutze `/help`.',
    footer: 'Saya ⬢ Moderne Communities stärken',
    dashboard: 'Dashboard',
    support: 'Support-Server'
  },
  it: {
        flag: '🇮🇹',
    label: 'Italiano',
    title: 'Grazie per aver invitato {botName}!',
    desc: 'Quasi ogni impostazione può essere configurata per server senza alcun paywall!\n\n**�a"️ Dashboard Web**\nControllo completo tramite la nostra [dashboard]({dashboardUrl}).\n\n**�x:�️ Moderazione IA & Sicurezza**\nAuto-mod avanzato, anti-raid, rilevamento tossicità e log.\n\n**� Livelli & Social**\nSistema XP, carte rango, classifiche e reputazione.\n\n**�x}� Ticket di Supporto**\nPannelli ticket personalizzabili, trascrizioni e gestione team.\n\n**�x9 Benvenuto & Compleanni**\nCartoline di benvenuto, ruoli automatici e compleanni.\n\n**�x` Strumenti di Coinvolgimento**\nSondaggi, giveaway, suggerimenti e analisi attività.\n\n**�xR� Utilità & Traduzione**\nTraduzione in tempo reale, backup del server e altro.\n\n**� Serve aiuto?**\nUnisciti al nostro [Server di Supporto]({supportUrl}) o usa `/help`.',
    footer: 'Saya ⬢ Potenziare le Comunità Moderne',
    dashboard: 'Dashboard',
    support: 'Server di Supporto'
  },
  pt: {
        flag: '🇧🇷',
    label: 'Português',
    title: 'Obrigado por convidar o {botName}!',
    desc: 'Quase todas as configurações podem ser ajustadas por servidor sem nenhum paywall!\n\n**�a"️ Painel Web**\nControle total através do nosso [painel]({dashboardUrl}).\n\n**�x:�️ Moderação IA & Segurança**\nAuto-mod avançado, anti-raid, detecção de toxicidade e logs.\n\n**� Níveis & Social**\nSistema de XP, cartões de rank, placares e reputação.\n\n**�x}� Tickets de Suporte**\nPainéis de tickets personalizáveis, transcrições e gestão de equipe.\n\n**�x9 Boas-vindas & Aniversários**\nCartões de boas-vindas, auto-cargos e aniversários.\n\n**�x` Ferramentas de Engajamento**\nEnquetes, sorteios, sugestões e análise de atividade.\n\n**�xR� Utilitários & Tradução**\nTradução em tempo real, backups de servidor e mais.\n\n**� Precisa de ajuda?**\nEntre em nosso [Servidor de Suporte]({supportUrl}) ou use `/help`.',
    footer: 'Saya ⬢ Impulsionando Comunidades Modernas',
    dashboard: 'Painel de Controle',
    support: 'Servidor de Suporte'
  },
  ru: {
    flag: '🇷🇺',
    label: 'Рђсский',
    title: 'Спасибо за пѬигла��ение {botName}!',
    desc: '�xо�!�и все нас�Ѭойки беспла�н�9 для каждого сеѬвеѬа!\n\n**�a"️ �еб-панел�R**\n�xолн�9й кон�Ѭол�R �!еѬез на��ђ [панел�R]({dashboardUrl}).\n\n**�x:�️ ���� �SодеѬа� ия и �а�0и�а**\nАв�о-мод, ан�и-Ѭейд, �ил�R�Ѭ �окси�!нос�и и логи.\n\n**� УѬовни и Рей�инг**\nСис�ема XP, каѬ�о�!ки Ѭангов и �абли� �9 лидеѬов.\n\n**�x}� Тике��9 �xоддеѬжки**\nНас�Ѭаиваем�9е панели �ике�ов, �ѬанскѬип��9 и ђпѬавление.\n\n**�x9 �xѬиве�с�вия и �ни Рождения**\n�aаѬ�о�!ки пѬиве�с�вия, ав�о-Ѭоли и поздѬавления.\n\n**�x` �овле�!ение**\n�~пѬос�9, Ѭоз�9гѬ�9��и, пѬедложения и анали�ика.\n\n**�xR� У�или��9 и �xеѬевод**\n�xеѬевод в Ѭеал�Rном вѬемени, бэкап�9 и многое дѬђгое.\n\n**� Нђжна помо�0�R?**\n�а�&оди�е на [СеѬвеѬ �xоддеѬжки]({supportUrl}) или пи��и�е `/help`.',
    footer: 'Saya ⬢ Создание совѬеменн�9�& сооб�0ес�в',
    dashboard: '�xанел�R ђпѬавления',
    support: 'СеѬвеѬ поддеѬжки'
  },
  ja: {
    flag: '🇯🇵',
    label: '���S��~',
    title: '{botName}��9:�&�て��xだき��`�Rと� ���ま�"！',
    desc: 'ほぼ�"べての設�a���㒼㒐㒼�とに���"で設�aできま�"！\n\n**�a"️ �����㒬㒒��㒥�S㒼�0**\n[㒬㒒��㒥�S㒼�0]({dashboardUrl})で�"べての設�a�管� �\n\n**�x:�️ AI㒢�!㒬㒼��㒧㒳� ����㒥㒪� ��**\n��度な�!��9"㒢�!㒬㒼��㒧㒳㬁��㒳㒁㒬���0㬁�欧�S�x��\n\n**�x� 㒬�"㒫� ��㒼��㒣㒫**\nXP����� 㒠㬁㒩㒳����㒼�0㬁㒪㒼㒬㒼�S㒼�0�\n\n**�x}� ��㒝㒼��㒁��㒒��**\n�������~����可蒽な㒁��㒒���㒍㒫㬁㒭��保��㬁㒁㒼㒠管� �\n\n**�x9 ����㒫��㒠� �"�x��**\n����㒫��㒠��㒼�0㬁�!��9"㒭㒼㒫㬁�"�x��の�`祝��\n\n**�x` ��㒳��㒼��㒡㒳���㒼㒫**\n�`"票㬁�㒬��㒳��企��㬁提��㬁����� ���� ���� �~��\n\n**�xR� 㒦㒼� ��㒪� ��� 翻訳**\n㒪��㒫����㒠翻訳㬁��㒼㒐㒼㒐㒒����㒒�など�\n\n**� ��㒫��R�&要で�"�9�x**\n[��㒝㒼����㒼㒐㒼]({supportUrl})に��`��"�9�9㬁`/help`�使���てくだ�"��',
    footer: 'Saya ⬢ 現代の���x㒥�9� �����援',
    dashboard: '㒬㒒��㒥�S㒼�0',
    support: '��㒝㒼����㒼㒐㒼'
  },
  ko: {
    flag: '🇰🇷',
    label: '�"S국��',
    title: '{botName}를 ���R��"� 주�&�S 감���"��9��9�!',
    desc: '거�� 모�� ���"� 무�R�S �S���S 구���"� ��� �~��`��9��9�!\n\n**�a"️ �:� �R��9S보�S**\n[�R��9S보�S]({dashboardUrl})를 � ��"� �S� ���"� �"벽�"��R �S���"����a.\n\n**�x:�️ AI ��~� 및 보�"�**\n고�0 �~��" ��~�, �"��9� ��이�S, �&�� 감짬 및 �S�&.\n\n**�x� ��벨링 및 � R�&S**\nXP �9S�`��&S, �~�크 카�S, 리�보�S 및 �0�R�.\n\n**�x}� 짬�:� �9��**\n���a��~� �"�� 갬�`��"S �9�� �R���, 기록 및 �R� 괬리.\n\n**�x9 �"��܁ 및 쒝일**\n�"��܁ 카�S, �~��" ���"� 및 쒝일 �"�"�.\n\n**�x` 참�� �구**\n�Ƭ�S, 경��, �S�"� 및 �"S�" ���.\n\n**�xR� �S��9�리�9� 및 ����**\n�9��9S� ����, �S� 백�& 및 기풬.\n\n**� ��:�이 �"�a�"��9�갬�a?**\n[짬�:� �S�]({supportUrl})�� 참���"�거�� `/help`를 ���a��"����a.',
    footer: 'Saya ⬢ ���R� 커뮤�9��9� �"�"',
    dashboard: '�R��9S보�S',
    support: '짬�:� �S�'
  },
  zh: {
    flag: '🇨🇳',
    label: '中�!',
    title: '�x谢����请 {botName}！',
    desc: '�!��}�0��S0设置钽可以�R0�S��`��"��&�费�&�置！\n\n**�a"️ �页仪表板**\n�a�!��们�a[仪表板]({dashboardUrl})�R�&��}��ƶ���a设置�\n\n**�x:�️ AI 审核�}�0�&�**\n��级�!��`�审核㬁反袭�!�㬁�欧棬�9�R���记�"�\n\n**�x� �0级�}社交**\nXP 系�x㬁�0级卡㬁�}�R�S�R声�S:�\n\n**�x}� ���R�工�"**\n可�!��a�0�a工�"面板㬁记�"�R�:���x管� �\n\n**�x9 欢�}�}�x��**\n欢�}卡㬁�!��`���0��R�x��� 祝�\n\n**�x` ��`�工�&�**\n�`"票㬁赠��㬁建议�R活�`��� �~��\n\n**�xR� �~��工�&��}翻�**\n�~��翻�㬁�S��`��"��!份�0�\n\n**� �S�要帮�`��x**\n�`��&���们�a [���R��S��`��"�]({supportUrl}) ��使�� `/help`�',
    footer: 'Saya ⬢以此�~建�}�代社�R�',
    dashboard: '仪表板',
    support: '���R��S��`��"�'
  },
  hi: {
        flag: '🇮🇳',
    label: 'हिन्द६',
    title: '{botName} �"�9 � म�त्रित �"रन�! �"�! लिए धन्यवाद!',
    desc: 'ल�भ� हर स�!�xि�� �"�9 बिना �"िस६ शुल्�" �"�! �"�0न्फ़ि�र �"िया �Sा स�"ता ह��!\n\n**�a"️ व�!ब ड��शब�9र्ड**\nहमार�! [ड��शब�9र्ड]({dashboardUrl}) �"�! माध्यम स�! प�र्ण निय�त्रण।\n\n**�x:�️ AI म�0डर�!शन �र सुर�"्षा**\n�0न्नत ��x�9-म�0ड, ए��x६-र�!ड, विषा�"्तता �"ा पता ल�ाना �र ल�0�।\n\n**�x� ल�!वलि�� �र स�9शल**\nXP सिस्�xम, र����" �"ार्ड, ल६डरब�9र्ड �र प्रतिष्ठा।\n\n**�x}� सप�9र्�x �xि�"�x**\n�&नु�"�लन य�9�्य �xि�"�x प��नल, �x�!प �र �x६म प्रब�धन।\n\n**�x9 स्वा�त �र �Sन्मदिन**\nस्वा�त �"ार्ड, ��x�9-र�9ल �र �Sन्मदिन समार�9ह।\n\n**�x` ए���!�Sम�!��x �x�ल्स**\nप�9ल, �िव�&व�!, सुझाव �र �तिविधि विश्ल�!षण।\n\n**�xR� �0पय�9�िताएँ �र �&नुवाद**\nर६यल-�xा�!म �&नुवाद, सर्वर ब���"�&प �र बहुत �"ु�:।\n\n**� मदद �aाहिए?**\nहमार�! [सप�9र्�x सर्वर]({supportUrl}) स�! �Sुड़�!� या `/help` �"ा �0पय�9� �"र�!�।',
    footer: 'Saya ⬢ � ध�नि�" सम�दाय�9� �"�9 सश�"�त बनाना',
    dashboard: 'ड��शब�9र्ड',
    support: 'सप�9र्�x सर्वर'
  }
};

export async function execute(guild) {
  console.log(`�S� Joined new server: ${guild.name} (${guild.id})`);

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
    console.log(`�a�️ Could not find a channel to send welcome message in ${guild.name}`);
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
          .setEmoji('�a"️'),
        new ButtonBuilder()
          .setLabel(t.support)
          .setURL(supportUrl)
          .setStyle(ButtonStyle.Link)
          .setEmoji('�x:�️')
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

    console.log(`�S& Sent welcome message to ${guild.name}`);
  } catch (error) {
    console.error(`�R Failed to send welcome message to ${guild.name}:`, error);
  }

  // Log the guild count
  console.log(`Now serving ${guild.client.guilds.cache.size} servers`);
}

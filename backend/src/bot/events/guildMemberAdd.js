import { Events, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { LocalizationService } from '../../services/LocalizationService.js';
import { RoleManager } from '../../services/roleManager.js';
import { generateWelcomeMessage } from '../../services/mistralWelcome.js';
import { generateCode } from '../../services/verification.js';
import { checkRaid } from '../../services/antiRaid.js';

export const name = Events.GuildMemberAdd;

export async function execute(member) {
  try {
    const settings = await GuildSettings.findOne({ guildId: member.guild.id }).lean();
    
    // Evaluate 0-day time-based rules (e.g. Newbie role) immediately
    await RoleManager.evaluateTimeInServerRules(member.guild, member);
    
    if (!settings) return;

    // --- 0. Anti-Raid Check ---
    // If raid action is taken (kick/ban), stop processing welcome/captcha
    const raidActionTaken = await checkRaid(member, settings);
    if (raidActionTaken) return;

    // --- 1. DM Welcome Message ---
    if (settings.dmWelcomeEnabled && settings.dmWelcomeMessage) {
      const dmMessage = settings.dmWelcomeMessage
        .replace('{user}', member.user.toString())
        .replace('{username}', member.user.username)
        .replace('{server}', member.guild.name)
        .replace('{memberCount}', member.guild.memberCount.toString());
      
      try {
        await member.send(dmMessage);
      } catch (err) {
        console.log(`Could not DM welcome message to ${member.user.tag}`);
      }
    }

    // --- 2. Captcha Verification ---
    if (settings.captchaEnabled) {
      const code = generateCode(member.id);
      const lang = settings.language || 'en';
      
      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setCustomId(`verify_captcha_btn_${member.guild.id}`)
            .setLabel(LocalizationService.get('captcha_verify_btn', lang))
            .setStyle(ButtonStyle.Success)
            .setEmoji('🛡️')
        );

      try {
        const title = LocalizationService.get('captcha_title', lang);
        const welcome = LocalizationService.get('captcha_welcome', lang, { server: member.guild.name });
        const instructions = LocalizationService.get('captcha_instructions', lang, { code });

        await member.send({
          content: `${title}\n${welcome}\n\n${instructions}`,
          components: [row]
        });
        console.log(`Sent captcha challenge to ${member.user.tag}`);
      } catch (err) {
        console.error(`Could not DM captcha to ${member.user.tag}:`, err);
        // Fallback: Mention in welcome channel if possible?
        if (settings.welcomeChannelId) {
          const channel = member.guild.channels.cache.get(settings.welcomeChannelId);
          if (channel) {
             const failMsg = LocalizationService.get('captcha_dm_fail', lang, { user: member.user.toString() });
             await channel.send(failMsg);
          }
        }
      }

      // STOP here for roles - do NOT grant auto-roles if captcha is enabled
      // Roles will be granted upon successful verification
    } else {
      // --- 3. Auto Roles (Only if Captcha is disabled) ---
      if (settings.autoRoles && settings.autoRoles.length > 0) {
        const roles = settings.autoRoles
          .map(roleId => member.guild.roles.cache.get(roleId))
          .filter(role => role);
        
        if (roles.length > 0) {
          await member.roles.add(roles);
          console.log(`✅ Added ${roles.length} auto-role(s) to ${member.user.tag}`);
        }
      }
    }

    if (!settings.welcomeEnabled) return;

    // Send welcome message (Public Channel)
    if (settings.welcomeChannelId) {
      const channel = member.guild.channels.cache.get(settings.welcomeChannelId);
      if (channel) {
        let messageToSend = null;

        // 1. Try AI Message if enabled
        if (settings.aiWelcomeEnabled) {
          try {
            const lang = settings.language || 'en';
            messageToSend = await generateWelcomeMessage(member, member.guild.name, lang);
          } catch (e) {
            console.error('AI Welcome Message generation failed, falling back to template', e);
          }
        }

        // 2. Fallback to Template/Variants if no AI message
        if (!messageToSend) {
          // A/B Testing: Choose message variant based on weights
          let messageTemplate = settings.welcomeMessage;
          if (settings.welcomeVariants && settings.welcomeVariants.length > 0) {
            const totalWeight = settings.welcomeVariants.reduce((sum, v) => sum + (v.weight || 50), 0);
            let random = Math.random() * totalWeight;
            let selectedVariant = settings.welcomeVariants[0];
            
            for (const variant of settings.welcomeVariants) {
              random -= (variant.weight || 50);
              if (random <= 0) {
                selectedVariant = variant;
                break;
              }
            }
            
            messageTemplate = selectedVariant.message;
            
            // Increment sent count and sample size for analytics
            await GuildSettings.updateOne(
              { guildId: member.guild.id, 'welcomeVariants._id': selectedVariant._id },
              { 
                $inc: { 
                  'welcomeVariants.$.sentCount': 1,
                  'welcomeVariants.$.metrics.sampleSize': 1 
                } 
              }
            );
          }

          messageToSend = messageTemplate
            .replace('{user}', member.user.toString())
            .replace('{username}', member.user.username)
            .replace('{server}', member.guild.name)
            .replace('{memberCount}', member.guild.memberCount.toString())
            .replace('{joinDate}', new Date().toLocaleDateString());
        }
        
        if (messageToSend) {
          await channel.send(messageToSend);
        }
      }
    }

    // Role Workflows (Trigger: Join)
    if (settings.roleWorkflowsEnabled && settings.roleWorkflows && settings.roleWorkflows.length > 0) {
      const joinWorkflows = settings.roleWorkflows.filter(w => w.enabled && w.trigger.type === 'join');
      
      for (const workflow of joinWorkflows) {
        // Execute actions
        for (const action of workflow.actions) {
          try {
            if (action.type === 'add_role') {
              const role = member.guild.roles.cache.get(action.value);
              if (role) await member.roles.add(role);
            } else if (action.type === 'remove_role') {
              const role = member.guild.roles.cache.get(action.value);
              if (role) await member.roles.remove(role);
            } else if (action.type === 'send_message') {
              const dmChannel = await member.createDM();
              await dmChannel.send(action.value);
            }
          } catch (err) {
            console.error(`Failed to execute action ${action.type} for workflow ${workflow.name}:`, err);
          }
        }
      }
    }


    // Send Onboarding Checklist via DM
    if (settings.onboardingChecklist && settings.onboardingChecklist.length > 0) {
      const checklist = settings.onboardingChecklist
        .map(item => `• **${item.task}**: ${item.link || ''}`)
        .join('\n');
      
      try {
        const lang = settings.language || 'en';
        const welcomeMsg = LocalizationService.get('onboarding_welcome', lang, {
          guild: member.guild.name,
          checklist: checklist
        });
        await member.send(welcomeMsg);
      } catch (dmError) {
        console.log(`Could not DM ${member.user.tag} (DMs likely closed)`);
      }
    }
  } catch (error) {
    console.error('❌ Error in guildMemberAdd event:', error);
  }
}

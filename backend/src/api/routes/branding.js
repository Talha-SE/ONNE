import { Router } from 'express';
import { GuildSettings } from '../../models/GuildSettings.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { requireFeature } from '../middleware/featureAccess.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), requireFeature('branding')];

function getDefaultBranding() {
  return {
    enabled: false,
    botDisplayName: '',
    botAvatarUrl: '',
    accentColor: '#5865F2',
    headerTagline: '',
    footerText: '',
    buttonStyle: 'glass',
    panelStyle: 'aurora',
  };
}

function sanitizeBrandingInput(input = {}) {
  const safe = getDefaultBranding();
  const clean = {
    ...safe,
    ...input,
  };

  clean.enabled = Boolean(clean.enabled);
  clean.botDisplayName = String(clean.botDisplayName || '').slice(0, 64).trim();
  clean.botAvatarUrl = String(clean.botAvatarUrl || '').slice(0, 10000).trim();
  clean.accentColor = String(clean.accentColor || safe.accentColor).trim();
  clean.headerTagline = String(clean.headerTagline || '').slice(0, 100).trim();
  clean.footerText = String(clean.footerText || '').slice(0, 120).trim();

  if (!/^#[0-9a-fA-F]{6}$/.test(clean.accentColor)) {
    clean.accentColor = safe.accentColor;
  }

  const allowedButton = new Set(['glass', 'solid', 'neon']);
  const allowedPanel = new Set(['aurora', 'midnight', 'minimal']);
  if (!allowedButton.has(clean.buttonStyle)) clean.buttonStyle = safe.buttonStyle;
  if (!allowedPanel.has(clean.panelStyle)) clean.panelStyle = safe.panelStyle;

  return clean;
}

router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    let settings = await GuildSettings.findOne({ guildId });
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
    }

    res.json({
      branding: {
        ...getDefaultBranding(),
        ...(settings.branding || {}),
      },
    });
  } catch (error) {
    console.error('Error fetching branding settings:', error);
    res.status(500).json({ error: 'Failed to fetch branding settings' });
  }
});

router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const updates = sanitizeBrandingInput(req.body || {});

    let settings = await GuildSettings.findOne({ guildId });
    if (!settings) {
      settings = new GuildSettings({ guildId });
    }

    settings.branding = updates;
    await settings.save();

    res.json({
      success: true,
      branding: settings.branding,
    });
  } catch (error) {
    console.error('Error updating branding settings:', error);
    res.status(500).json({ error: 'Failed to update branding settings' });
  }
});

export default router;

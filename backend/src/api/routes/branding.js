import { Router } from 'express';
import { GuildSettings } from '../../models/GuildSettings.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { requireFeature } from '../middleware/featureAccess.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), requireFeature('branding')];
const MAX_AVATAR_DATA_URL_CHARS = 750000;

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
  clean.botAvatarUrl = String(clean.botAvatarUrl || '').trim();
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

  if (clean.botAvatarUrl) {
    const isHttpUrl = /^https?:\/\/\S+$/i.test(clean.botAvatarUrl);
    const isDataImage = /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(clean.botAvatarUrl);
    if (!isHttpUrl && !isDataImage) {
      clean.botAvatarUrl = '';
    }
  }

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
    const rawAvatar = String(req.body?.botAvatarUrl || '').trim();
    if (rawAvatar.startsWith('data:image/') && rawAvatar.length > MAX_AVATAR_DATA_URL_CHARS) {
      return res.status(400).json({
        error: 'Uploaded image is too large. Please upload a smaller image.',
      });
    }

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

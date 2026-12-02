import { Router } from 'express';
import jwt from 'jsonwebtoken';
import fetch from 'node-fetch';
import { PermissionFlagsBits } from 'discord.js';
import { getClient } from '../../bot/index.js';
import { config } from '../../config/config.js';

const router = Router();

// Discord OAuth callback
router.post('/callback', async (req, res) => {
  const { code, redirectUri: clientRedirectUri } = req.body;

  if (!code) {
    return res.status(400).json({ error: 'No code provided' });
  }

  try {
    // Determine the correct redirect_uri based on the request origin or validated clientRedirectUri
    const allowedOrigins = config.api.frontendUrl
      .split(',')
      .map(url => url.trim().replace(/\/+$/, ''))
      .filter(Boolean);
    const origin = (req.get('origin') || '').replace(/\/+$/, '');

    let redirectUri = `${allowedOrigins.includes(origin) ? origin : allowedOrigins[0]}/login`;
    if (typeof clientRedirectUri === 'string' && clientRedirectUri.endsWith('/login')) {
      try {
        const parsedOrigin = new URL(clientRedirectUri).origin;
        if (allowedOrigins.includes(parsedOrigin) || (origin && parsedOrigin === origin)) {
          redirectUri = `${parsedOrigin}/login`;
        }
      } catch {
        // Ignore invalid URL and fall back to allowedOrigins
      }
    }

    // Exchange code for access token
    const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: config.discord.clientId,
        client_secret: config.discord.clientSecret,
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      console.error('Discord OAuth token exchange failed:', tokenData, 'redirect_uri:', redirectUri);
      return res.status(400).json({
        error: tokenData.error_description || tokenData.error || 'Failed to get access token',
      });
    }

    // Get user info
    const userResponse = await fetch('https://discord.com/api/users/@me', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    const userData = await userResponse.json();

    if (!userData?.id) {
      return res.status(400).json({ error: 'Failed to fetch Discord user profile' });
    }

    // Get user's guilds
    const guildsResponse = await fetch('https://discord.com/api/users/@me/guilds', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    const userGuildsRaw = await guildsResponse.json();
    const userGuilds = Array.isArray(userGuildsRaw) ? userGuildsRaw : [];

    // Create JWT token
    const token = jwt.sign(
      {
        id: userData.id,
        username: userData.username,
        discriminator: userData.discriminator,
        avatar: userData.avatar,
        guilds: userGuilds.map(g => g.id),
      },
      config.jwt.secret,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: userData.id,
        username: userData.username,
        discriminator: userData.discriminator,
        avatar: `https://cdn.discordapp.com/avatars/${userData.id}/${userData.avatar}.png`,
      },
    });
  } catch (error) {
    console.error('OAuth error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Get mutual guilds (where both user and bot are present)
router.get('/guilds', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, config.jwt.secret);
    
    const client = getClient();
    const userGuildIds = decoded.guilds || [];
    
    // Get mutual guilds (where both user and bot are present AND user has ManageGuild permission)
    const mutualGuilds = [];
    
    for (const guildId of userGuildIds) {
      const guild = client.guilds.cache.get(guildId);
      if (guild) {
        try {
          const member = await guild.members.fetch(decoded.id);
          if (member && (member.permissions.has(PermissionFlagsBits.ManageGuild) || member.permissions.has(PermissionFlagsBits.Administrator))) {
            mutualGuilds.push({
              id: guild.id,
              name: guild.name,
              icon: guild.iconURL(),
              memberCount: guild.memberCount,
            });
          }
        } catch (err) {
          // Member might not be in cache or other error, skip
          console.warn(`Could not fetch member ${decoded.id} for guild ${guildId}:`, err);
        }
      }
    }

    res.json({ guilds: mutualGuilds });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }

    console.error('Error fetching guilds:', error);
    res.status(500).json({ error: 'Failed to fetch guilds' });
  }
});

// Verify JWT token
router.get('/me', (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.replace('Bearer ', '');

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    res.json({ authenticated: true, user: decoded });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }

    res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;

import { createCanvas, loadImage } from '@napi-rs/canvas';
import { UserActivity } from '../../models/UserActivity.js';

export async function generateRankCard(target, activity, settings, rank) {
    // Determine user object and display name
    const userObj = target.user || target;
    const displayName = target.displayName || userObj.username;
    
    const config = settings?.leveling?.rankCard || {
        template: 'classic',
        background: '#23272a',
        overlayOpacity: 0.7,
        textColor: '#ffffff',
        progressBarColor: '#5865F2'
    };

    // Calculate Progress
    const currentLevelXp = Math.pow(activity.level / 0.1, 2);
    const nextLevelXp = Math.pow((activity.level + 1) / 0.1, 2);
    const progress = (activity.xp - currentLevelXp) / (nextLevelXp - currentLevelXp);
    
    // --- CANVAS GENERATION ---
    const width = 934;
    const height = 282;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // Helper to load avatar
    const getAvatar = async () => {
        try {
            const avatarURL = target.displayAvatarURL({ extension: 'png', size: 256 });
            return await loadImage(avatarURL);
        } catch (e) {
            return null; // Handle fallback in draw
        }
    };

    const avatar = await getAvatar();
    const template = config.template || 'classic';

    // 1. Background & Texture Logic
    if (config.backgroundTexture) {
        const t = config.backgroundTexture;
        ctx.save();

        if (t === 'hearts') {
            // Background: Red
            ctx.fillStyle = '#ff4d4d';
            ctx.fillRect(0, 0, width, height);
            
            // Pattern: Lighter Hearts
            ctx.fillStyle = '#ff9999';
            ctx.globalAlpha = 0.5;
            const size = 60;
            for (let y = 0; y < height; y += size) {
                for (let x = 0; x < width; x += size) {
                    ctx.beginPath();
                    const hx = x + size/2;
                    const hy = y + size/2;
                    const hs = size * 0.5;
                    ctx.moveTo(hx, hy + hs/4);
                    ctx.bezierCurveTo(hx, hy, hx - hs/2, hy, hx - hs/2, hy + hs/4);
                    ctx.bezierCurveTo(hx - hs/2, hy + hs/2, hx, hy + hs*0.8, hx, hy + hs);
                    ctx.bezierCurveTo(hx, hy + hs*0.8, hx + hs/2, hy + hs/2, hx + hs/2, hy + hs/4);
                    ctx.bezierCurveTo(hx + hs/2, hy, hx, hy, hx, hy + hs/4);
                    ctx.fill();
                }
            }
        } else if (t === 'cheese') {
            // Background: Yellow
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(0, 0, width, height);
            
            // Pattern: Cheese Wedges
            const size = 50;
            for (let y = 0; y < height; y += size * 1.5) {
                for (let x = 0; x < width; x += size * 1.5) {
                    const offset = (y / (size * 1.5)) % 2 === 0 ? 0 : size * 0.75;
                    const wx = x + offset;
                    const wy = y;
                    
                    // Draw Triangle Wedge
                    ctx.fillStyle = '#e6a800'; // Darker Cheese Color
                    ctx.beginPath();
                    ctx.moveTo(wx, wy); // Top
                    ctx.lineTo(wx + size/2, wy + size); // Right Bottom
                    ctx.lineTo(wx - size/2, wy + size); // Left Bottom
                    ctx.closePath();
                    ctx.fill();

                    // Holes inside the wedge (Background color)
                    ctx.fillStyle = '#ffcc00';
                    ctx.beginPath();
                    ctx.arc(wx, wy + size*0.5, size*0.1, 0, Math.PI*2); // Center hole
                    ctx.fill();
                    
                    ctx.beginPath();
                    ctx.arc(wx - size*0.2, wy + size*0.8, size*0.08, 0, Math.PI*2); // Left hole
                    ctx.fill();

                    ctx.beginPath();
                    ctx.arc(wx + size*0.2, wy + size*0.7, size*0.06, 0, Math.PI*2); // Right hole
                    ctx.fill();
                }
            }
        } else if (t === 'sun') {
            // Background: Orange
            ctx.fillStyle = '#ffa500';
            ctx.fillRect(0, 0, width, height);
            
            // Pattern: Lighter Rays
            ctx.fillStyle = '#ff8c00';
            const cx = width / 2;
            const cy = height / 2;
            const rays = 24;
            for (let i = 0; i < rays; i++) {
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                const angle = (Math.PI * 2 * i) / rays;
                const nextAngle = (Math.PI * 2 * (i + 0.5)) / rays;
                const len = Math.max(width, height) * 1.5;
                ctx.lineTo(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len);
                ctx.lineTo(cx + Math.cos(nextAngle) * len, cy + Math.sin(nextAngle) * len);
                ctx.closePath();
                ctx.fill();
            }
        } else if (t === 'circuit') {
            // Background: Dark Blue
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, width, height);
            
            // Pattern: Cyan Lines
            ctx.strokeStyle = '#0ea5e9';
            ctx.fillStyle = '#0ea5e9';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            
            // Deterministic random
            let seed = 123;
            const random = () => {
                const x = Math.sin(seed++) * 10000;
                return x - Math.floor(x);
            };

            for (let i = 0; i < 20; i++) {
                ctx.beginPath();
                let x = random() * width;
                let y = random() * height;
                ctx.moveTo(x, y);
                // Draw path
                for(let j=0; j<3; j++) {
                    if (random() > 0.5) x += (random() > 0.5 ? 50 : -50);
                    else y += (random() > 0.5 ? 50 : -50);
                    ctx.lineTo(x, y);
                }
                ctx.stroke();
                // Draw node
                ctx.beginPath();
                ctx.arc(x, y, 4, 0, Math.PI*2);
                ctx.fill();
            }
        } else if (t === 'hex') {
            // Background: Dark Grey
            ctx.fillStyle = '#111827';
            ctx.fillRect(0, 0, width, height);
            
            // Pattern: Lighter Hexes
            ctx.strokeStyle = '#374151';
            ctx.lineWidth = 2;
            const size = 40;
            const h = size * Math.sqrt(3);
            for (let y = -size; y < height + size; y += h) {
                for (let x = -size; x < width + size; x += size * 3) {
                    [0, size * 1.5].forEach(offset => {
                        const hx = x + offset;
                        const hy = y + (offset ? h/2 : 0);
                        ctx.beginPath();
                        for (let i = 0; i < 6; i++) {
                            const angle = Math.PI / 3 * i;
                            const px = hx + size * Math.cos(angle);
                            const py = hy + size * Math.sin(angle);
                            if (i === 0) ctx.moveTo(px, py);
                            else ctx.lineTo(px, py);
                        }
                        ctx.closePath();
                        ctx.stroke();
                    });
                }
            }
        }
        
        ctx.restore();
    } else {
        // Fallback: Solid Color
        ctx.fillStyle = config.background.startsWith('#') ? config.background : '#23272a';
        ctx.fillRect(0, 0, width, height);
    }

    // --- TEMPLATE LOGIC ---

    if (template === 'wide') {
        // === WIDE BANNER TEMPLATE ===
        
        // Overlay
        ctx.fillStyle = `rgba(0, 0, 0, ${config.overlayOpacity})`;
        ctx.fillRect(0, 0, width, height);

        const padding = 50;

        // Avatar (Right Side, Rotated)
        const avatarSize = 200;
        const avatarX = width - avatarSize - padding;
        const avatarY = (height - avatarSize) / 2;
        
        ctx.save();
        ctx.translate(avatarX + avatarSize/2, avatarY + avatarSize/2);
        ctx.rotate(5 * Math.PI / 180); // 5 deg rotation
        ctx.translate(-(avatarX + avatarSize/2), -(avatarY + avatarSize/2));
        
        // Avatar Border/Shadow
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 20;
        ctx.fillStyle = '#222';
        ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize); // Backing
        
        ctx.beginPath();
        ctx.roundRect(avatarX, avatarY, avatarSize, avatarSize, 20);
        ctx.clip();
        
        if (avatar) {
            ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
        } else {
            ctx.fillStyle = config.progressBarColor;
            ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
        }
        
        // Border
        ctx.strokeStyle = config.progressBarColor;
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.restore();

        // Text Info (Left Side)
        ctx.shadowBlur = 0;
        ctx.textAlign = 'left';
        ctx.fillStyle = config.textColor;
        
        // Username
        ctx.font = 'bold 60px Arial';
        ctx.fillText(displayName, padding, 100);
        
        // Rank & Level
        ctx.font = '30px Arial';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillText(`#${rank} RANK • LEVEL ${activity.level}`, padding, 150);

        // Progress Bar
        const barY = 200;
        const barHeight = 20;
        const barWidth = width - avatarSize - (padding * 3);
        
        // Bar BG
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.roundRect(padding, barY, barWidth, barHeight, 10);
        ctx.fill();
        
        // Bar Fill
        const clampedProgress = Math.max(0, Math.min(1, progress));
        const fillWidth = barWidth * clampedProgress;
        
        if (fillWidth > 0) {
            ctx.fillStyle = config.progressBarColor;
            ctx.beginPath();
            ctx.roundRect(padding, barY, fillWidth, barHeight, 10);
            ctx.fill();
        }

        // XP Text
        ctx.font = '20px Arial';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillText(`${Math.floor(activity.xp)} / ${Math.floor(nextLevelXp)} XP`, padding, barY + barHeight + 30);


    } else if (template === 'neon') {
        // === NEON CYBER TEMPLATE ===
        
        // Dark overlay forced for contrast
        ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0.8, config.overlayOpacity)})`;
        ctx.fillRect(0, 0, width, height);

        // Neon Border
        ctx.strokeStyle = config.progressBarColor;
        ctx.lineWidth = 4;
        ctx.shadowColor = config.progressBarColor;
        ctx.shadowBlur = 20;
        ctx.strokeRect(20, 20, width - 40, height - 40);

        const padding = 60;
        
        // Avatar (Hexagon Clip)
        const avatarSize = 160;
        const avatarX = padding;
        const avatarY = (height - avatarSize) / 2;
        
        ctx.save();
        ctx.beginPath();
        // Hexagon shape
        const aX = avatarX + avatarSize/2;
        const aY = avatarY + avatarSize/2;
        const r = avatarSize/2;
        for (let i = 0; i < 6; i++) {
            ctx.lineTo(aX + r * Math.cos(i * 2 * Math.PI / 6), aY + r * Math.sin(i * 2 * Math.PI / 6));
        }
        ctx.closePath();
        ctx.clip();

        if (avatar) {
            ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
        } else {
            ctx.fillStyle = config.progressBarColor;
            ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
        }
        ctx.restore();

        // Hexagon Border
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            ctx.lineTo(aX + r * Math.cos(i * 2 * Math.PI / 6), aY + r * Math.sin(i * 2 * Math.PI / 6));
        }
        ctx.closePath();
        ctx.lineWidth = 5;
        ctx.strokeStyle = config.progressBarColor;
        ctx.stroke();

        // Text
        const textX = avatarX + avatarSize + 40;
        
        ctx.fillStyle = config.textColor;
        ctx.shadowColor = config.progressBarColor;
        ctx.shadowBlur = 10;
        ctx.font = 'bold 50px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(displayName.toUpperCase(), textX, 100);

        ctx.shadowBlur = 0;
        ctx.font = '30px Arial';
        ctx.fillStyle = config.progressBarColor;
        ctx.fillText(`LVL.${String(activity.level).padStart(2, '0')}`, textX, 145);
        
        // Skewed Progress Bar
        const barY = 180;
        const barHeight = 30;
        const barWidth = width - textX - 60;
        
        ctx.save();
        // ctx.transform(1, 0, -0.2, 1, 0, 0); // Skew
        
        // Bar BG
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(textX, barY, barWidth, barHeight);
        
        // Bar Fill
        const clampedProgress = Math.max(0, Math.min(1, progress));
        const fillWidth = barWidth * clampedProgress;
        
        if (fillWidth > 0) {
            ctx.fillStyle = config.progressBarColor;
            ctx.shadowColor = config.progressBarColor;
            ctx.shadowBlur = 15;
            ctx.fillRect(textX, barY, fillWidth, barHeight);
        }
        ctx.restore();
        
        // XP Text centered in bar
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        // ctx.fillText(`${Math.floor(activity.xp)} / ${Math.floor(nextLevelXp)}`, textX + barWidth/2, barY + 20);
        ctx.fillText(`${Math.floor(activity.xp)} / ${Math.floor(nextLevelXp)}`, textX + barWidth/2, barY + 22);


    } else if (template === 'glass') {
        // === GLASSMORPHISM TEMPLATE ===
        
        // Background Gradient overlay
        const gradient = ctx.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        // Center Card
        const margin = 40;
        const cardWidth = width - (margin * 2);
        const cardHeight = height - (margin * 2);
        
        ctx.save();
        ctx.fillStyle = `rgba(255, 255, 255, ${config.overlayOpacity * 0.15})`; // Very transparent white
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(margin, margin, cardWidth, cardHeight, 30);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Centered Layout
        const centerX = width / 2;
        const centerY = height / 2;

        // Avatar
        const avatarSize = 120;
        const avatarX = margin + 40;
        const avatarY = (height - avatarSize) / 2;

        ctx.save();
        ctx.beginPath();
        ctx.arc(avatarX + avatarSize/2, avatarY + avatarSize/2, avatarSize/2, 0, Math.PI * 2);
        ctx.clip();
        if (avatar) {
            ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
        } else {
            ctx.fillStyle = config.progressBarColor;
            ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
        }
        ctx.restore();
        
        // Text
        ctx.textAlign = 'left';
        const textX = avatarX + avatarSize + 40;
        
        ctx.fillStyle = config.textColor;
        ctx.font = '300 50px Arial'; // Light font
        ctx.fillText(displayName, textX, 110);
        
        ctx.font = 'bold 24px Arial';
        ctx.fillStyle = `rgba(255, 255, 255, 0.7)`;
        ctx.fillText(`RANK #${rank}   •   LEVEL ${activity.level}`, textX, 150);

        // Thin Progress Line
        const barY = 190;
        const barWidth = width - textX - margin - 40;
        const barHeight = 6;
        
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.roundRect(textX, barY, barWidth, barHeight, 3);
        ctx.fill();
        
        const clampedProgress = Math.max(0, Math.min(1, progress));
        const fillWidth = barWidth * clampedProgress;
        
        if (fillWidth > 0) {
            ctx.fillStyle = config.progressBarColor;
            ctx.beginPath();
            ctx.roundRect(textX, barY, fillWidth, barHeight, 3);
            ctx.fill();
        }


    } else {
        // === CLASSIC TEMPLATE (Default) ===
        
        // Gradient
        const gradient = ctx.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        
        // Overlay
        const margin = 20;
        const overlayWidth = width - (margin * 2);
        const overlayHeight = height - (margin * 2);
        const cornerRadius = 20;

        ctx.save();
        ctx.fillStyle = `rgba(0, 0, 0, ${config.overlayOpacity})`;
        ctx.beginPath();
        ctx.roundRect(margin, margin, overlayWidth, overlayHeight, cornerRadius);
        ctx.fill();
        ctx.restore();

        // Avatar
        const avatarSize = 180;
        const avatarX = 60;
        const avatarY = (height - avatarSize) / 2;
        const avatarRadius = avatarSize / 2;
        const avatarCenterX = avatarX + avatarRadius;
        const avatarCenterY = avatarY + avatarRadius;

        // Avatar Stroke
        ctx.save();
        ctx.beginPath();
        ctx.arc(avatarCenterX, avatarCenterY, avatarRadius + 5, 0, Math.PI * 2, true);
        ctx.lineWidth = 8;
        ctx.strokeStyle = config.progressBarColor;
        ctx.stroke();
        ctx.closePath();

        // Avatar Clip
        ctx.beginPath();
        ctx.arc(avatarCenterX, avatarCenterY, avatarRadius, 0, Math.PI * 2, true);
        ctx.closePath();
        ctx.clip();

        if (avatar) {
            ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
        } else {
            ctx.fillStyle = '#5865F2';
            ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 80px Sans';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(displayName[0].toUpperCase(), avatarCenterX, avatarCenterY);
        }
        ctx.restore();

        // Text
        ctx.fillStyle = config.textColor;
        const textStartX = 280;

        ctx.font = 'bold 42px Arial';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(displayName, textStartX, 110);

        if (userObj.discriminator && userObj.discriminator !== '0') {
            ctx.font = '28px Arial';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            const nameWidth = ctx.measureText(displayName).width;
            ctx.fillText(`#${userObj.discriminator}`, textStartX + nameWidth + 10, 110);
        }

        // Stats
        const rightMargin = width - 60;
        
        ctx.textAlign = 'right';
        ctx.fillStyle = config.progressBarColor;
        ctx.font = 'bold 50px Arial';
        ctx.fillText(`${activity.level}`, rightMargin, 90);
        
        const levelWidth = ctx.measureText(`${activity.level}`).width;
        ctx.fillStyle = config.textColor;
        ctx.font = '24px Arial';
        ctx.fillText('LEVEL', rightMargin - levelWidth - 10, 90);

        const rankX = rightMargin - 180;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 50px Arial';
        ctx.fillText(`#${rank}`, rankX, 90);
        
        const rankWidth = ctx.measureText(`#${rank}`).width;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '24px Arial';
        ctx.fillText('RANK', rankX - rankWidth - 10, 90);

        // Bar
        const barX = textStartX;
        const barY = 160;
        const barWidth = width - textStartX - 60;
        const barHeight = 40;
        const barRadius = 20;

        ctx.textAlign = 'right';
        ctx.font = 'bold 24px Arial';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        const xpText = `${Math.floor(activity.xp).toLocaleString()} / ${Math.floor(nextLevelXp).toLocaleString()} XP`;
        ctx.fillText(xpText, width - 60, barY - 15);

        ctx.beginPath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.roundRect(barX, barY, barWidth, barHeight, barRadius);
        ctx.fill();

        ctx.beginPath();
        ctx.fillStyle = config.progressBarColor;
        ctx.shadowColor = config.progressBarColor;
        ctx.shadowBlur = 15;
        
        const clampedProgress = Math.max(0, Math.min(1, progress));
        const fillWidth = barWidth * clampedProgress;
        
        if (fillWidth > 0) {
            ctx.roundRect(barX, barY, fillWidth, barHeight, barRadius);
            ctx.fill();
        }
        ctx.shadowBlur = 0;
    }

    return await canvas.encode('png');
}

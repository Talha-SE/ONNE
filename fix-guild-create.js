const fs = require('fs');
const file = 'backend/src/bot/events/guildCreate.js';
let c = fs.readFileSync(file, 'utf8');

// Fix corrupted flag emojis
const flags = {
  'en': '\u{1F1FA}\u{1F1F8}',
  'es': '\u{1F1EA}\u{1F1F8}',
  'fr': '\u{1F1EB}\u{1F1F7}',
  'de': '\u{1F1E9}\u{1F1EA}',
  'it': '\u{1F1EE}\u{1F1F9}',
  'pt': '\u{1F1E7}\u{1F1F7}',
  'ru': '\u{1F1F7}\u{1F1FA}',
  'ja': '\u{1F1EF}\u{1F1F5}',
  'ko': '\u{1F1F0}\u{1F1F7}',
  'zh': '\u{1F1E8}\u{1F1F3}',
  'hi': '\u{1F1EE}\u{1F1F3}',
};

// Replace each corrupted flag line
const langs = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ja', 'ko', 'zh', 'hi'];
langs.forEach(lang => {
  const regex = new RegExp("(flag: ')[^']*(')");
  // We need to find the flag line that appears BEFORE the label for each language
  // The pattern is: flag: 'corrupted', label: 'LanguageName'
  const labelMap = {
    en: 'English', es: 'Espa', fr: 'Fran', de: 'Deutsch', it: 'Italiano',
    pt: 'Portugu', ru: '\u0420\u0443\u0441', ja: '\u65E5\u672C', ko: '\uD55C\uAD6D',
    zh: '\u4E2D\u6587', hi: '\u0939\u093F\u0928'
  };
  
  // Find the block for this language and fix its flag
  const labelIdx = c.indexOf("label: '" + labelMap[lang]);
  if (labelIdx === -1) {
    console.log('Could not find label for ' + lang + ' (' + labelMap[lang] + ')');
    return;
  }
  
  // Go backwards from the label to find the flag line
  const beforeLabel = c.substring(0, labelIdx);
  const lastFlagIdx = beforeLabel.lastIndexOf('flag:');
  if (lastFlagIdx === -1) {
    console.log('Could not find flag before ' + lang);
    return;
  }
  
  // Find the end of this flag value
  const flagLineEnd = c.indexOf('\n', lastFlagIdx);
  const flagLine = c.substring(lastFlagIdx, flagLineEnd);
  
  // Replace the corrupted flag value
  const newFlagLine = "    flag: '" + flags[lang] + "'";
  c = c.substring(0, lastFlagIdx) + newFlagLine + c.substring(flagLineEnd);
});

// Fix the console.log with corrupted emoji
c = c.replace(/\u2022 Joined new server:/, '\u2728 Joined new server:');
c = c.replace(/\u26A0\uFE0F Could not find/, '\u26A0\uFE0F Could not find');

// Fix corrupted footer separator
c = c.replace(/Saya \u00E2\u0080\u00A2 /g, 'Saya \u2022 ');
c = c.replace(/Saya \u2022 /g, 'Saya \u2022 ');

// Fix corrupted inline emojis in desc fields
// The desc fields have corrupted sequences like âš™ï¸ instead of ⚙️
const inlineEmojiFixes = [
  ['\u00E2\u009A\u0099\u00EF\u00B8\u008F', '\u2699\uFE0F'],  // ⚙️
  ['\u00F0\u009F\u009B\u00A1\u00EF\u00B8\u008F', '\uD83D\uDEE1\uFE0F'],  // 🛡️
  ['\u00F0\u009F\u0093\u00A1', '\uD83D\uDCCA'],  // 📊
  ['\u00F0\u009F\u008E\u00AE', '\uD83C\uDFAE'],  // 🎮
  ['\u00F0\u009F\u0091\u008B', '\uD83D\uDC4B'],  // 👋
  ['\u00F0\u009F\u0093\u008F', '\uD83D\uDCCF'],  // 📏
  ['\u00F0\u009F\u008C\u008D', '\uD83C\uDF0D'],  // 🌍
  ['\u00E2\u009D\u0093', '\u2753'],  // ❓
];

inlineEmojiFixes.forEach(([bad, good]) => {
  while (c.includes(bad)) {
    c = c.replace(bad, good);
  }
});

fs.writeFileSync(file, c, 'utf8');

// Verify
const verify = fs.readFileSync(file, 'utf8');
const flagCount = langs.filter(l => verify.includes(flags[l])).length;
const hasFFFD = verify.includes('\uFFFD');
console.log('Fixed ' + flagCount + '/' + langs.length + ' flags');
console.log('Has U+FFFD: ' + hasFFFD);
console.log('First flag: ' + verify.slice(verify.indexOf("flag:"), verify.indexOf("flag:") + 30));

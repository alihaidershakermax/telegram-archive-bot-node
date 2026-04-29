require('dotenv').config();

module.exports = {
  BOT_TOKEN: process.env.BOT_TOKEN,
  OWNER_ID: BigInt(process.env.OWNER_ID || '0'),
  ARCHIVE_CHANNEL_ID: BigInt(process.env.ARCHIVE_CHANNEL_ID || '0'),
  BOT_USERNAME: (process.env.BOT_USERNAME || 'arcivealibot').replace('@', ''),
  DEVELOPER: process.env.DEVELOPER || '@dextermorgenk',
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  FIXED_CATEGORY_NAMES: [
    'محاضرات PDF',
    'ملخصات PDF',
    'محاضرات فيديوية',
    'محاضرات مترجمة',
    'اختبارات',
    'جداول',
    'كتب',
    'أخرى'
  ],
  CACHE_TTL_SECONDS: parseInt(process.env.CACHE_TTL_SECONDS || '60', 10)
};

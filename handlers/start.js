const db = require('../database/queries');
const keyboards = require('../keyboards');
const config = require('../config');
const { Markup } = require('telegraf');

module.exports = {
  async start(ctx) {
    const user = ctx.from;
    await db.saveUser(user);
    await db.logActivity(user.id, 'start');

    if (await db.isUserBanned(user.id)) return ctx.reply('⛔ تم حظرك.');

    const args = ctx.message.text.split(' ').slice(1);
    if (args.length > 0) {
      const p = args[0];
      if (p.startsWith('file_')) {
        const fid = parseInt(p.split('_')[1]);
        return await this.showFile(ctx, user, fid);
      }
      if (p.startsWith('share_')) {
        const hash = p.split('_')[1];
        const { row, error } = await db.getSharedFile(hash);
        if (!row) return ctx.reply(error);
        await ctx.replyWithDocument(row.telegram_file_id, {
          caption: `📁 *مشاركة من ${config.BOT_USERNAME}*\n📄 ${row.file_name}\n\n🔗 تم الوصول عبر رابط مشاركة\n\n👨‍💻 ${config.DEVELOPER}`,
          parse_mode: 'Markdown'
        });
        return;
      }
    }

    const welcome = `🎓 **منصة الأرشيف التعليمي الذكي**

مرحباً بك! 👋

💡 **ما نقدمه:**
📂 تنظيم ذكي للملفات
🔍 وصول سريع
⭐ المفضلة`;

    const kb = keyboards.getMainKeyboard(user.id);
    if (process.env.WELCOME_PHOTO) {
      await ctx.replyWithPhoto(process.env.WELCOME_PHOTO, { caption: welcome, parse_mode: 'Markdown', reply_markup: kb });
    } else {
      await ctx.reply(welcome, { parse_mode: 'Markdown', reply_markup: kb });
    }
  },

  async showFile(ctx, user, fileDbId) {
    const row = await db.getFileRow(fileDbId);
    if (!row) return ctx.reply('⚠️ الملف غير موجود.');
    await db.markFileAsViewed(user.id, fileDbId);
    await db.logActivity(user.id, 'download_file', row.name);
    const isFav = await db.isFavorite(user.id, fileDbId);
    const rating = await db.getFileRating(fileDbId);
    const ur = await db.getUserFileRating(user.id, fileDbId);
    await ctx.replyWithDocument(row.file_id, {
      caption: `📁 *${row.subject_name}*\n📄 ${row.name}\n⭐ ${rating.avg.toFixed(1)} من 5 (${rating.count} تقييم)\n\n👨‍💻 ${config.DEVELOPER}`,
      parse_mode: 'Markdown',
      reply_markup: keyboards.buildFileViewKeyboard(fileDbId, isFav, ur)
    });
  }
};

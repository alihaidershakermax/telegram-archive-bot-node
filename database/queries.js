/**
 * Database operations for Telegram Archive Bot (Node.js)
 * Uses Supabase client directly
 */

const { createClient } = require('@supabase/supabase-js');
const config = require('../config');

const supabase = createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);

// ─── Cache ────────────────────────────────────────────────────────────────────
const cache = new Map();
const CACHE_MS = config.CACHE_TTL_SECONDS * 1000;

function getCached(key) {
  const it = cache.get(key);
  if (!it) return null;
  if (Date.now() - it.ts > CACHE_MS) { cache.delete(key); return null; }
  return it.data;
}
function setCache(key, val) { cache.set(key, { data: val, ts: Date.now() }); }
function clearCache(key) { cache.delete(key); }

// ─── Helpers ───────────────────────────────────────────────────────────────────
function firstRow(resp) { return (resp.data && resp.data[0]) || null; }

// ─── Categories ────────────────────────────────────────────────────────────────
async function getCategories() {
  let data = getCached('categories');
  if (data) return data;

  const { data: d } = await supabase.from('categories').select('*').order('order', { ascending: true });
  data = d || [];

  if (data.length === 0) {
    // Auto-create fixed categories
    for (let i = 0; i < config.FIXED_CATEGORY_NAMES.length; i++) {
      await supabase.from('categories').insert({ name: config.FIXED_CATEGORY_NAMES[i], order: i + 1 }).catch(() => {});
    }
    const { data: refreshed } = await supabase.from('categories').select('*').order('order', { ascending: true });
    data = refreshed || [];
  }

  setCache('categories', data);
  return data;
}

function getCategoryById(id) {
  return getCategories().then(c => c.find(x => x.id === id));
}

// ─── Subjects ──────────────────────────────────────────────────────────────────
const subjectsCache = new Map();
async function getSubjects(catId) {
  if (subjectsCache.has(catId)) return subjectsCache.get(catId);
  const { data } = await supabase.from('subjects').select('*').eq('category_id', catId).order('name');
  subjectsCache.set(catId, data || []);
  return data || [];
}
function clearSubjectsCache(catId) { subjectsCache.delete(catId); }

// ─── Files ─────────────────────────────────────────────────────────────────────
async function getFileRow(id) {
  const { data } = await supabase
    .from('files')
    .select(`
      id, name, file_id, file_type, subject_id, message_id,
      subjects(name)
    `)
    .eq('id', id)
    .limit(1);
  const row = firstRow({ data });
  if (!row) return null;
  row.subject_name = row.subjects?.name || '';
  delete row.subjects;
  return row;
}

async function getFileRowByTelegramId(tgId) {
  const { data } = await supabase.from('files').select('id, subject_id').eq('file_id', tgId).limit(1);
  return firstRow({ data });
}

async function saveFile({ name, fileId, fileType, subjectId, messageId, fileSize }) {
  const { data, error } = await supabase.from('files').insert({
    name,
    file_id: fileId,
    file_type: fileType,
    subject_id: subjectId,
    message_id: messageId,
    file_size: fileSize || null
  }).select();
  if (error) throw error;
  // invalidate caches
  clearSubjectsCache(subjectId);
  clearCache('subjects_with_counts');
  return data[0];
}

async function getFilesForSubject(sid) {
  const { data } = await supabase
    .from('files')
    .select('id, name, file_id, file_type, created_at')
    .eq('subject_id', sid)
    .order('created_at', { ascending: false });
  return data || [];
}

async function deleteFile(id) {
  const row = await getFileRow(id);
  if (!row) throw new Error('File not found');
  await supabase.from('files').delete().eq('id', id);
  clearSubjectsCache(row.subject_id);
  clearCache('subjects_with_counts');
}

// ─── Shared Files (File Sharing) ──────────────────────────────────────────────
async function createShareLink(fileDbId, userId, expiresDays = 30) {
  const row = await getFileRow(fileDbId);
  if (!row) throw new Error('File not found');
  const crypto = require('crypto');
  const hash = crypto.randomBytes(4).toString('hex'); // 8 chars
  const expires = expiresDays ? new Date(Date.now() + expiresDays * 864e5).toISOString() : null;
  const { error } = await supabase.from('shared_files').insert({
    share_hash: hash,
    telegram_file_id: row.file_id,
    chat_id: config.ARCHIVE_CHANNEL_ID,
    message_id: row.message_id || null,
    file_name: row.name,
    file_type: row.file_type,
    created_by: userId,
    expires_at: expires
  });
  if (error) throw error;
  return `https://t.me/${config.BOT_USERNAME}?start=share_${hash}`;
}

async function getSharedFile(hash) {
  try {
    const { data } = await supabase.from('shared_files').select('*').eq('share_hash', hash).limit(1);
    if (!data || data.length === 0) return { row: null, error: '❌ الرابط غير صالح أو منتهي.' };
    const row = data[0];
    if (row.expires_at && new Date(row.expires_at) < new Date()) {
      return { row: null, error: '❌ انتهت الصلاحية.' };
    }
    return { row, error: null };
  } catch (e) {
    return { row: null, error: '❌ خطأ في الرابط.' };
  }
}

// ─── Users ─────────────────────────────────────────────────────────────────────
async function saveUser(user) {
  const payload = {
    id: user.id,
    username: user.username || null,
    first_name: user.first_name || '',
    last_seen_at: new Date().toISOString()
  };
  try {
    await supabase.from('users').upsert(payload);
  } catch (e) {
    if (e.message.includes('last_seen_at')) {
      delete payload.last_seen_at;
      await supabase.from('users').upsert(payload);
    } else throw e;
  }
}

async function isUserBanned(uid) {
  const { data } = await supabase.from('users').select('is_banned').eq('id', uid).limit(1);
  return data?.[0]?.is_banned || false;
}

async function getAllUsers() {
  const { data } = await supabase.from('users').select('id, username, first_name, is_banned');
  return data || [];
}

async function getGlobalStats() {
  const [u, s, f] = await Promise.all([
    supabase.from('users').select('*', { count: 'exact', head: true }),
    supabase.from('subjects').select('*', { count: 'exact', head: true }),
    supabase.from('files').select('*', { count: 'exact', head: true })
  ]);
  return { users: u.count || 0, subjects: s.count || 0, files: f.count || 0 };
}

async function markFileAsViewed(uid, fid) {
  await supabase.from('user_activity').insert({
    user_id: uid,
    action: 'view_file',
    details: JSON.stringify({ file_id: fid }),
    created_at: new Date().toISOString()
  }).catch(() => {});
}

async function logActivity(uid, action, details) {
  const ignored = ['view_archive','view_subject','view_file','back_main','about','start','commands','panel'];
  if (ignored.includes(action)) return;
  await supabase.from('user_activity').insert({
    user_id: uid,
    action,
    details: details ? JSON.stringify(details) : null,
    created_at: new Date().toISOString()
  }).catch(() => {});
}

// ─── Favorites & Ratings ───────────────────────────────────────────────────────
async function isFavorite(uid, fid) {
  const { data } = await supabase.from('favorites').select('*').eq('user_id', uid).eq('file_id', fid).limit(1);
  return data && data.length > 0;
}

async function toggleFavorite(uid, fid) {
  const exists = await isFavorite(uid, fid);
  if (exists) await supabase.from('favorites').delete().eq('user_id', uid).eq('file_id', fid);
  else await supabase.from('favorites').insert({ user_id: uid, file_id: fid, created_at: new Date().toISOString() });
  return !exists;
}

async function rateFile(uid, fid, stars) {
  const { data } = await supabase.from('file_ratings').select('id').eq('user_id', uid).eq('file_id', fid).limit(1);
  if (data?.length) {
    await supabase.from('file_ratings').update({ stars, updated_at: new Date().toISOString() }).eq('id', data[0].id);
  } else {
    await supabase.from('file_ratings').insert({ user_id: uid, file_id: fid, stars, created_at: new Date().toISOString() });
  }
}

async function getFileRating(fid) {
  const { data } = await supabase.from('file_ratings').select('stars').eq('file_id', fid);
  if (!data || data.length === 0) return { avg: 0, count: 0 };
  const sum = data.reduce((a, r) => a + r.stars, 0);
  return { avg: sum / data.length, count: data.length };
}

async function getUserFileRating(uid, fid) {
  const { data } = await supabase.from('file_ratings').select('stars').eq('user_id', uid).eq('file_id', fid).limit(1);
  return data?.[0]?.stars || null;
}

// ─── Subscriptions ─────────────────────────────────────────────────────────────
async function subscribeUser(sid, uid) {
  await supabase.from('subject_subscriptions').insert({
    subject_id: sid,
    user_id: uid,
    created_at: new Date().toISOString()
  }).catch(() => {});
}

async function unsubscribeUser(sid, uid) {
  await supabase.from('subject_subscriptions').delete().eq('subject_id', sid).eq('user_id', uid);
}

async function isSubscribed(uid, sid) {
  const { data } = await supabase.from('subject_subscriptions').select('*').eq('subject_id', sid).eq('user_id', uid).limit(1);
  return data && data.length > 0;
}

async function getSubscribersCount(sid) {
  const { count } = await supabase.from('subject_subscriptions').select('*', { count: 'exact', head: true }).eq('subject_id', sid);
  return count || 0;
}

// ─── Admin helpers ─────────────────────────────────────────────────────────────
async function isAdmin(uid) { return uid === config.OWNER_ID; }  // Simplify
async function banUser(uid, banned = true) {
  await supabase.from('users').update({ is_banned: banned }).eq('id', uid);
}

async function getFileRatingForSubject(sid) {
  // Compute average rating across all files in subject
  const { data } = await supabase.rpc('get_subject_avg_rating', { subject_id: sid }).catch(() => ({ data: null }));
  if (data?.[0]) return { avg: data[0].avg, count: data[0].cnt };
  return { avg: 0, count: 0 };
}

module.exports = {
  // Cache
  getCached, setCache, clearCache, clearSubjectsCache,
  // Categories
  getCategories, getCategoryById,
  // Subjects
  getSubjects, getSubjectById: async (id) => (await getSubjects(null)).find(s => s.id === id),
  // Files
  getFileRow, getFileRowByTelegramId, saveFile, getFilesForSubject, deleteFile, markFileAsViewed,
  // Shared
  createShareLink, getSharedFile,
  // Users
  saveUser, isUserBanned, getAllUsers, getGlobalStats,
  // Activity
  logActivity,
  // Favorites & Ratings
  isFavorite, toggleFavorite, rateFile, getFileRating, getUserFileRating,
  // Subscriptions
  subscribeUser, unsubscribeUser, isSubscribed, getSubscribersCount,
  // Admin
  isAdmin, banUser, getFileRatingForSubject
};

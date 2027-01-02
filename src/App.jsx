import React, { useEffect, useMemo, useState } from 'react'
import './App.css'
import { snap as snapToRoad, pathfind, initGraph } from './fetch.js'

initGraph().catch(() => {})

const STORAGE_KEY = 'usaltfarm-state-v2'
const BACKEND_URL = 'https://script.google.com/macros/s/AKfycbwmBrOQkMPcle4EWC-2btlu3HXtLblAZ5094hS-ciJ9xyJfz06EVTTSMu1cLPTsOMo4/exec'

const ABILITIES = [
  { key: 'STR', label: '力量 STR' },
  { key: 'DEX', label: '敏捷 DEX' },
  { key: 'CON', label: '體質 CON' },
  { key: 'INT', label: '智力 INT' },
  { key: 'WIS', label: '感知 WIS' },
  { key: 'CHA', label: '魅力 CHA' },
]
const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8]
const SKILLS = [
  ['運動 Athletics', 'STR'], ['雜技 Acrobatics', 'DEX'], ['巧手 Sleight of Hand', 'DEX'],
  ['隱匿 Stealth', 'DEX'], ['奧秘 Arcana', 'INT'], ['歷史 History', 'INT'],
  ['調查 Investigation', 'INT'], ['自然 Nature', 'INT'], ['宗教 Religion', 'INT'],
  ['馴獸 Animal Handling', 'WIS'], ['洞悉 Insight', 'WIS'], ['醫藥 Medicine', 'WIS'],
  ['察覺 Perception', 'WIS'], ['求生 Survival', 'WIS'], ['欺瞞 Deception', 'CHA'],
  ['威嚇 Intimidation', 'CHA'], ['表演 Performance', 'CHA'], ['遊說 Persuasion', 'CHA'],
]
const JOBS = [
  { id: 'saltfarm', label: '官堂鹽地', desc: '曬鹽、稱鹽、記帳。安全，但人工低。' },
  { id: 'shiu', label: '邵氏堂（港島）', desc: '邵家嘅堂口，管香港大學同中環。' },
  { id: 'lau', label: '劉氏堂（將軍澳／西貢）', desc: '劉家主家，阿烈話事。船同出路喺佢哋手。' },
  { id: 'wut', label: '胡氏堂（黃大仙／官堂）', desc: '空手道宗師創立，紀律嚴明。鹽地喺佢哋地頭。' },
  { id: 'cheung', label: '張氏堂（深水埗／油尖旺）', desc: 'Nigel 啱啱上位，藥同錢都喺嗰邊。' },
  { id: 'melexia', label: 'Melexia Stanley（尖沙咀）', desc: '政府嘅科技同財務支援。' },
  { id: 'other', label: '其他／自己做', desc: '散工、走私、教書、乜都得，自己寫。' },
]
const CORE_CONTACTS = [
  { name: '阿衛', role: '鹽地總管', job: 'saltfarm', main: true, lastSeen: '鹽地' },
  { name: '塔米', role: '接待 / 外聯', job: 'saltfarm', main: true, lastSeen: '鹽地門口' },
  { name: '樂斯', role: '帳房', job: 'saltfarm', main: true, lastSeen: '鹽倉（駱駝漆大廈二期）' },
  { name: '阿高', role: '稱鹽員 / 記錄員', job: 'saltfarm', main: true, lastSeen: '大秤旁邊' },
]
const PLACES = [
  { name: '官堂鹽地', x: 72, y: 52, lat: 22.312, lng: 114.226 }, { name: '官堂', x: 70, y: 48, lat: 22.313, lng: 114.226 },
  { name: '九龍城', x: 58, y: 50, lat: 22.328, lng: 114.191 }, { name: '旺角', x: 52, y: 52, lat: 22.319, lng: 114.169 },
  { name: '尖沙咀', x: 52, y: 60, lat: 22.298, lng: 114.172 }, { name: '深水埗', x: 48, y: 48, lat: 22.331, lng: 114.162 },
  { name: '黃大仙', x: 62, y: 44, lat: 22.342, lng: 114.193 }, { name: '將軍澳', x: 80, y: 58, lat: 22.308, lng: 114.26 },
  { name: '西貢', x: 84, y: 42, lat: 22.381, lng: 114.274 }, { name: '沙田', x: 62, y: 34, lat: 22.381, lng: 114.187 },
  { name: '大埔', x: 64, y: 24, lat: 22.451, lng: 114.164 }, { name: '荃灣', x: 38, y: 42, lat: 22.371, lng: 114.113 },
  { name: '葵青', x: 40, y: 50, lat: 22.357, lng: 114.128 }, { name: '屯門', x: 18, y: 34, lat: 22.391, lng: 113.977 },
  { name: '元朗', x: 26, y: 22, lat: 22.445, lng: 114.034 }, { name: '中環', x: 52, y: 68, lat: 22.282, lng: 114.158 },
  { name: '薄扶林（香港大學）', x: 44, y: 72, lat: 22.284, lng: 114.137 }, { name: '大嶼山', x: 20, y: 64, lat: 22.262, lng: 113.942 },
  { name: '寶琳', x: 78, y: 54, lat: 22.322, lng: 114.255 }, { name: '長洲', x: 30, y: 78, lat: 22.208, lng: 114.028 },
]
const REMOVED_SEED_TEXTS = [
  '2021年12月22日，官堂鹽地正式開工。寒港嘅冬天好凍，鹽係錢，鹽係命。嚟到嘅人，先食一碗熱粥，然後開工。',
  '「新嚟嘅，記住三件事：鹽唔好濕水，夜晚唔好一個人出官堂，有人問你鹽地嘅事，唔好亂答。」',
]
function isRemovedSeed(f) {
  return f && (f.id === 'seed-1' || f.id === 'seed-2' || REMOVED_SEED_TEXTS.includes(f.text))
}
function feedDateLabel(at) {
  if (!at) return '日期不詳'
  const cn = String(at).match(/^(\d{4}年\d{1,2}月\d{1,2}日)/)
  if (cn) return cn[1]
  const iso = String(at).match(/^\d{4}-\d{2}-\d{2}/)
  if (iso) return displayTime(at).split(' ')[0]
  return String(at).split(' ')[0]
}
function displayTime(at) {
  if (!at) return ''
  const str = String(at)
  if (/^\d{4}年\d{1,2}月\d{1,2}日/.test(str)) return str
  const t = new Date(str.replace(' ', 'T'))
  if (Number.isNaN(t.getTime())) return str
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Hong_Kong', year: 'numeric', month: 'numeric',
    day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(t)
  const get = (type) => parts.find((x) => x.type === type)?.value || ''
  return `${get('year')}年${Number(get('month'))}月${Number(get('day'))}日 ${get('hour')}:${get('minute')}`
}
function feedTimeValue(at) {
  if (!at) return 0
  const cn = String(at).match(/(\d{4})年(\d{1,2})月(\d{1,2})日\s*(\d{1,2}):(\d{2})/)
  if (cn) return new Date(+cn[1], +cn[2] - 1, +cn[3], +cn[4], +cn[5]).getTime()
  const cnDate = String(at).match(/(\d{4})年(\d{1,2})月(\d{1,2})日/)
  if (cnDate) return new Date(+cnDate[1], +cnDate[2] - 1, +cnDate[3]).getTime()
  const t = new Date(String(at).replace(' ', 'T')).getTime()
  return Number.isNaN(t) ? 0 : t
}

const FEED_CATEGORIES = [
  { key: 'red', label: 'DM 提示 / 遊戲更新', color: '#e5484d' },
  { key: 'orange', label: '#819 現實新聞', color: '#f76b15' },
  { key: 'blue', label: '#817 寒港新聞', color: '#3e63dd' },
  { key: 'green', label: '個人行動', color: '#30a46c' },
]
const GREEN_SUBS = ['搵工', '工作', '社交', '探索', '搬屋', '交易', '對話', '事件']
function feedCategory(f) {
  if (f.category) return f.category
  if (f.type === '對話' || f.type === '交易') return 'green'
  if (f.needsReply || f.jobOffer || f.type === '工作邀請') return 'red'
  if (f.type === '公告' || String(f.author || '').startsWith('DM')) return 'red'
  if (f.type === '#819') return 'orange'
  if (f.type === '#817' || f.type === '新聞') return 'blue'
  return 'green'
}
function feedSub(f) {
  if (f.sub) return f.sub
  if (GREEN_SUBS.includes(f.type)) return f.type
  if (f.type === '交通') return '工作'
  return null
}
function isConfirmable(f) {
  return typeof f.text === 'string' && f.text.includes('\n----\n')
}
function isPendingReply(f, playerName, confirmedIds) {
  if (['對話', '交易'].includes(f.type)) return false
  if (isConfirmable(f)) return !(confirmedIds || []).includes(f.id)
  if (f.replied) return false
  return !!(f.needsReply || f.jobOffer || f.type === '工作邀請')
}
function awaitingReplyFrom(chats, feed, playerName, contactName) {
  if (!contactName) return false
  if (chats && chats.length) {
    const msgs = chats.filter((c) => !c.groupName
      && ((c.allMembers || []).includes(contactName) || c.speaker === contactName))
    if (!msgs.length) return false
    const sorted = [...msgs].sort((a, b) => feedTimeValue(a.time) - feedTimeValue(b.time)
      || String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
    return sorted[sorted.length - 1].speaker === playerName
  }
  const msgs = (feed || []).filter((f) => ['對話', '交易'].includes(f.type)
    && (f.contact === contactName || f.author === contactName))
  if (!msgs.length) return false
  return msgs[0].author === playerName
}
function hasPendingCounter(player, contact) {
  return (player?.pendingCounters || []).some((c) => c && c.contact === contact
    && Number(c.expiresAt) > Date.now())
}
function tradeLockedMoney(player, chats, feed) {
  return (player?.tradeLockedMoney || [])
    .filter((t) => t && t.amount > 0 && t.contact
      && (awaitingReplyFrom(chats, feed, player.name, t.contact)
        || hasPendingCounter(player, t.contact)))
    .reduce((sum, t) => sum + t.amount, 0)
}
function freeMoney(player, chats, feed) {
  return Math.max(0, (player?.money || 0) - tradeLockedMoney(player, chats, feed))
}
function budgetCap(player, chats, feed) {
  const all = freeMoney(player, chats, feed)
  return Math.max(0, Math.min(Math.floor(all * 0.9), all - 20))
}
function tradeLockedIds(player, chats, feed) {
  return (player?.tradeLockedItems || [])
    .filter((t) => t && t.id && t.contact
      && (awaitingReplyFrom(chats, feed, player.name, t.contact)
        || hasPendingCounter(player, t.contact)))
    .map((t) => t.id)
}
const HK_BOUNDS = [[22.13, 113.82], [22.58, 114.46]]
const SEED_GAME_NOTES = [
  { id: 'dm-world-intro', from: 'DM', title: '寒港',
    body: '寒港係 #817 嘅香港：科技落後，好多人捱餓，黑幫、打劫、販毒、詐騙周圍都係。官堂鹽地喺官堂灣，2021年12月22日開工，好似五十年代嘅鹽地咁。你唔一定要加入鹽地——佢係一個安全嘅中心，提供工作機會。加入，你會識到五位核心成員；唔加入，你可以喺寒港四圍行，可能會撞到其他玩家。而官堂出面好危險。',
    date: '2021年12月22日' },
]
const ITEM_PLACES = { self: '身上', home: '屋企' }
function normalizeItem(item, i) {
  if (typeof item === 'string') {
    return { id: `item-${i}-${item}`, name: item, weight: 1, place: 'self' }
  }
  return {
    id: item.id || `item-${i}-${item.name || ''}`,
    name: item.name || '物品',
    weight: Number(item.weight) || 0,
    place: item.place === 'home' || item.place === 'office' ? 'home' : 'self',
  }
}
const STARTER_INVENTORY = [
  { id: 'starter-coat', name: '舊棉襖', weight: 1.5, place: 'self' },
  { id: 'starter-shovel', name: '鐵鏟', weight: 2, place: 'self' },
  { id: 'starter-bun', name: '半個饅頭', weight: 0.2, place: 'self' },
]
function carryLimit(player) {
  const str = player?.stats?.STR ?? 10
  return Math.max(5, 10 + (str - 10))
}
function selfWeight(player) {
  return (player?.inventory || []).filter((i) => i.place === 'self')
    .reduce((sum, i) => sum + (Number(i.weight) || 0), 0)
}
function fmtKg(n) { return `${Math.round(n * 10) / 10}kg` }
function migratePlayer(player, oldNotes) {
  if (!player) return player
  const mappedOld = (Array.isArray(oldNotes) ? oldNotes : []).map((n, i) => ({
    id: n.id || `old-note-${i}`, title: n.title || '', body: n.body || '',
    date: n.date || n.at || '',
  }))
  return {
    ...player,
    myNotes: Array.isArray(player.myNotes) ? player.myNotes : mappedOld,
    gameNotes: Array.isArray(player.gameNotes) ? player.gameNotes : SEED_GAME_NOTES,
    mapPins: Array.isArray(player.mapPins) ? player.mapPins : [],
    nameLog: Array.isArray(player.nameLog) ? player.nameLog : [],
    inventory: (Array.isArray(player.inventory) ? player.inventory : [])
      .map((item, i) => normalizeItem(item, i)),
    tradeLockedItems: Array.isArray(player.tradeLockedItems)
      ? player.tradeLockedItems : [],
    tradeLockedMoney: Array.isArray(player.tradeLockedMoney)
      ? player.tradeLockedMoney : [],
    pendingCounters: Array.isArray(player.pendingCounters)
      ? player.pendingCounters : [],
  }
}
function inGameDate(now = new Date()) {
  const d = new Date(now)
  d.setFullYear(d.getFullYear() - 5)
  return d
}
function ageOn(birthdate, on) {
  if (!birthdate) return null
  const b = new Date(`${birthdate}T00:00:00`)
  if (Number.isNaN(b.getTime())) return null
  let age = on.getFullYear() - b.getFullYear()
  if (on.getMonth() < b.getMonth()
    || (on.getMonth() === b.getMonth() && on.getDate() < b.getDate())) age -= 1
  return age
}
function randomBirthdate() {
  const year = 1996 + Math.floor(Math.random() * 7)
  const start = new Date(year, 0, 1).getTime()
  const end = new Date(year, 11, 31).getTime()
  const d = new Date(start + Math.random() * (end - start))
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}
function formatDate(d) {
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}
function modifier(score) { return Math.floor((score - 10) / 2) }
function spiritMax(player) { return 100 + modifier(player?.stats?.CON ?? 10) * 10 }
function spiritOf(player) {
  if (!player) return 0
  if (player.stamina != null) return player.stamina
  return player.spirit == null ? spiritMax(player) : player.spirit
}
const ACTION_COSTS = {
  '搵工': [25, 'INT'], '工作': [25, 'STR'], '社交': [25, 'CHA'],
  '探索': [25, 'WIS'], '對話': [5, 'CHA'],
}
function actionCost(player, type) {
  const [base, ability] = ACTION_COSTS[type]
  return Math.max(1, base - Math.max(0, modifier(player?.stats?.[ability] ?? 10)))
}
function timeToMinutes(t) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
function sleepMinutes(start, end) {
  const a = timeToMinutes(start); const b = timeToMinutes(end)
  if (a == null || b == null) return null
  return (b - a + 1440) % 1440
}
function sleepRecovery(start, end) {
  const mins = sleepMinutes(start, end)
  return mins == null ? 75 : Math.min(75, Math.floor(mins / 6))
}
function sleepTimeError(start, end) {
  const a = timeToMinutes(start); const b = timeToMinutes(end)
  if (a == null || b == null) return '請填瞓覺時間同起身時間。'
  if (!(a < 150 || a >= 1200)) return '瞓覺時間要喺晚上 8:00 至凌晨 2:30 之間。'
  if (!(b > 330 && b <= 720)) return '起身時間要喺朝早 5:30 之後。'
  return ''
}
function nextSleepStart(player, now = new Date()) {
  const mins = timeToMinutes(player?.sleepStart || '23:30')
  const d = new Date(now)
  d.setHours(Math.floor(mins / 60), mins % 60, 0, 0)
  if (d <= now) d.setDate(d.getDate() + 1)
  return d
}
function napDeadline(player, now = new Date()) {
  return new Date(nextSleepStart(player, now).getTime() - 2 * 3600 * 1000)
}
function transportCost(player, totalDist) {
  const base = Math.min(10, Math.ceil(Math.sqrt(totalDist / 1000)))
  return Math.max(1, base - Math.max(0, modifier(player?.stats?.DEX ?? 10)))
}
function nearestPlaceName(pos) {
  if (!pos) return ''
  let best = null
  PLACES.forEach((pl) => {
    const d = (pl.lat - pos.lat) ** 2 + (pl.lng - pos.lng) ** 2
    if (!best || d < best.d) best = { name: pl.name, d }
  })
  return best ? best.name : ''
}
function JobLine({ job, player, routeBetween }) {
  const [commute, setCommute] = useState(null)
  const workPos = job.jobOffer.workPos
  useEffect(() => {
    let cancelled = false
    if (!workPos || !player?.homePos) { setCommute(null); return }
    routeBetween(player.homePos, workPos)
      .then((res) => { if (!cancelled) setCommute(res ? transportCost(player, res.totalDist) : null) })
      .catch(() => { if (!cancelled) setCommute(null) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workPos?.lat, workPos?.lng, player?.homePos?.lat, player?.homePos?.lng])
  const placeName = workPos ? nearestPlaceName(workPos) : job.jobOffer.place
  return (
    <p>📍 {job.jobOffer.job || job.jobOffer.place} · 地點：{placeName}
      {' '}· 屋企去公司交通精力 {commute == null ? '…' : commute}
      {' '}· 經理：{job.jobOffer.manager}</p>
  )
}
function routeKm(totalDist) {
  return `<${Math.max(1, Math.ceil(totalDist / 1000))} 公里`
}
function fmtMod(m) { return m >= 0 ? `+${m}` : `${m}` }
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return { ...parsed, feed: (Array.isArray(parsed.feed) ? parsed.feed : []).filter((f) => !isRemovedSeed(f)), player: migratePlayer(parsed.player, parsed.notes) }
    }
  } catch { /* fresh */ }
  return { player: null, loggedIn: false, feed: [], notes: [] }
}

const SECRET_FIELDS = ['realName', 'gender', 'referredBy', 'whyJoined', 'joinedWhen',
  'birthdate', 'skills', 'goal', 'lifeEvents', 'offLimits',
  'goalLog', 'lifeEventsLog', 'nameLog', 'skillsLog']
async function api(body) {
  const res = await fetch(BACKEND_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  })
  return res.json()
}
function splitPlayer(player) {
  const p = player || {}
  const secret = {}
  SECRET_FIELDS.forEach((k) => { if (p[k] !== undefined) secret[k] = p[k] })
  const state = {
    positions: {
      home: p.home, homePos: p.homePos, currentPos: p.currentPos,
      workPos: p.workPos, job: p.job, jobLabel: p.jobLabel,
    },
    stats: {
      abilities: p.stats, hp: p.hp, hpMax: p.hpMax, money: p.money,
      lastSleepDate: p.lastSleepDate, spirit: p.spirit, spiritMax: p.spiritMax,
    },
    inventory: p.inventory || [],
    extra: {
      contacts: p.contacts || [], registeredAt: p.registeredAt,
      talkTradeDate: p.talkTradeDate, talkTradeCount: p.talkTradeCount,
      tradeLockedItems: p.tradeLockedItems || [],
      tradeLockedMoney: p.tradeLockedMoney || [],
      pendingCounters: p.pendingCounters || [],
      lastWorkDate: p.lastWorkDate, quitCooldownUntil: p.quitCooldownUntil,
      goalUpdatedAt: p.goalUpdatedAt, lifeEventsUpdatedAt: p.lifeEventsUpdatedAt,
      offLimitsUpdatedAt: p.offLimitsUpdatedAt, nameUpdatedAt: p.nameUpdatedAt,
      sleepStart: p.sleepStart, sleepEnd: p.sleepEnd,
      jobLog: p.jobLog, homeLog: p.homeLog,
      lastNapDate: p.lastNapDate, napUntil: p.napUntil, napHeal: p.napHeal,
      confirmedEntryIds: p.confirmedEntryIds, readChatIds: p.readChatIds || [],
      dmChoices: p.dmChoices || {},
      rejectedEntryIds: p.rejectedEntryIds,
      everSaltfarm: p.everSaltfarm,
      befriendedContacts: p.befriendedContacts,
      saltfarmCooldownUntil: p.saltfarmCooldownUntil,
      skillsUpdatedAt: p.skillsUpdatedAt, skillsUpdatedTs: p.skillsUpdatedTs,
      goalUpdatedTs: p.goalUpdatedTs, lifeEventsUpdatedTs: p.lifeEventsUpdatedTs,
      offLimitsUpdatedTs: p.offLimitsUpdatedTs, nameUpdatedTs: p.nameUpdatedTs,
    },
  }
  return { secret, state }
}
function extractNotes(player) {
  const mine = (player?.myNotes || []).map((n) => ({
    id: n.id, title: n.title, noteType: 'mine', body: n.body, date: n.date,
  }))
  const pins = (player?.mapPins || []).map((n) => ({
    id: n.id, title: n.title, noteType: 'pin', body: n.body, date: n.date,
    lat: n.pos?.lat, lng: n.pos?.lng,
  }))
  return [...mine, ...pins]
}
function applyNotes(player, notes) {
  if (!Array.isArray(notes)) return player
  const mine = notes.filter((n) => n.noteType === 'mine')
    .map((n) => ({ id: n.id, title: n.title, body: n.body, date: n.date }))
  const game = notes.filter((n) => n.noteType === 'game')
    .map((n) => ({ id: n.id, from: 'DM', title: n.title, body: n.body, date: n.date }))
  const pins = notes.filter((n) => n.noteType === 'pin')
    .map((n) => ({ id: n.id, title: n.title, body: n.body, date: n.date,
      pos: { lat: n.lat, lng: n.lng } }))
  return { ...player, myNotes: mine,
    gameNotes: game.length ? game : SEED_GAME_NOTES, mapPins: pins }
}
function playerFromServer(state, secret, name, notes) {
  const stats = state?.stats || {}
  const player = {
    ...(state?.positions || {}), ...(state?.extra || {}),
    name, stats: stats.abilities || {}, hp: stats.hp, hpMax: stats.hpMax,
    money: stats.money, lastSleepDate: stats.lastSleepDate,
    spirit: stats.spirit, spiritMax: stats.spiritMax,
    inventory: state?.inventory || [], ...secret,
  }
  return applyNotes(migratePlayer(player), notes)
}
function mergeFeed(local, server) {
  const byId = new Map()
  ;(server || []).forEach((f) => byId.set(f.id, f))
  const merged = [...byId.values()]
  ;(local || []).forEach((f) => { if (!byId.has(f.id)) merged.push(f) })
  return merged
}
function mergeChats(local, server) {
  const byId = new Map()
  ;(server || []).forEach((c) => byId.set(c.messageId, c))
  const merged = [...byId.values()]
  ;(local || []).forEach((c) => { if (!byId.has(c.messageId)) merged.push(c) })
  return merged
}
function snapshotOf(player, feed, chats) {
  return JSON.stringify({
    player,
    feed: (feed || []).map(({ seq, createdAt, dice, ...rest }) => rest),
    chats: (chats || []).map(({ createdAt, ...rest }) => rest),
  })
}
function Radar({ stats }) {
  const cx = 110, cy = 105, R = 78
  const pt = (i, v) => {
    const a = (Math.PI * 2 * i) / 6 - Math.PI / 2
    const r = (R * v) / 20
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  }
  const ring = (v) => ABILITIES.map((_, i) => pt(i, v).join(',')).join(' ')
  return (
    <svg viewBox="0 0 220 215" className="radar" role="img" aria-label="六圍能力圖">
      {[5, 10, 15, 20].map((v) => (
        <polygon key={v} points={ring(v)} fill="none" stroke="var(--border)" strokeWidth="1" />
      ))}
      {ABILITIES.map((a, i) => {
        const [x, y] = pt(i, 20)
        const [lx, ly] = pt(i, 24.5)
        return (
          <g key={a.key}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="var(--border)" />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
              fill="var(--text)" fontSize="11">
              {a.key} {stats[a.key]}
            </text>
          </g>
        )
      })}
      <polygon points={ABILITIES.map((a, i) => pt(i, stats[a.key]).join(',')).join(' ')}
        fill="rgba(143,216,200,0.35)" stroke="var(--accent)" strokeWidth="2" />
    </svg>
  )
}
function WeatherVisual({ weather, density, tested, showEgg }) {
  const sky = weather.includes('雨') ? '#2e4a52' : weather === '陰天' ? '#5b7d7a' : '#8fd0c2'
  const sun = weather === '晴天' || weather === '大風'
  const rain = weather.includes('雨')
  const eggY = tested ? 122 - Math.max(0, Math.min(34, (density - 16) * 1.8)) : 108
  return (
    <svg viewBox="0 0 320 170" className="weather-visual" role="img" aria-label="今日天氣">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky} />
          <stop offset="100%" stopColor="#cfe8df" />
        </linearGradient>
        <linearGradient id="brine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a8d8cc" />
          <stop offset="100%" stopColor="#5ea894" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="320" height="108" fill="url(#sky)" />
      {sun && (
        <g>
          <circle cx="272" cy="34" r="26" fill="#f4d35e" opacity="0.35" />
          <circle cx="272" cy="34" r="17" fill="#f4d35e" />
        </g>
      )}
      {weather === '大風' && [0, 1, 2].map((i) => (
        <path key={i} d={`M14 ${28 + i * 20} q70 -14 140 0 t140 0`} fill="none"
          stroke="#eefaf5" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
      ))}
      {(weather === '陰天' || rain) && [58, 150, 242].map((x) => (
        <g key={x} fill="#68888a">
          <ellipse cx={x} cy="40" rx="44" ry="17" />
          <ellipse cx={x + 30} cy="30" rx="32" ry="15" />
          <ellipse cx={x - 30} cy="32" rx="28" ry="13" />
        </g>
      ))}
      {rain && Array.from({ length: 30 }).map((_, i) => (
        <line key={i} x1={10 + i * 11} y1={62 + (i % 3) * 9}
          x2={6 + i * 11} y2={82 + (i % 3) * 9}
          stroke="#cfeaf2" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
      ))}
      <path d="M0 108 L320 108 L320 170 L0 170 Z" fill="#eef6f1" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <polygon points={`${6 + i * 79},116 ${76 + i * 79},116 ${84 + i * 79},162 ${-2 + i * 79},162`}
            fill="url(#brine)" stroke="#7fae9f" strokeWidth="1.5" />
          <polygon points={`${14 + i * 79},122 ${68 + i * 79},122 ${73 + i * 79},156 ${9 + i * 79},156`}
            fill="#ffffff" opacity="0.22" />
        </g>
      ))}
      {showEgg && (
        <g>
          <ellipse cx="122" cy={eggY + 20} rx="20" ry="5.5" fill="rgba(23,59,56,0.35)" />
          <ellipse cx="122" cy={eggY} rx="13" ry="17.5" fill="#f7ead2"
            stroke="#c9a86a" strokeWidth="2" />
          <ellipse cx="117" cy={eggY - 6} rx="4" ry="7" fill="#fffaf0" opacity="0.8" />
        </g>
      )}
    </svg>
  )
}
function emojiMarker(map, pos, emoji, label) {
  if (!pos) return null
  return window.L.marker([pos.lat, pos.lng], {
    icon: window.L.divIcon({ className: 'home-marker', html: emoji, iconSize: [24, 24], iconAnchor: [12, 12] }),
  }).addTo(map).bindTooltip(label)
}
function PinMap({ value, onChange, homePos, workPos, currentPos, selectedPos, markerEmoji, readOnly, labelOnTop, route, routeColor, dashedRoute, hideLabel, animate, onAnimationDone, extraPins }) {
  const ref = React.useRef(null)
  const mapRef = React.useRef(null)
  const markerRef = React.useRef(null)
  const routeLayerRef = React.useRef(null)
  const homeMarkerRef = React.useRef(null)
  const workMarkerRef = React.useRef(null)
  const currentMarkerRef = React.useRef(null)
  const propsRef = React.useRef({})
  propsRef.current = { homePos, workPos, currentPos, selectedPos, markerEmoji, animate, extraPins }
  const routeRef = React.useRef(null)
  routeRef.current = { route, routeColor, dashedRoute }
  const [msg, setMsg] = React.useState('')
  function drawRoute(map) {
    if (routeLayerRef.current) { routeLayerRef.current.remove(); routeLayerRef.current = null }
    const { route: r, routeColor: color, dashedRoute: dr } = routeRef.current
    if ((!r || !r.flatPolyline || r.flatPolyline.length < 4) && (!dr || !dr.flatPolyline)) return
    const pts = []
    for (let i = 0; r && r.flatPolyline && i < r.flatPolyline.length; i += 2) {
      pts.push([r.flatPolyline[i], r.flatPolyline[i + 1]])
    }
    const group = window.L.layerGroup()
    let segStart = 0
    for (let i = 1; i <= pts.length - 1; i++) {
      const water = r.waterFlags ? r.waterFlags[i - 1] : 0
      const nextWater = i < pts.length - 1 && r.waterFlags ? r.waterFlags[i] : null
      if (i === pts.length - 1 || nextWater !== water) {
        window.L.polyline(pts.slice(segStart, i + 1), {
          color: color || '#2563eb', weight: 4, opacity: 0.9,
        }).addTo(group)
        segStart = i
      }
    }
    if (dr && dr.flatPolyline && dr.flatPolyline.length >= 4) {
      const dpts = []
      for (let i = 0; i < dr.flatPolyline.length; i += 2) {
        dpts.push([dr.flatPolyline[i], dr.flatPolyline[i + 1]])
      }
      window.L.polyline(dpts, {
        color: '#2563eb', weight: 3, opacity: 0.7, dashArray: '6 8',
      }).addTo(group)
    }
    group.addTo(map)
    routeLayerRef.current = group
  }
  React.useEffect(() => {
    if (animate) return
    if (mapRef.current && window.L) drawRoute(mapRef.current)
  }, [route, routeColor, dashedRoute, animate])
  React.useEffect(() => {
    const map = mapRef.current
    if (!map || !window.L) return
    const sync = (ref, pos, emoji, label) => {
      if (!pos) { if (ref.current) { ref.current.remove(); ref.current = null } return }
      if (ref.current) ref.current.setLatLng([pos.lat, pos.lng])
      else ref.current = emojiMarker(map, pos, emoji, label)
    }
    sync(homeMarkerRef, homePos, '🏠', '你屋企')
    sync(workMarkerRef, workPos, '🏢', '工作地點')
    sync(currentMarkerRef, currentPos, '🙂', '你而家喺度')
    if (currentMarkerRef.current) currentMarkerRef.current.setZIndexOffset(2000)
    if (currentMarkerRef.current) {
      const el = currentMarkerRef.current.getElement()
      if (el) el.style.display = animate ? 'none' : ''
    }
    if (selectedPos && markerEmoji) {
      if (markerRef.current) markerRef.current.setLatLng([selectedPos.lat, selectedPos.lng])
      else markerRef.current = emojiMarker(map, selectedPos, markerEmoji, '已選地點')
      markerRef.current.setZIndexOffset(500)
      const el = markerRef.current.getElement()
      if (el) el.style.display = ''
    } else if (markerRef.current) {
      markerRef.current.remove()
      markerRef.current = null
    }
  }, [homePos, workPos, currentPos, selectedPos, markerEmoji, animate])
  const animDoneRef = React.useRef(null)
  animDoneRef.current = onAnimationDone
  React.useEffect(() => {
    if (!animate || !animate.route || !animate.route.flatPolyline
      || animate.route.flatPolyline.length < 4 || !(animate.seconds > 0)) return
    let timer = null
    let marker = null
    let cancelled = false
    function start() {
      if (cancelled) return
      const map = mapRef.current
      if (!map || !window.L) { timer = setTimeout(start, 50); return }
      const pts = []
      for (let i = 0; i < animate.route.flatPolyline.length; i += 2) {
        pts.push([animate.route.flatPolyline[i], animate.route.flatPolyline[i + 1]])
      }
      const cum = [0]
      for (let i = 1; i < pts.length; i++) {
        const dy = (pts[i][0] - pts[i - 1][0]) * 111132.95
        const dx = (pts[i][1] - pts[i - 1][1]) * 111132.95 * Math.cos(22.35 * Math.PI / 180)
        cum.push(cum[i - 1] + Math.hypot(dx, dy))
      }
      const total = cum[cum.length - 1] || 1
      marker = window.L.marker(pts[0], {
        icon: window.L.divIcon({ className: 'home-marker', html: '🙂', iconSize: [24, 24], iconAnchor: [12, 12] }),
        zIndexOffset: 2000, interactive: false,
      }).addTo(map)
      const duration = animate.seconds * 1000
      const t0 = Date.now()
      timer = setInterval(() => {
        if (cancelled) return
        const t = Math.min(1, (Date.now() - t0) / duration)
        const target = t * total
        let i = 1
        while (i < cum.length - 1 && cum[i] < target) i++
        const segLen = (cum[i] - cum[i - 1]) || 1
        const f = Math.max(0, Math.min(1, (target - cum[i - 1]) / segLen))
        const lat = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f
        const lng = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f
        marker.setLatLng([lat, lng])
        if (routeLayerRef.current) {
          const remaining = [[lat, lng], ...pts.slice(i)]
          routeLayerRef.current.clearLayers()
          if (remaining.length > 1) {
            window.L.polyline(remaining, {
              color: routeRef.current.routeColor || '#2563eb', weight: 4, opacity: 0.9,
            }).addTo(routeLayerRef.current)
          }
        }
        if (t >= 1) {
          clearInterval(timer)
          marker.remove()
          if (routeLayerRef.current) { routeLayerRef.current.remove(); routeLayerRef.current = null }
          if (markerRef.current) { markerRef.current.remove(); markerRef.current = null }
          if (animDoneRef.current) animDoneRef.current()
        }
      }, 1000 / 60)
    }
    start()
    return () => {
      cancelled = true
      if (timer) { clearInterval(timer); clearTimeout(timer) }
      if (marker) marker.remove()
    }
  }, [animate?.key])
  React.useEffect(() => {
    let cancelled = false
    function init() {
      if (cancelled || !ref.current || mapRef.current || !window.L) return
      const map = window.L.map(ref.current, { minZoom: 10, maxBounds: [[22.13, 113.82], [22.58, 114.46]], maxBoundsViscosity: 1.0 }).setView([22.32, 114.17], 11)
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors', maxZoom: 18,
      }).addTo(map)
      const pr = propsRef.current
      homeMarkerRef.current = emojiMarker(map, pr.homePos, '🏠', '你屋企')
      workMarkerRef.current = emojiMarker(map, pr.workPos, '🏢', '工作地點')
      currentMarkerRef.current = emojiMarker(map, pr.currentPos, '🙂', '你而家喺度')
      if (pr.selectedPos && pr.markerEmoji) {
        markerRef.current = emojiMarker(map, pr.selectedPos, pr.markerEmoji, '已選地點')
      }
      drawRoute(map)
      const pins = (pr.extraPins || []).filter((pin) => pin && pin.pos)
      pins.forEach((pin) => emojiMarker(map, pin.pos, '📍', pin.label))
      if (pins.length > 1) {
        map.fitBounds(pins.map((pin) => [pin.pos.lat, pin.pos.lng]),
          { padding: [40, 40] })
      } else if (pins.length === 1) {
        map.setView([pins[0].pos.lat, pins[0].pos.lng], 13)
      }
      if (!readOnly) map.on('click', async (e) => {
        if (propsRef.current.animate) return
        setMsg('搵緊最近嘅路…')
        try {
          const snapped = await snapToRoad(e.latlng.lat, e.latlng.lng)
          if (!snapped || snapped.dist >= 500) {
            setMsg(`呢度離最近嘅路有 ${snapped ? Math.round(snapped.dist) : '好遠'} 米，超過 500 米，唔揀得。撳近啲條路嘅位置啦。`)
            return
          }
          const [lat, lng] = snapped.pt
          if (markerRef.current) markerRef.current.remove()
          markerRef.current = markerEmoji
            ? emojiMarker(map, { lat, lng }, markerEmoji, '已選地點')
            : window.L.marker([lat, lng]).addTo(map)
          let best = null, bestD = 1e9
          PLACES.forEach((pl) => {
            const d = (pl.lat - lat) ** 2 + (pl.lng - lng) ** 2
            if (d < bestD) { bestD = d; best = pl }
          })
          setMsg('')
          onChange(best ? `${best.name}（${lat.toFixed(4)}, ${lng.toFixed(4)}）` : '', { lat, lng })
        } catch {
          setMsg('地圖資料載入唔到，請再試一次。')
        }
      })
      mapRef.current = map
    }
    if (window.L) init()
    else {
      const css = document.createElement('link')
      css.rel = 'stylesheet'
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(css)
      const js = document.createElement('script')
      js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      js.onload = init
      document.head.appendChild(js)
    }
    return () => { cancelled = true }
  }, [])
  return (
    <div className="pinmap">
      {labelOnTop && !hideLabel && <p className="fineprint">{msg || (value ? `已選地點：${value}` : '撳地圖上面嘅地點嚟揀')}</p>}
      <div ref={ref} className="real-map" />
      {!labelOnTop && !hideLabel && <p className="fineprint">{msg || (value ? `已選地點：${value}` : '撳地圖上面嘅地點嚟揀')}</p>}
    </div>
  )
}
function MeMap({ homePos, workPos, currentPos }) {
  const ref = React.useRef(null)
  const mapRef = React.useRef(null)
  React.useEffect(() => {
    let cancelled = false
    function init() {
      if (cancelled || !ref.current || mapRef.current || !window.L) return
      const map = window.L.map(ref.current, { minZoom: 10, maxBounds: [[22.13, 113.82], [22.58, 114.46]], maxBoundsViscosity: 1.0 }).setView([22.32, 114.17], 11)
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors', maxZoom: 18,
      }).addTo(map)
      const pts = []
      ;[[homePos, '🏠', '你屋企'], [workPos, '🏢', '工作地點'],
        [currentPos, '🙂', '你而家喺度']].forEach(([pos, emoji, label]) => {
        if (emojiMarker(map, pos, emoji, label)) pts.push([pos.lat, pos.lng])
      })
      if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40] })
      else if (pts.length === 1) map.setView(pts[0], 13)
      mapRef.current = map
    }
    if (window.L) init()
    else {
      const css = document.createElement('link')
      css.rel = 'stylesheet'
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(css)
      const js = document.createElement('script')
      js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      js.onload = init
      document.head.appendChild(js)
    }
    return () => { cancelled = true }
  }, [])
  return (
    <div className="pinmap">
      <div ref={ref} className="real-map" />
      <p className="fineprint">🏠 屋企{workPos ? ' · 🏢 工作地點' : ''} · 🙂 你而家喺度</p>
    </div>
  )
}
function HomeMap({ homePos, onPick }) {
  const ref = React.useRef(null)
  const mapRef = React.useRef(null)
  const markerRef = React.useRef(null)
  const [msg, setMsg] = React.useState('')
  React.useEffect(() => {
    let cancelled = false
    function init() {
      if (cancelled || !ref.current || mapRef.current || !window.L) return
      const map = window.L.map(ref.current, { minZoom: 10, maxBounds: [[22.13, 113.82], [22.58, 114.46]], maxBoundsViscosity: 1.0 }).setView([22.32, 114.17], 11)
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors', maxZoom: 18,
      }).addTo(map)
      map.on('click', async (e) => {
        setMsg('搵緊最近嘅路…')
        try {
          const snapped = await snapToRoad(e.latlng.lat, e.latlng.lng)
          if (!snapped || snapped.dist >= 500) {
            setMsg(`呢度離最近嘅路有 ${snapped ? Math.round(snapped.dist) : '好遠'} 米，超過 500 米，唔可以住呢度。撳近啲條路嘅位置啦。`)
            return
          }
          const [lat, lng] = snapped.pt
          if (markerRef.current) markerRef.current.remove()
          markerRef.current = window.L.marker([lat, lng], {
            icon: window.L.divIcon({ className: 'home-marker', html: '🏠', iconSize: [24, 24], iconAnchor: [12, 12] }),
          }).addTo(map).bindTooltip('你屋企')
          let best = null, bestD = 1e9
          PLACES.forEach((pl) => {
            const d = (pl.lat - lat) ** 2 + (pl.lng - lng) ** 2
            if (d < bestD) { bestD = d; best = pl }
          })
          setMsg(`已揀屋企：${best ? best.name + '附近' : ''}（${lat.toFixed(5)}, ${lng.toFixed(5)}），離你撳嘅位置 ${Math.round(snapped.dist)} 米。`)
          onPick({ lat, lng, label: best ? `${best.name}附近` : '寒港' })
        } catch {
          setMsg('地圖資料載入唔到，請再試一次。')
        }
      })
      mapRef.current = map
    }
    if (window.L) init()
    else {
      const css = document.createElement('link')
      css.rel = 'stylesheet'
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(css)
      const js = document.createElement('script')
      js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      js.onload = init
      document.head.appendChild(js)
    }
    return () => { cancelled = true }
  }, [])
  return (
    <div className="pinmap">
      <div ref={ref} className="real-map" />
      <p className="fineprint">{msg || '撳地圖揀你住邊度（要喺路邊 500 米之內）'}</p>
    </div>
  )
}

function NotesMap({ homePos, workPos, currentPos, pins, pendingPos, onMapClick, onPinClick }) {
  const ref = React.useRef(null)
  const mapRef = React.useRef(null)
  const layerRef = React.useRef(null)
  const propsRef = React.useRef({})
  propsRef.current = { homePos, workPos, currentPos, pins, pendingPos, onMapClick, onPinClick }
  function redraw() {
    const map = mapRef.current
    if (!map || !window.L) return
    if (layerRef.current) layerRef.current.remove()
    const pr = propsRef.current
    const group = window.L.layerGroup()
    ;[[pr.homePos, '🏠', '你屋企'], [pr.workPos, '🏢', '工作地點'],
      [pr.currentPos, '🙂', '你而家喺度']].forEach(([pos, emoji, label]) => {
      if (!pos) return
      const m = window.L.marker([pos.lat, pos.lng], {
        icon: window.L.divIcon({ className: 'home-marker', html: emoji, iconSize: [24, 24], iconAnchor: [12, 12] }),
        zIndexOffset: emoji === '🙂' ? 2000 : 0,
      }).bindTooltip(label)
      m.addTo(group)
    })
    ;(Array.isArray(pr.pins) ? pr.pins : []).forEach((pin) => {
      const m = window.L.marker([pin.lat, pin.lng], {
        icon: window.L.divIcon({ className: 'home-marker', html: '📌', iconSize: [24, 24], iconAnchor: [12, 12] }),
        bubblingMouseEvents: false,
      }).bindTooltip(pin.title)
      m.on('click', () => { if (propsRef.current.onPinClick) propsRef.current.onPinClick(pin) })
      m.addTo(group)
    })
    if (pr.pendingPos) {
      window.L.marker([pr.pendingPos.lat, pr.pendingPos.lng], {
        icon: window.L.divIcon({ className: 'home-marker', html: '📌', iconSize: [24, 24], iconAnchor: [12, 12] }),
        opacity: 0.6,
      }).addTo(group)
    }
    group.addTo(map)
    layerRef.current = group
  }
  React.useEffect(() => { redraw() }, [homePos, workPos, currentPos, pins, pendingPos])
  React.useEffect(() => {
    let cancelled = false
    function init() {
      if (cancelled || !ref.current || mapRef.current || !window.L) return
      const map = window.L.map(ref.current, { minZoom: 10, maxBounds: HK_BOUNDS, maxBoundsViscosity: 1.0 }).setView([22.32, 114.17], 11)
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors', maxZoom: 18,
      }).addTo(map)
      mapRef.current = map
      const pr = propsRef.current
      const pts = [pr.currentPos, pr.homePos, pr.workPos]
        .filter(Boolean).map((pos) => [pos.lat, pos.lng])
      if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40] })
      else if (pts.length === 1) map.setView(pts[0], 13)
      map.on('click', (e) => {
        const { lat, lng } = e.latlng
        if (lat < HK_BOUNDS[0][0] || lat > HK_BOUNDS[1][0]
          || lng < HK_BOUNDS[0][1] || lng > HK_BOUNDS[1][1]) return
        if (propsRef.current.onMapClick) propsRef.current.onMapClick({ lat, lng })
      })
      redraw()
    }
    if (window.L) init()
    else {
      const css = document.createElement('link')
      css.rel = 'stylesheet'
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(css)
      const js = document.createElement('script')
      js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      js.onload = init
      document.head.appendChild(js)
    }
    return () => {
      cancelled = true
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null }
    }
  }, [])
  return (
    <div className="pinmap">
      <div ref={ref} className="real-map" />
      <p className="fineprint">🏠 屋企{workPos ? ' · 🏢 工作地點' : ''} · 🙂 你而家喺度 · 📌 你嘅圖釘（撳地圖加圖釘）</p>
    </div>
  )
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [tab, setTab] = useState('feed')
  const [actionType, setActionType] = useState('社交')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionText, setActionText] = useState('')
  const [place, setPlace] = useState('')
  const [placePos, setPlacePos] = useState(null)
  const [contact, setContact] = useState('')
  const [budget, setBudget] = useState(0)
  const [authBusy, setAuthBusy] = useState(false)
  const [syncMsg, setSyncMsg] = useState(() => (state.loggedIn && !state.session
    ? '舊本地紀錄未連接後端，請登出後重新登記或登入。' : ''))
  const [jobChoice, setJobChoice] = useState('saltfarm')
  const [jobOther, setJobOther] = useState('')
  const [authTab, setAuthTab] = useState('login')
  const [loginForm, setLoginForm] = useState({ name: state.player?.realName || '', pin: '' })
  const [loginError, setLoginError] = useState('')
  const [form, setForm] = useState({
    name: '', pin: '', realName: '', gender: '', referredBy: '',
    whyJoined: '', joinedWhen: '', birthdate: '', home: '', skills: '',
    goal: '', lifeEvents: '', offLimits: '', sleepStart: '23:30', sleepEnd: '07:00',
  })
  const [homePos, setHomePos] = useState(null)
  const [validationMissing, setValidationMissing] = useState(null)
  const [editField, setEditField] = useState(null)
  const [sleepDraft, setSleepDraft] = useState(null)
  const [napMinutes, setNapMinutes] = useState(60)
  const [nowTick, setNowTick] = useState(Date.now())
  const [sleepMsg, setSleepMsg] = useState('')
  const [editText, setEditText] = useState('')
  const [showHistory, setShowHistory] = useState(null)
  const [noteTitle, setNoteTitle] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const [openNote, setOpenNote] = useState(null)
  const [writingNote, setWritingNote] = useState(false)
  const [notesTab, setNotesTab] = useState('mine')
  const [editingNoteId, setEditingNoteId] = useState(null)
  const [editNoteTitle, setEditNoteTitle] = useState('')
  const [editNoteBody, setEditNoteBody] = useState('')
  const [openGameNote, setOpenGameNote] = useState(null)
  const [pinDraftPos, setPinDraftPos] = useState(null)
  const [pinTitle, setPinTitle] = useState('')
  const [pinBody, setPinBody] = useState('')
  const [openPinId, setOpenPinId] = useState(null)
  const [editingPinId, setEditingPinId] = useState(null)
  const [editPinTitle, setEditPinTitle] = useState('')
  const [editPinBody, setEditPinBody] = useState('')
  const [chatSel, setChatSel] = useState(null)
  const [chatText, setChatText] = useState('')
  const [confirmChat, setConfirmChat] = useState(null)
  const [tradeItemIds, setTradeItemIds] = useState([])
  const [tradeOpen, setTradeOpen] = useState(false)
  const [tradeMoney, setTradeMoney] = useState(0)
  const [showCancelTrade, setShowCancelTrade] = useState(false)
  const [workState, setWorkState] = useState(null)
  const [routeInfo, setRouteInfo] = useState(null)
  const [commuted, setCommuted] = useState(false)
  const [showQuitModal, setShowQuitModal] = useState(false)
  const [pendingJobConfirm, setPendingJobConfirm] = useState(null)
  const [invMsg, setInvMsg] = useState('')
  const [showFilterModal, setShowFilterModal] = useState(false)
  const [feedFilter, setFeedFilter] = useState({
    red: true, orange: true, blue: true, green: true,
    '搵工': true, '工作': true, '社交': true, '探索': true,
    '搬屋': true, '交易': true, '對話': true,
  })
  const [travelAnim, setTravelAnim] = useState(null)
  const [frozenRoute, setFrozenRoute] = useState(null)
  const travelResolveRef = React.useRef(null)
  function playTravel(route, seconds) {
    if (!route || !route.flatPolyline || route.flatPolyline.length < 4 || !(seconds > 0)) {
      return Promise.resolve()
    }
    setFrozenRoute({ actionType, route })
    return new Promise((resolve) => {
      travelResolveRef.current = resolve
      setTravelAnim({ route, seconds, key: Date.now() + Math.random() })
    })
  }
  function endTravelNow() {
    if (!travelAnim) return
    travelDone()
  }
  function travelDone() {
    setTravelAnim(null)
    setFrozenRoute(null)
    setPlacePos(null)
    if (travelResolveRef.current) {
      const resolve = travelResolveRef.current
      travelResolveRef.current = null
      resolve()
    }
  }

  const skipSaveRef = React.useRef(false)
  useEffect(() => {
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
      return
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* ignore */ }
  }, [state])

  const today = useMemo(() => inGameDate(), [])
  const stateRef = React.useRef(state)
  stateRef.current = state
  const syncingRef = React.useRef(false)
  const lastSyncedRef = React.useRef('')
  async function doSave() {
    const st = stateRef.current
    if (!st.loggedIn || !st.session || !st.player || syncingRef.current) return
    if (snapshotOf(st.player, st.feed, st.chats) === lastSyncedRef.current) return
    syncingRef.current = true
    async function attempt(version) {
      const cur = stateRef.current
      const { secret, state: playerState } = splitPlayer(cur.player)
      return api({
        action: 'save', name: cur.session.name, pin: cur.session.pin,
        version, state: playerState, secret,
        feed: cur.feed.filter((f) => !f.seq), sinceSeq: 0,
        notes: extractNotes(cur.player),
        chats: (cur.chats || []).filter((c) => !c.createdAt),
      })
    }
    try {
      let data = await attempt(st.session.version)
      if (!data.ok && data.error === 'version conflict') {
        // Stale session version (e.g. sheet was cleared, or another tab
        // saved first). Re-login for the current version and retry once
        // with the local state instead of discarding it.
        const relogin = await api({ action: 'login', name: st.session.name, pin: st.session.pin })
        if (relogin.ok) data = await attempt(relogin.version)
        if (!data.ok && relogin.ok) {
          setSyncMsg('資料版本衝突，已重新載入後端版本。')
          const player = playerFromServer(relogin.state, relogin.secret, st.session.name, relogin.notes)
          lastSyncedRef.current = snapshotOf(player, relogin.feed, relogin.chats)
          setState((s) => ({ ...s, player, feed: relogin.feed, chats: relogin.chats,
            session: { ...s.session, version: relogin.version } }))
          return
        }
      }
      if (!data.ok) {
        setSyncMsg(`同步失敗：${data.error}`)
        return
      }
      setSyncMsg('')
      const merged = mergeFeed(stateRef.current.feed, data.feed)
      const mergedChats = mergeChats(stateRef.current.chats, data.chats)
      const player = applyNotes(
        { ...stateRef.current.player, proficient: data.proficient || [] }, data.notes)
      lastSyncedRef.current = snapshotOf(player, merged, mergedChats)
      setState((s) => ({ ...s, player, feed: merged, chats: mergedChats,
        session: s.session ? { ...s.session, version: data.version } : s.session }))
    } catch {
      setSyncMsg('同步失敗：連唔到後端，稍後會再試。')
    } finally {
      syncingRef.current = false
    }
  }
  useEffect(() => {
    if (!state.loggedIn || !state.session || !state.player) return undefined
    const timer = setTimeout(doSave, 800)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.player, state.feed, state.loggedIn, state.session])
  useEffect(() => {
    if (!state.loggedIn || !state.session) return undefined
    const timer = setInterval(async () => {
      const st = stateRef.current
      if (!st.loggedIn || !st.session) return
      if (snapshotOf(st.player, st.feed, st.chats) !== lastSyncedRef.current) { doSave(); return }
      try {
        const data = await api({ action: 'feed', name: st.session.name, pin: st.session.pin, sinceSeq: 0 })
        if (!data.ok) return
        const merged = mergeFeed(st.feed, data.feed)
        const mergedChats = mergeChats(st.chats, data.chats)
        let player = applyNotes(
          { ...st.player, proficient: data.proficient || [] }, data.notes)
        if (data.playerState && data.stateVersion > (st.session.version || 0)) {
          player = { ...player, money: data.playerState.money,
            inventory: (data.playerState.inventory || []).map((it, i) => normalizeItem(it, i)),
            tradeLockedItems: data.playerState.tradeLockedItems || [],
            tradeLockedMoney: data.playerState.tradeLockedMoney || [],
            pendingCounters: data.playerState.pendingCounters || [] }
        }
        if (snapshotOf(player, merged, mergedChats)
          !== snapshotOf(st.player, st.feed, st.chats)) {
          lastSyncedRef.current = snapshotOf(player, merged, mergedChats)
          setState((s) => ({ ...s, player, feed: merged, chats: mergedChats,
            session: data.stateVersion > (s.session?.version || 0)
              ? { ...s.session, version: data.stateVersion } : s.session }))
        }
      } catch { /* poll again later */ }
    }, 30000)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.loggedIn, state.session?.name])
  const player = state.loggedIn ? state.player : null
  useEffect(() => {
    if (tab !== 'chat' || !player) return
    const unread = (state.chats || []).filter((c) => c.speaker !== player.name
      && !(player.readChatIds || []).includes(c.messageId))
    if (!unread.length) return
    setState((s) => ({ ...s, player: { ...s.player,
      readChatIds: [...(s.player.readChatIds || []),
        ...unread.map((c) => c.messageId)].slice(-500) } }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, state.chats])
  const atHome = !!(player?.currentPos && player?.homePos
    && Math.abs(player.currentPos.lat - player.homePos.lat) < 0.0005
    && Math.abs(player.currentPos.lng - player.homePos.lng) < 0.0005)
  const atWork = !!(player?.currentPos && player?.workPos
    && Math.abs(player.currentPos.lat - player.workPos.lat) < 0.0005
    && Math.abs(player.currentPos.lng - player.workPos.lng) < 0.0005)
  const napping = !!(player?.napUntil && nowTick < player.napUntil)
  useEffect(() => {
    if (!player?.napUntil) return undefined
    const timer = setInterval(() => setNowTick(Date.now()), 20000)
    return () => clearInterval(timer)
  }, [player?.napUntil])
  useEffect(() => {
    if (!player?.napUntil || nowTick < player.napUntil) return
    const heal = player.napHeal || 0
    setState((st) => {
      if (!st.player?.napUntil || Date.now() < st.player.napUntil) return st
      return { ...st, player: { ...st.player, napUntil: null, napHeal: 0,
        spirit: Math.min(spiritMax(st.player), spiritOf(st.player) + heal),
        spiritMax: spiritMax(st.player), stamina: undefined } }
    })
  }, [player?.napUntil, nowTick])
  function toggleItemPlace(item) {
    if (item.place === 'home'
      && selfWeight(player) + item.weight > carryLimit(player)) {
      setInvMsg(`拎唔起 ${item.name}：會超過負重上限 ${fmtKg(carryLimit(player))}。`)
      return
    }
    setInvMsg('')
    setState((st) => ({ ...st, player: { ...st.player,
      inventory: st.player.inventory.map((i) => (i.id === item.id
        ? { ...i, place: i.place === 'home' ? 'self' : 'home' } : i)) } }))
  }
  function itemPills(interactive) {
    return (
      <div className="pill-row">
        {(player.inventory || []).map((item) => {
          const locked = tradeLockedIds(player, state.chats, state.feed).includes(item.id)
          const cls = `pill item-pill ${item.place === 'home' ? 'pill-home' : 'pill-self'}`
          const label = `${item.name} · ${fmtKg(item.weight)}`
          const dot = locked
            ? <span style={{ color: 'var(--accent)' }} title="交易中">● </span> : null
          return interactive ? (
            <button key={item.id} type="button" className={cls}
              title={locked ? '交易中' : item.place === 'home' ? '喺屋企，撳嚟帶身上' : '喺身上，撳嚟放返屋企'}
              onClick={() => toggleItemPlace(item)}>
              {dot}{label}
            </button>
          ) : (
            <span key={item.id} className={cls}
              title={locked ? '交易中' : item.place === 'home' ? '喺屋企' : '喺身上'}>
              {dot}{label}
            </span>
          )
        })}
      </div>
    )
  }
  function bringWhat() {
    if (!atHome || !(player.inventory || []).length) return null
    return (
      <div>
        <p className="field-label">帶咩去？（橙色 = 帶身上，綠色 = 留屋企）</p>
        {invMsg && <p className="error">{invMsg}</p>}
        {itemPills(true)}
        <p className="fineprint">
          身上負重 {fmtKg(selfWeight(player))} / 上限 {fmtKg(carryLimit(player))}
        </p>
      </div>
    )
  }
  useEffect(() => { setCommuted(false) }, [player?.lastSleepDate])
  useEffect(() => {
    if (!player) return
    const todayStr = formatDate(today)
    if (!player.lastSleepDate) {
      setState((st) => st.player && !st.player.lastSleepDate
        ? { ...st, player: { ...st.player, lastSleepDate: todayStr,
            spirit: spiritOf(st.player), spiritMax: spiritMax(st.player),
            stamina: undefined } }
        : st)
      return
    }
    if (player.lastSleepDate === todayStr) return
    const recover = sleepRecovery(player.sleepStart, player.sleepEnd)
    const now = new Date()
    const entry = {
      id: `s-${now.getTime()}`, author: player.name, type: '瞓覺', category: 'green',
      place: player.home || '', contact: '',
      text: `瞓咗一覺，精神恢復 ${recover}。`,
      at: `${todayStr} ${now.toTimeString().slice(0, 5)}`, dice: null,
    }
    setState((st) => {
      if (!st.player || st.player.lastSleepDate === todayStr) return st
      return { ...st,
        player: { ...st.player, lastSleepDate: todayStr,
          currentPos: st.player.homePos || st.player.currentPos,
          spirit: Math.min(spiritMax(st.player), spiritOf(st.player) + recover),
          spiritMax: spiritMax(st.player), stamina: undefined },
        feed: [entry, ...st.feed] }
    })
  }, [player?.lastSleepDate, state.loggedIn])
  const contacts = useMemo(() => {
    if (!player) return []
    const atSaltfarm = player.job === 'saltfarm' || player.jobLabel === '官堂鹽地'
    const npc = (atSaltfarm || player.everSaltfarm)
      ? CORE_CONTACTS.map((c) => ({
        ...c, main: true,
        active: atSaltfarm
          || (player.befriendedContacts || []).includes(c.name),
      })) : []
    const mine = (player.contacts || [])
      .filter((c) => c.name !== '阿路')
      .map((c) => ({ active: true, ...c }))
    const known = new Set([...mine, ...npc].map((c) => c.name))
    const fromChats = []
    ;(state.chats || []).forEach((c) => {
      if (c.groupName) return
      const names = [...(c.allMembers || []), c.speaker]
      names.forEach((name) => {
        if (name && name !== player.name && !known.has(name)) {
          known.add(name)
          fromChats.push({ name, role: '新對話', active: true })
        }
      })
    })
    ;(state.feed || []).forEach((f) => {
      if (!['對話', '交易'].includes(f.type)) return
      const name = f.author === player.name ? f.contact : f.author
      if (name && name !== player.name && !known.has(name)) {
        known.add(name)
        fromChats.push({ name, role: '新對話', active: true })
      }
    })
    return [...fromChats, ...mine, ...npc]
  }, [player, state.chats, state.feed])
  const actionTypes = player?.job
    ? ['工作', '社交', '探索', '休息', '搬屋']
    : ['搵工', '社交', '探索', '休息', '搬屋']

  async function createCharacter(e) {
    e.preventDefault()
    if (authBusy) return
    const missing = []
    if (!form.name.trim()) missing.push('#817宇宙名稱')
    if (form.pin.trim().length < 4) missing.push('Game Pin（至少 4 位）')
    if (!form.realName.trim()) missing.push('真名')
    if (!form.gender) missing.push('真男／女')
    if (!form.birthdate) missing.push('出生日期')
    if (!homePos) missing.push('住邊度（撳地圖揀你屋企）')
    const sleepErr = sleepTimeError(form.sleepStart, form.sleepEnd)
    if (sleepErr) missing.push(`瞓覺時間（${sleepErr}）`)
    if (missing.length) { setValidationMissing(missing); return }
    const stats = {}
    ABILITIES.forEach((a, i) => { stats[a.key] = STANDARD_ARRAY[i] })
    setActionType('搵工')
    const regNow = new Date()
    const regAt = `${formatDate(inGameDate())} ${regNow.toTimeString().slice(0, 5)}`
    const welcomeEntry = {
      id: `welcome-${regNow.getTime()}`, author: 'DM Ulfred', type: '公告', category: 'red',
      place: '', contact: '',
      text: '歡迎嚟到寒港。遊戲詳情寫晒喺『筆記』入面嘅『遊戲筆記』，開工之前記得去睇一睇。',
      at: regAt, dice: null,
    }
    const lifeEntry = {
      id: `life-${regNow.getTime()}`, author: 'DM Ulfred', type: '公告', category: 'red',
      place: '', contact: '',
      text: `${form.name.trim()} became ${form.gender === '女' ? 'her' : 'his'} life living in 寒港 in ${formatDate(inGameDate())}.`,
      at: regAt, dice: null,
    }
    const player = {
        name: form.name.trim(),
        realName: form.realName.trim(), gender: form.gender,
        referredBy: form.referredBy.trim(), whyJoined: form.whyJoined.trim(),
        joinedWhen: form.joinedWhen.trim(), birthdate: form.birthdate,
        home: homePos.label, homePos: { lat: homePos.lat, lng: homePos.lng }, skills: form.skills.trim(),
        goal: form.goal.trim(), lifeEvents: form.lifeEvents.trim(),
        offLimits: form.offLimits.trim(),
        sleepStart: form.sleepStart, sleepEnd: form.sleepEnd,
        goalLog: [], lifeEventsLog: [], nameLog: [],
        goalUpdatedAt: null, lifeEventsUpdatedAt: null, offLimitsUpdatedAt: null, nameUpdatedAt: null,
        job: null, jobLabel: '', workPos: null, currentPos: { lat: homePos.lat, lng: homePos.lng }, contacts: [], registeredAt: formatDate(inGameDate()),
        stats, proficient: [],
        hp: 100, hpMax: 100, money: 1000, lastSleepDate: formatDate(inGameDate()),
        spirit: Math.min(100 + modifier(stats.CON) * 10,
          sleepRecovery(form.sleepStart, form.sleepEnd)),
        spiritMax: 100 + modifier(stats.CON) * 10,
        inventory: STARTER_INVENTORY.map((i) => ({ ...i })),
        myNotes: [],
        gameNotes: SEED_GAME_NOTES,
        mapPins: [],
    }
    setAuthBusy(true)
    setLoginError('')
    try {
      const { secret, state: playerState } = splitPlayer(player)
      const data = await api({
        action: 'register', name: player.name, pin: form.pin.trim(),
        secret, state: playerState, feed: [welcomeEntry, lifeEntry],
        notes: extractNotes(player), chats: [],
      })
      if (!data.ok) {
        setLoginError(data.error === 'name taken'
          ? '呢個 #817宇宙名稱已經有人用，請改另一個。'
          : data.error === 'real name taken'
            ? '呢個真名已經登記咗，請直接登入。'
            : `登記失敗：${data.error}`)
        return
      }
      const savedPlayer = applyNotes(player, data.notes)
      lastSyncedRef.current = snapshotOf(savedPlayer, data.feed, data.chats)
      setState((s) => ({
        ...s, loggedIn: true, player: savedPlayer, feed: data.feed, chats: data.chats,
        session: { name: player.name, pin: form.pin.trim(), version: data.version },
      }))
    } catch {
      setLoginError('登記失敗：連唔到後端，請再試。')
    } finally {
      setAuthBusy(false)
    }
  }
  async function login(e) {
    e.preventDefault()
    if (authBusy) return
    const name = loginForm.name.trim()
    const pin = loginForm.pin.trim()
    if (!name || !pin) return
    setAuthBusy(true)
    setLoginError('')
    try {
      const data = await api({ action: 'login', name, pin })
      if (!data.ok) {
        setLoginError(data.error === 'locked, try again later'
          ? '試錯太多次，帳戶暫時鎖定，請遲啲再試。'
          : '真名或 GAME PIN 唔啱。')
        return
      }
      const player = playerFromServer(data.state, data.secret, data.name || name, data.notes)
      lastSyncedRef.current = snapshotOf(player, data.feed, data.chats)
      setState((s) => ({
        ...s, loggedIn: true, player, feed: data.feed, chats: data.chats,
        session: { name: data.name || name, pin, version: data.version },
      }))
    } catch {
      setLoginError('登入失敗：連唔到後端，請再試。')
    } finally {
      setAuthBusy(false)
    }
  }
  async function routeBetween(fromPos, toPos) {
    const snapA = await snapToRoad(fromPos.lat, fromPos.lng)
    const snapB = await snapToRoad(toPos.lat, toPos.lng)
    if (!snapA || !snapB) return null
    const res = await pathfind(snapA, snapB)
    if (!res || !Number.isFinite(res.totalDist)) return null
    return res
  }
  const officePos = actionType === '搵工'
    ? (jobChoice === 'saltfarm' ? { lat: 22.312, lng: 114.226 } : (placePos || player?.currentPos))
    : player?.workPos
  const routeFrom = !player ? null
    : ['搵工', '工作', '社交', '探索', '休息'].includes(actionType) ? player.currentPos : null
  const routeTo = !player ? null
    : actionType === '搵工' || actionType === '工作' ? officePos
    : actionType === '休息' ? player.homePos
    : ['社交', '探索'].includes(actionType) ? placePos : null
  const routeKey = routeFrom && routeTo
    ? `${actionType}|${routeFrom.lat},${routeFrom.lng}|${routeTo.lat},${routeTo.lng}` : ''
  useEffect(() => {
    if (travelAnim) return
    if (!routeKey || !player) { setRouteInfo(null); return }
    let cancelled = false
    setRouteInfo({ key: routeKey, loading: true })
    routeBetween(routeFrom, routeTo)
      .then((res) => {
        if (cancelled) return
        setRouteInfo(res
          ? { key: routeKey, totalDist: res.totalDist,
              flatPolyline: res.flatPolyline, waterFlags: res.waterFlags,
              travel: transportCost(player, res.totalDist) }
          : { key: routeKey, error: true })
      })
      .catch(() => { if (!cancelled) setRouteInfo({ key: routeKey, error: true }) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey])
  const shownRoute = travelAnim ? travelAnim.route
    : frozenRoute && frozenRoute.actionType === actionType
      && ['社交', '探索', '工作', '休息'].includes(actionType) ? frozenRoute.route
    : routeInfo && routeInfo.key === routeKey ? routeInfo : null
  const previewCost = !player ? 0
    : actionType === '搬屋'
      ? (shownRoute && !shownRoute.loading && !shownRoute.error ? 5 * shownRoute.travel : 0)
      : ACTION_COSTS[actionType]
        ? actionCost(player, actionType)
          + (['社交', '探索', '工作'].includes(actionType)
            && shownRoute && !shownRoute.loading && !shownRoute.error ? shownRoute.travel : 0)
        : 0
  const [returnInfo, setReturnInfo] = useState(null)
  const returnCacheRef = React.useRef({})
  const destPos = ['社交', '探索', '搵工', '工作'].includes(actionType) ? routeTo : null
  const destIsHome = !!(destPos && player?.homePos
    && Math.abs(destPos.lat - player.homePos.lat) < 0.0005
    && Math.abs(destPos.lng - player.homePos.lng) < 0.0005)
  const returnKey = destPos && !destIsHome && player?.homePos
    ? `${destPos.lat},${destPos.lng}|${player.homePos.lat},${player.homePos.lng}` : ''
  useEffect(() => {
    if (!returnKey) { setReturnInfo(null); return }
    if (returnCacheRef.current[returnKey] != null) {
      setReturnInfo({ key: returnKey, ...returnCacheRef.current[returnKey] })
      return
    }
    let cancelled = false
    routeBetween(destPos, player.homePos)
      .then((res) => {
        if (cancelled) return
        const cost = res ? transportCost(player, res.totalDist) : 0
        const info = res
          ? { cost, totalDist: res.totalDist, flatPolyline: res.flatPolyline }
          : { cost }
        returnCacheRef.current[returnKey] = info
        setReturnInfo({ key: returnKey, ...info })
      })
      .catch(() => { if (!cancelled) setReturnInfo({ key: returnKey, cost: 0 }) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnKey])
  const returnCost = returnInfo && returnInfo.key === returnKey ? returnInfo.cost : 0
  const homeRoute = actionType === '搵工' && returnInfo && returnInfo.key === returnKey
    && returnInfo.flatPolyline ? returnInfo : null
  const reserveCost = !player || actionType === '搬屋' || destIsHome ? 0
    : Math.max(returnCost, !atHome || destPos ? 1 : 0)
  const travelToDest = ['社交', '探索', '工作', '搵工'].includes(actionType)
    && shownRoute && !shownRoute.loading && !shownRoute.error ? shownRoute.travel : 0
  const requiredSpirit = !player ? 0
    : actionType === '搬屋' ? previewCost
    : (ACTION_COSTS[actionType] ? actionCost(player, actionType) : 0)
      + (actionType === '工作' && (commuted || atWork) ? 0 : travelToDest) + reserveCost
  const spiritShort = !!player && reserveCost > 0
    && spiritOf(player) < requiredSpirit
  function routeLine(prefix) {
    if (!routeTo) return <p className="fineprint">撳地圖揀地點之後，會顯示路程同交通精神。</p>
    if (!shownRoute || shownRoute.loading) return <p className="fineprint">計緊路程…</p>
    if (shownRoute.error) return <p className="fineprint">搵唔到去嗰度嘅路。</p>
    return (
      <p className="fineprint">
        {prefix}路程 {routeKm(shownRoute.totalDist)} ·
        交通精神 {shownRoute.travel}
        {['社交', '探索'].includes(actionType)
          && ` · 合共精神 ${actionCost(player, actionType) + shownRoute.travel}`}
      </p>
    )
  }

  function jobRouteLines() {
    if (!routeTo) return <p className="fineprint">撳地圖揀地點之後，會顯示路程同交通精神。</p>
    if (!shownRoute || shownRoute.loading) return <p className="fineprint">計緊路程…</p>
    if (shownRoute.error) return <p className="fineprint">搵唔到去嗰度嘅路。</p>
    return (
      <p className="fineprint">
        {homeRoute
          && `屋企去公司：路程 ${routeKm(homeRoute.totalDist)} · 交通精神 ${homeRoute.cost}, `}
        而家去公司：路程 {routeKm(shownRoute.totalDist)} ·
        交通精神 {shownRoute.travel}
      </p>
    )
  }
  async function submitAction(e) {
    e.preventDefault()
    if (busy || napping) return
    setActionError('')
    if (actionType === '搵工' && player.quitCooldownUntil
      && Date.now() < player.quitCooldownUntil) return
    if (actionType === '搵工' && jobChoice === 'saltfarm'
      && player.saltfarmCooldownUntil
      && Date.now() < player.saltfarmCooldownUntil) {
      setActionError('你拒絕咗鹽地份工，未來兩日唔可以再申請官堂鹽地。')
      return
    }
    if (!actionText.trim()
      && !['搵工', '工作', '搬屋'].includes(actionType)) return
    if (['社交', '探索', '搬屋'].includes(actionType) && !place) return
    if (actionType === '對話' && !contact) return
    if (actionType === '對話'
      && awaitingReplyFrom(state.chats, state.feed, player.name, contact)) {
      setActionError(`等緊${contact}回覆，佢回覆之後先可以再同佢對話。`)
      return
    }
    const todayStr = formatDate(today)
    const talkTradeCount = player.talkTradeDate === todayStr
      ? (player.talkTradeCount || 0) : 0
    if (actionType === '對話' && talkTradeCount >= 3) {
      setActionError('今日對話已經用晒 3 次，聽日再嚟。')
      return
    }
    let cost = ACTION_COSTS[actionType] ? actionCost(player, actionType) : 0
    let travel = 0
    let route = null
    if (['社交', '探索', '搬屋'].includes(actionType)) {
      const fromPos = actionType === '搬屋' ? player.homePos : player.currentPos
      if (!fromPos || !placePos) {
        setActionError('未有出發地或者目的地，揀唔到路。')
        return
      }
      setBusy(true)
      try {
        route = await routeBetween(fromPos, placePos)
      } catch { route = null }
      if (!route) {
        setBusy(false)
        setActionError('搵唔到去嗰度嘅路，冇扣精神。換個地點再試。')
        return
      }
      travel = transportCost(player, route.totalDist)
      cost = actionType === '搬屋' ? travel * 5 : cost + travel
    }
    if (spiritOf(player) < cost) {
      setBusy(false)
      setActionError(`精神唔夠（需要 ${cost}，你得返 ${spiritOf(player)}）。瞓一覺聽日會恢復。`)
      return
    }
    if (['社交', '探索'].includes(actionType)) {
      await playTravel(route, travel)
      setBusy(false)
    }
    if (actionType === '搬屋') setBusy(false)
    if (actionType === '搵工' && officePos && player.currentPos) {
      let jobRoute = shownRoute && !shownRoute.loading && !shownRoute.error
        ? shownRoute : null
      if (!jobRoute) {
        setBusy(true)
        try { jobRoute = await routeBetween(player.currentPos, officePos) } catch { jobRoute = null }
      }
      if (jobRoute) {
        setBusy(true)
        await playTravel(jobRoute, transportCost(player, jobRoute.totalDist))
      }
      setBusy(false)
    }
    const now = new Date()
    let text = actionText.trim()
    let jobUpdate = {}
    if (actionType === '搵工') {
      const detected = jobChoice === 'saltfarm' ? 'saltfarm'
        : /劉氏|劉家|西貢|將軍澳/.test(jobOther) ? 'lau'
        : /邵氏|邵家|港島|中環/.test(jobOther) ? 'shiu'
        : /胡氏|黃大仙/.test(jobOther) ? 'wut'
        : /張氏|深水埗|油尖旺/.test(jobOther) ? 'cheung'
        : /Melexia|尖沙咀/i.test(jobOther) ? 'melexia' : 'other'
      const label = jobChoice === 'saltfarm' ? '官堂鹽地'
        : `${jobOther.trim() || '其他'}${place ? `（${place}）` : ''}`
      if (jobChoice === 'saltfarm') {
        jobUpdate = { currentPos: officePos || player.currentPos }
        text = text || `我決定去${label}做嘢。`
      } else {
        jobUpdate = { currentPos: officePos || player.currentPos }
        text = text || `我想去${label}搵工，等 GM 畀我揀。`
      }
    }
    const budgetSpent = ['社交', '探索'].includes(actionType)
      ? Math.min(budget, budgetCap(player, state.chats, state.feed)) : 0
    if (['社交', '探索'].includes(actionType)) {
      text += `（路程 ${routeKm(route.totalDist)}，交通精神 -${travel}，合共 -${cost}，預算金額 $${budgetSpent}）`
    }
    if (actionType === '搬屋') {
      text = text || `我搬咗去${place}住。`
      text += `（舊屋新屋來回搬 5 次，單程 ${routeKm(route.totalDist)}，精神 -${cost}）`
    }
    const ACTION_SKILLS = {
      '社交': '洞悉 Insight', '探索': '察覺 Perception',
    }
    const skillName = actionType === '搵工'
      ? (jobChoice === 'saltfarm' ? '遊說 Persuasion' : '察覺 Perception')
      : ACTION_SKILLS[actionType]
    const skillAbility = skillName
      ? SKILLS.find(([n]) => n === skillName)[1] : null
    const roll = 1 + Math.floor(Math.random() * 20)
    const bonus = skillAbility
      ? modifier(player.stats[skillAbility])
        + (player.proficient?.includes(skillName) ? 2 : 0)
      : 0
    const entryPlace = actionType === '搵工' && jobChoice !== 'saltfarm' && officePos
      ? `${place || nearestPlaceName(officePos)} (${officePos.lat.toFixed(5)}, ${officePos.lng.toFixed(5)})`
      : place
    const entry = {
      id: `a-${now.getTime()}`, author: player.name, type: actionType, category: 'green', sub: actionType,
      place: entryPlace, contact, text,
      dice: { roll, skill: skillName || null, bonus, total: roll + bonus },
      budget: ['社交', '探索'].includes(actionType) ? budgetSpent : null,
      pendingDm: ['社交', '探索'].includes(actionType)
        || (actionType === '搵工' && jobChoice !== 'saltfarm'),
      broughtItems: ['社交', '探索'].includes(actionType)
        ? (player.inventory || []).filter((i) => i.place === 'self')
          .map((i) => ({ id: i.id, name: i.name, weight: i.weight }))
        : [],
      at: `${formatDate(today)} ${now.toTimeString().slice(0, 5)}`,
    }
    const posUpdate = ['社交', '探索'].includes(actionType) && placePos
      ? { currentPos: placePos }
      : actionType === '搬屋' && placePos
        ? { home: place, homePos: placePos, currentPos: placePos } : {}
    const talkUpdate = actionType === '對話'
      ? { talkTradeDate: todayStr, talkTradeCount: talkTradeCount + 1 } : {}
    const chatMessage = actionType === '對話' && contact ? {
      messageId: entry.id,
      chatId: `private:${[player.name, contact].sort().join('|')}`,
      groupName: '', allMembers: [player.name, contact],
      currentMembers: [player.name, contact],
      speaker: player.name, message: text, respondTo: '', time: entry.at,
    } : null
    const ahGoText = actionType === '搵工' && jobChoice === 'saltfarm' ? (
      roll + bonus >= 15
        ? `阿高望住${player.name}，點咗兩下頭：「講嘢有條理，手腳又乾淨。鹽地而家正缺人，你聽日就嚟開工啦。人工唔高，但三餐有著落，唔會畀人恰。」佢喺簿上面寫低${player.name}個名，字寫得好端正。`
        : roll + bonus >= 8
          ? `阿高打量咗${player.name}一陣，搲吓頭：「嗯……都唔係唔得。鹽地唔養閒人，不過你肯做，我就肯收。聽日嚟開工，先試吓曬鹽，唔啱先再算。」佢喺簿上面寫低${player.name}個名。`
          : `阿高聽到一半已經皺晒眉，差啲想趕${player.name}走。最後佢嘆咗口氣：「唉，寒港而家咁嘅環境，邊個都唔易。鹽地仲有位，你聽日嚟開工啦——不過我講明，唔好偷懶，我隻眼會望住你。」佢勉勉強強喺簿上面寫低${player.name}個名。`
    ) : null
    if (ahGoText) entry.text = `${entry.text}\n----\n${ahGoText}`
    const logStamp = `${formatDate(today)} ${now.toTimeString().slice(0, 5)}`
    setState((s) => ({
      ...s,
      chats: chatMessage ? [...(s.chats || []), chatMessage] : (s.chats || []),
      player: { ...s.player, ...jobUpdate, ...posUpdate, ...talkUpdate,
        money: (s.player.money || 0) - budgetSpent,
        jobLog: jobUpdate.jobLabel && jobUpdate.jobLabel !== s.player.jobLabel
          ? [...(s.player.jobLog || []),
            { text: s.player.jobLabel || '（未有工作）', at: logStamp }]
          : s.player.jobLog,
        homeLog: posUpdate.home && posUpdate.home !== s.player.home
          ? [...(s.player.homeLog || []),
            { text: s.player.home || '（未填）', at: logStamp }]
          : s.player.homeLog,
        spirit: spiritOf(s.player) - cost, spiritMax: spiritMax(s.player), stamina: undefined },
      feed: [entry, ...s.feed.map((f) => (
        actionType === '對話' && isPendingReply(f, s.player.name)
          && f.type === actionType && (f.author === contact || f.contact === contact)
          ? { ...f, replied: true } : f
      ))],
    }))
    setActionText('')
    setBudget(0)
  }
  function submitChat() {
    const type = '對話'
    if (napping) { setActionError('休息緊，瞓醒先可以做嘢。'); return }
    const sel = contacts.find((c) => c.name === chatSel?.name)
    if (chatSel && sel && !sel.active) {
      setActionError('呢個對話唔再活躍，唔可以對話。')
      return
    }
    if (chatSel && awaitingReplyFrom(state.chats, state.feed, player.name, chatSel.name)) {
      setActionError(`等緊${chatSel.name}回覆，佢回覆之後先可以再同佢對話。`)
      return
    }
    const baseText = chatText.trim()
    if (!baseText || !chatSel) return
    const lockedIds = tradeLockedIds(player, state.chats, state.feed)
    const offeredIds = tradeItemIds.filter((id) => !lockedIds.includes(id))
    const tradeNames = (player.inventory || [])
      .filter((i) => offeredIds.includes(i.id)).map((i) => i.name)
    const offerMoney = Math.min(tradeMoney, Math.max(0, (player.money || 0) - tradeLockedMoney(player, state.chats, state.feed)))
    let text = baseText
    if (tradeNames.length) text += `\n交易物品：${tradeNames.join('、')}`
    if (offerMoney > 0) text += `\n交易金額：$${offerMoney}`
    const diceRoll = 1 + Math.floor(Math.random() * 20)
    const diceBonus = modifier(player.stats?.CHA ?? 10)
      + (player.proficient?.includes('遊說 Persuasion') ? 2 : 0)
    const dice = { roll: diceRoll, skill: '遊說 Persuasion', bonus: diceBonus,
      total: diceRoll + diceBonus }
    text += `\n（遊說 Persuasion 🎲 d20 = ${diceRoll} (${fmtMod(diceBonus)}) = ${dice.total}）`
    const todayStr = formatDate(today)
    const count = player.talkTradeDate === todayStr ? (player.talkTradeCount || 0) : 0
    if (count >= 3) { setActionError('今日對話已經用晒 3 次，聽日再嚟。'); return }
    const cost = actionCost(player, type)
    if (spiritOf(player) < cost) {
      setActionError(`精神唔夠（需要 ${cost}，你得返 ${spiritOf(player)}）。瞓一覺聽日會恢復。`)
      return
    }
    const now = new Date()
    const at = `${todayStr} ${now.toTimeString().slice(0, 5)}`
    const isGroup = chatSel.kind === 'group'
    const entry = {
      id: `a-${now.getTime()}`, author: player.name, type, category: 'green', sub: type,
      place: isGroup ? chatSel.name : '', contact: isGroup ? '' : chatSel.name,
      groupName: isGroup ? chatSel.name : '', text, dice, at,
      trade: (offeredIds.length || offerMoney > 0) ? {
        items: (player.inventory || []).filter((i) => offeredIds.includes(i.id))
          .map((i) => ({ id: i.id, name: i.name })),
        money: offerMoney, contact: chatSel.name, status: 'pending',
      } : null,
    }
    const chatMessage = {
      messageId: entry.id,
      chatId: isGroup ? `group:${chatSel.name}` : `private:${[player.name, chatSel.name].sort().join('|')}`,
      groupName: isGroup ? chatSel.name : '',
      allMembers: isGroup ? [player.name] : [player.name, chatSel.name],
      currentMembers: isGroup ? [player.name] : [player.name, chatSel.name],
      speaker: player.name, message: text, respondTo: '', time: at,
    }
    setState((st) => ({
      ...st,
      chats: [...(st.chats || []), chatMessage],
      player: { ...st.player, talkTradeDate: todayStr, talkTradeCount: count + 1,
        tradeLockedItems: [
          ...(st.player.tradeLockedItems || []).filter((t) => t
            && awaitingReplyFrom(st.chats, st.feed, st.player.name, t.contact)
            && !offeredIds.includes(t.id)),
          ...offeredIds.map((id) => ({ id, contact: chatSel.name })),
        ],
        tradeLockedMoney: [
          ...(st.player.tradeLockedMoney || []).filter((t) => t
            && awaitingReplyFrom(st.chats, st.feed, st.player.name, t.contact)),
          ...(offerMoney > 0 ? [{ amount: offerMoney, contact: chatSel.name }] : []),
        ],
        spirit: spiritOf(st.player) - cost, spiritMax: spiritMax(st.player), stamina: undefined },
      feed: [entry, ...st.feed.map((f) => (
        isPendingReply(f, st.player.name) && f.type === type
          && (f.author === chatSel.name || f.contact === chatSel.name)
          ? { ...f, replied: true } : f
      ))],
    }))
    setChatText('')
    setTradeItemIds([])
    setTradeOpen(false)
    setTradeMoney(0)
    setConfirmChat(null)
    setActionError('')
  }
  function cancelTrade() {
    if (!chatSel) return
    setState((st) => ({
      ...st,
      player: { ...st.player,
        tradeLockedItems: (st.player.tradeLockedItems || [])
          .filter((t) => !(t && t.contact === chatSel.name)),
        tradeLockedMoney: (st.player.tradeLockedMoney || [])
          .filter((t) => !(t && t.contact === chatSel.name)),
      },
    }))
    setShowCancelTrade(false)
  }
  async function resolveCounter(counter, decision) {
    if (!state.session) return
    try {
      const data = await api({ action: 'resolve_counter',
        name: state.session.name, pin: state.session.pin,
        counterId: counter.id, decision })
      if (!data.ok) { setActionError(data.error || '反交易處理失敗'); return }
      setActionError('')
      const merged = mergeFeed(stateRef.current.feed, data.feed)
      const mergedChats = mergeChats(stateRef.current.chats, data.chats)
      const nextPlayer = { ...stateRef.current.player,
        money: data.playerState.money,
        inventory: (data.playerState.inventory || []).map((it, i) => normalizeItem(it, i)),
        tradeLockedItems: data.playerState.tradeLockedItems || [],
        tradeLockedMoney: data.playerState.tradeLockedMoney || [],
        pendingCounters: data.playerState.pendingCounters || [] }
      lastSyncedRef.current = snapshotOf(nextPlayer, merged, mergedChats)
      setState((st) => ({ ...st, player: nextPlayer, feed: merged,
        chats: mergedChats,
        session: { ...st.session, version: data.stateVersion } }))
    } catch { setActionError('連唔到後端，反交易未處理。') }
  }
  function updateField(field) {
    if (field === 'name' && !editText.trim()) return
    const now = new Date()
    const stamp = `${formatDate(today)} ${now.toTimeString().slice(0, 5)}`
    setState((s) => {
      const p = { ...s.player }
      if (['goal', 'lifeEvents', 'name', 'skills'].includes(field)) {
        const logKey = `${field}Log`
        p[logKey] = [...(p[logKey] || []), { text: p[field], at: p[`${field}UpdatedAt`] || '登記時' }]
      }
      p[field] = editText.trim()
      p[`${field}UpdatedAt`] = stamp
      p[`${field}UpdatedTs`] = now.getTime()
      return { ...s, player: p }
    })
    setEditField(null)
  }
  function canUpdateWeekly(field) {
    const ts = player[`${field}UpdatedTs`]
    if (!ts) return true
    return Date.now() - ts >= 7 * 24 * 3600 * 1000
  }


  if (!player) {
    return (
      <div className="page login-page">
        <header className="hero">
          <p className="hero-kicker">#817 寒港 · 官堂</p>
          <h1>寒港官堂鹽地</h1>
          <p className="hero-sub">
            一個為期至少五年、實時進行嘅文字角色扮演遊戲。
            <br />
            今日係 {formatDate(today)}（現實時間減五年）。
          </p>
          <p className="hero-note">
            寒港比你認識嘅香港落後好多。好多人捱餓，黑幫、打劫、販毒、詐騙周圍都係。
            官堂鹽地今日開工——你嚟呢度做嘢，故事由呢度開始。
          </p>
        </header>

        <div className="card form">
          <div className="tabs auth-tabs">
            <button type="button" className={authTab === 'login' ? 'tab active' : 'tab'}
              onClick={() => setAuthTab('login')}>登入 Login</button>
            <button type="button" className={authTab === 'register' ? 'tab active' : 'tab'}
              onClick={() => setAuthTab('register')}>登記 Register</button>
          </div>

          {authTab === 'login' ? (
            <form className="auth-form" onSubmit={login}>
              <label>
                真名
                <input value={loginForm.name} required placeholder="你登記時填嘅真名"
                  onChange={(e) => setLoginForm({ ...loginForm, name: e.target.value })} />
              </label>
              <label>
                GAME PIN
                <input value={loginForm.pin} required inputMode="numeric" placeholder="你登記時設定嘅 GAME PIN"
                  onChange={(e) => setLoginForm({ ...loginForm, pin: e.target.value })} />
              </label>
              {loginError && <p className="error">{loginError}</p>}
              <button type="submit" className="primary" disabled={authBusy}>{authBusy ? '登入緊…' : '登入鹽地'}</button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={createCharacter}>
              <label>
<span><span className="req">* </span>#817宇宙名稱</span>
                <input value={form.name} placeholder="例如：Udar"
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label>
<span><span className="req">* </span>Game Pin（切勿用真密碼）</span>
                <input value={form.pin} inputMode="numeric" placeholder="至少 4 位，切勿用真密碼"
                  onChange={(e) => setForm({ ...form, pin: e.target.value })} />
              </label>
              <label>
<span><span className="req">* </span>真名</span>
                <input value={form.realName} placeholder="例如：Ulfred"
                  onChange={(e) => setForm({ ...form, realName: e.target.value })} />
              </label>
              <label>
<span><span className="req">* </span>真男／女</span>
                <select value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="">請選擇</option>
                  <option value="男">男</option>
                  <option value="女">女</option>
                </select>
              </label>
              <label>
                邊個帶你入鹽地
                <input value={form.referredBy} placeholder="例如：Terence、BBQ 個 frd"
                  onChange={(e) => setForm({ ...form, referredBy: e.target.value })} />
              </label>
              <label>
                點解當初會入鹽地
                <input value={form.whyJoined} placeholder="例如：有班一齊玩血染嘅人"
                  onChange={(e) => setForm({ ...form, whyJoined: e.target.value })} />
              </label>
              <label>
                你幾時入鹽地
                <input value={form.joinedWhen} placeholder="例如：07/2026"
                  onChange={(e) => setForm({ ...form, joinedWhen: e.target.value })} />
              </label>
              <div className="form-field">
                <span><span className="req">* </span>你嘅出生日期</span>
                <div className="check-row time-row">
                  <input type="date" value={form.birthdate}
                    onChange={(e) => setForm({ ...form, birthdate: e.target.value })} />
                  <button type="button" className="ghost"
                    onClick={() => setForm({ ...form, birthdate: randomBirthdate() })}>
                    隨機生成
                  </button>
                </div>
                {form.birthdate && (
                  <p className="fineprint">
                    今日你 {ageOn(form.birthdate, new Date())} 歲，
                    喺{formatDate(today)}，你 {ageOn(form.birthdate, today)} 歲。
                  </p>
                )}
              </div>
              <div className="form-field">
                <span><span className="req">* </span>你通常幾點瞓覺、幾點起身？</span>
                <div className="check-row time-row">
                  <input type="time" value={form.sleepStart} aria-label="瞓覺時間"
                    onChange={(e) => setForm({ ...form, sleepStart: e.target.value })} />
                  <span>至</span>
                  <input type="time" value={form.sleepEnd} aria-label="起身時間"
                    onChange={(e) => setForm({ ...form, sleepEnd: e.target.value })} />
                </div>
                <p className="fineprint">
                  瞓覺要喺晚上 8:00 至凌晨 2:30 之間開始，起身要喺朝早 5:30 至中午 12:00 之間。
                  每瞓 6 分鐘恢復 1 精神，最多恢復 75。
                  {sleepTimeError(form.sleepStart, form.sleepEnd)
                    ? sleepTimeError(form.sleepStart, form.sleepEnd)
                    : `你會恢復 ${sleepRecovery(form.sleepStart, form.sleepEnd)} 精神。`}
                </p>
              </div>
              <div className="form-field">
                <span><span className="req">* </span>你喺{formatDate(today)}住邊度？撳地圖揀你屋企</span>
                <HomeMap homePos={homePos} onPick={setHomePos} />
              </div>
              <label>
                你有啲咩興趣喜好／生活技能？
                <textarea value={form.skills} rows={2}
                  placeholder="例如：計數、玩電腦、玩血染、諗 game idea、踩單車、試新嘢"
                  onChange={(e) => setForm({ ...form, skills: e.target.value })} />
              </label>
              <label>
                你喺{formatDate(today)}有啲咩人生目標？有冇話想嚟鹽地做咩？想達到咩理想？
                <textarea value={form.goal} rows={2}
                  placeholder="例如：我想世界和平／我想做獨權者／我想同 XX 結婚／我想好有錢"
                  onChange={(e) => setForm({ ...form, goal: e.target.value })} />
              </label>
              <label>
                你喺{formatDate(today)}之前有冇發生咩人生大事？
                <textarea value={form.lifeEvents} rows={3}
                  placeholder="例如：我 2021 年尾洗禮，2022 年頭畀女神拒絕 + 第五波搞到我好抑鬱，有一次我買咗包煙，爭啲做錯決定"
                  onChange={(e) => setForm({ ...form, lifeEvents: e.target.value })} />
              </label>
              <label>
                有冇咩話題唔好掂？
                <input value={form.offLimits} placeholder="留空即係冇"
                  onChange={(e) => setForm({ ...form, offLimits: e.target.value })} />
              </label>
              <div className="secrecy-note">
                <p>
                  你寫嘅一切，只會係你同 GM 之間嘅秘密，並且會影響劇情。
                  其他玩家唔會直接知道，但佢哋可以觀察劇情再作推測。
                  例如：如果你設定目標係同 XX 結婚，一個叫 XX 嘅 NPC
                  就會更常接近你嘅角色，其他人可能會留意到呢個現象，從而推測你寫咗啲乜。
                </p>
                <p>
                  你隨時可以喺 WhatsApp 通知我更改。如果你介意，可以將上面留空，
                  我會（喺 AI 協助下）按我對你嘅認識，生成你嘅遊戲數值。
                </p>
              </div>
              {loginError && <p className="error">{loginError}</p>}
              <button type="submit" className="primary" disabled={authBusy}>{authBusy ? '登記緊…' : '登記，開工'}</button>
              <p className="fineprint">
                資料會存喺後端，換機用返名稱同 GAME PIN 登入就得。
              </p>
            </form>
          )}
        </div>
        {validationMissing && (
          <div className="modal-backdrop" onClick={() => setValidationMissing(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h3>⚠️ 未填齊必填資料</h3>
              <p>以下資料必須填寫先可以登記：</p>
              <ul>
                {validationMissing.map((m) => <li key={m}>{m}</li>)}
              </ul>
              <div className="modal-actions">
                <button type="button" className="primary"
                  onClick={() => setValidationMissing(null)}>知道</button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }
  const SALARIES = { saltfarm: 30, shiu: 80, lau: 70, wut: 60, cheung: 70, melexia: 100, other: 40 }
  async function goHomeForNap() {
    if (busy || napping || atHome || !player.homePos) return
    setBusy(true)
    let route = null
    try { route = await routeBetween(player.currentPos, player.homePos) } catch { route = null }
    setBusy(false)
    if (!route) { setActionError('搵唔到返屋企嘅路，冇扣精神。'); return }
    route = { ...route, travel: transportCost(player, route.totalDist) }
    if (spiritOf(player) < route.travel) {
      setActionError(`精神唔夠返屋企（交通 ${route.travel}，你得返 ${spiritOf(player)}）。`)
      return
    }
    setActionError('')
    setBusy(true)
    await playTravel(route, route.travel)
    setBusy(false)
    const now = new Date()
    const entry = {
      id: `c-${now.getTime()}`, author: player.name, type: '交通', category: 'green', sub: '休息',
      place: player.home || '', contact: '',
      text: `我返到屋企。（路程 ${routeKm(route.totalDist)}，交通精神 -${route.travel}）`,
      at: `${formatDate(today)} ${now.toTimeString().slice(0, 5)}`, dice: null,
    }
    setState((st) => ({ ...st,
      player: { ...st.player, currentPos: st.player.homePos,
        spirit: spiritOf(st.player) - route.travel,
        spiritMax: spiritMax(st.player), stamina: undefined },
      feed: [entry, ...st.feed] }))
  }
  function startNap(minutes = napMinutes) {
    if (napping || !atHome) return
    const now = new Date()
    const todayStr = formatDate(today)
    if (player.lastNapDate === todayStr) {
      setActionError('今日已經休息過，聽日先可以再休息。'); return
    }
    const deadline = napDeadline(player, now)
    const maxMinutes = Math.floor((deadline - now) / 60000)
    if (minutes < 60 || minutes > maxMinutes) {
      setActionError('休息要至少 1 小時，同埋要喺夜晚瞓覺時間 2 小時之前完。')
      return
    }
    const heal = Math.min(60, Math.floor(minutes / 10))
    const until = now.getTime() + minutes * 60000
    const endTime = new Date(until).toTimeString().slice(0, 5)
    const entry = {
      id: `nap-${now.getTime()}`, author: player.name, type: '休息', category: 'green',
      sub: '休息', place: player.home || '', contact: '',
      text: `我喺屋企休息 ${Math.floor(minutes / 60)} 小時${minutes % 60 ? ` ${minutes % 60} 分鐘` : ''}，${endTime} 起身，精神恢復 ${heal}。`,
      at: `${todayStr} ${now.toTimeString().slice(0, 5)}`, dice: null,
    }
    setActionError('')
    setNowTick(Date.now())
    setState((st) => ({ ...st,
      player: { ...st.player, lastNapDate: todayStr, napUntil: until, napHeal: heal },
      feed: [entry, ...st.feed] }))
  }
  async function goToWork() {
    if (busy || napping || !player.workPos) return
    let route = shownRoute && !shownRoute.loading && !shownRoute.error ? shownRoute : null
    if (!route) {
      setBusy(true)
      try { route = await routeBetween(player.currentPos, player.workPos) } catch { route = null }
      setBusy(false)
      if (!route) { setActionError('搵唔到去工作地點嘅路，冇扣精神。'); return }
      route = { ...route, travel: transportCost(player, route.totalDist) }
    }
    const travel = route.travel
    const workCost = actionCost(player, '工作')
    if (spiritOf(player) < travel + workCost) {
      setActionError(`精神唔夠返公司開工（交通 ${travel} + 工作 ${workCost}，你得返 ${spiritOf(player)}）。瞓一覺聽日會恢復。`)
      return
    }
    setActionError('')
    setBusy(true)
    await playTravel(route, travel)
    setBusy(false)
    const now = new Date()
    const entry = {
      id: `c-${now.getTime()}`, author: player.name, type: '交通', category: 'green', sub: '工作',
      place: player.jobLabel, contact: '',
      text: travel === 0
        ? '我已經喺公司，唔使交通精神。'
        : `我返到公司。（路程 ${routeKm(route.totalDist)}，交通精神 -${travel}）`,
      at: `${formatDate(today)} ${now.toTimeString().slice(0, 5)}`, dice: null,
    }
    setState((st) => ({
      ...st,
      player: { ...st.player, currentPos: st.player.workPos,
        spirit: spiritOf(st.player) - travel,
        spiritMax: spiritMax(st.player), stamina: undefined },
      feed: [entry, ...st.feed],
    }))
    setCommuted(true)
  }
  function startWork() {
    if (busy || napping) return
    const totalCost = actionCost(player, '工作')
    if (spiritOf(player) < totalCost) {
      setActionError(`精神唔夠開工（需要 ${totalCost}，你得返 ${spiritOf(player)}）。瞓一覺聽日會恢復。`)
      return
    }
    setActionError('')
    const weathers = ['晴天', '陰天', '大風', '雨前悶熱', '毛毛雨']
    const weather = weathers[Math.floor(Math.random() * weathers.length)]
    const density = 18 + Math.floor(Math.random() * 14) // ideal 25-28
    const strangers = [
      { cues: '鞋好新，手好乾淨，入嚟先望閉路電視。', truth: 'informant', who: '線人' },
      { cues: '拎住一袋散紙，手指有鹽漬，唔敢望人。', truth: 'desperate', who: '走投無路嘅街坊' },
      { cues: '衫袖遮住紋身，講嘢帶西貢口音，企喺門口唔入。', truth: 'scout', who: '其他堂口嘅探子' },
      { cues: '熟口熟面，照舊拎住兩支啤酒，笑住打招呼。', truth: 'customer', who: '熟客' },
    ]
    const stranger = strangers[Math.floor(Math.random() * strangers.length)]
    const cargos = [
      { cues: '貨倉有木箱，標住「鹹魚」，但冇鹹魚味。', truth: 'goods', who: '走私貨' },
      { cues: '船尾坐住一個戴帽嘅女人，成程唔出聲，望住海。', truth: 'passenger', who: '偷渡客' },
      { cues: '今晚真係鹹魚，臭到阿烈都皺眉。', truth: 'fish', who: '真鹹魚' },
    ]
    const cargo = cargos[Math.floor(Math.random() * cargos.length)]
    setWorkState({ weather, density, hint: null, result: null, stranger, cargo, totalCost })
  }
  function workHint() {
    if (['shiu', 'lau', 'wut', 'cheung'].includes(player.job) && workState.stranger) {
      const roll = 1 + Math.floor(Math.random() * 20) + modifier(player.stats.WIS)
      const hints = {
        informant: '佢嘅鞋太新，唔似嚟幫襯，似嚟睇嘢。',
        desperate: '佢隻手震緊，係驚，唔係裝。',
        scout: '佢企嘅位可以睇晒成間舖，係嚟探路。',
        customer: '佢真係熟客，冇古怪。',
      }
      setWorkState({ ...workState,
        hint: roll >= 12 ? `${hints[workState.stranger.truth]}（洞悉檢定 ${roll}）`
          : `你睇唔出佢係咩人。（洞悉檢定 ${roll}）` })
      return
    }
    const roll = 1 + Math.floor(Math.random() * 20) + modifier(player.stats.WIS)
    const d = workState.density
    const hint = roll >= 12
      ? (d < 25 ? '蛋沉得低，鹵水未夠濃。' : d > 28 ? '蛋浮得太高，鹵水過濃，苦味將至。' : '蛋浮得啱啱好，鹵水正濃。')
      : '你睇唔準，蛋浮浮沉沉。'
    setWorkState({ ...workState, hint: `${hint}（察覺檢定 ${roll}）` })
  }
  function workDecide(choice) {
    const d = workState.density
    const base = SALARIES[player.job] || 40
    let pay = 0, text = ''
    if (player.job === 'saltfarm') {
      if (choice === 'harvest') {
        if (d >= 25 && d <= 28) { pay = base + 20; text = '鹵水正濃，鹽白而乾，阿高稱完點頭：「好鹽。」' }
        else if (d < 25) { pay = Math.round(base / 2); text = '收得太早，鹽未成形，產量得一半。' }
        else { pay = 10; text = '收得太遲，鹽帶苦味，阿衛話唔入得廚房，只能平賣。' }
      } else if (choice === 'wait') {
        if (workState.weather.includes('雨')) { pay = 0; text = '落雨喇，鹵水被沖淡，今日白做。' }
        else { pay = 10; text = '你決定等一日，先做雜務，人工少啲，鹵水繼續濃縮。' }
      } else { pay = 15; text = '你放水重曬，保住鹽地，今日人工照計雜務。' }
    } else if (player.job === 'lau' && ['main', 'small', 'refuse'].includes(choice)) {
      const roll = 1 + Math.floor(Math.random() * 20) + modifier(player.stats.DEX)
      const truth = workState.cargo.truth
      if (choice === 'refuse') {
        pay = 0
        text = truth === 'passenger'
          ? '你唔出船。戴帽嘅女人望咗你一眼，自己走咗。阿烈冇出聲，但記住咗。'
          : '你唔出船，今晚冇人工。阿烈望住你，冇出聲。'
      } else if (choice === 'main') {
        if (roll >= 12) { pay = base + 40; text = `大路快船，避開巡邏，貨到西貢。原來係${workState.cargo.who}。` }
        else { pay = 0; text = '大路撞正巡邏，貨要掉落海，你游水返嚟，人工冇咗。' }
      } else {
        pay = base
        text = `石澳小路，慢但安全，貨到。原來係${workState.cargo.who}。`
        if (truth === 'passenger') text += '佢落船前講咗句「唔該」，聲線好熟。'
      }
      text += `（隱匿檢定 ${roll}）`
    } else if (['shiu', 'lau', 'wut', 'cheung'].includes(player.job)
      && ['pass', 'toll', 'turn', 'follow'].includes(choice)) {
      const truth = workState.stranger.truth
      if (choice === 'pass') {
        if (truth === 'customer') { pay = base + 10; text = '熟客照舊幫襯，仲請你飲啤酒。' }
        else if (truth === 'desperate') { pay = base; text = '你放佢入嚟，佢買咗最平嘅嘢，走嗰陣同你講唔該。' }
        else if (truth === 'informant') { pay = base; text = '你放佢入嚟。佢走咗之後，你先醒起佢望閉路電視嗰下。上面會知。' }
        else { pay = base; text = '你放佢入嚟，佢睇咗一圈就走。其他堂口今晚會知你哋嘅佈置。' }
      } else if (choice === 'toll') {
        if (truth === 'desperate') { pay = base + 20; text = '你收咗佢嘅散紙。佢冇出聲，低頭走。呢筆錢好重。' }
        else if (truth === 'customer') { pay = base + 10; text = '熟客照畀，笑住話「規矩我明」。' }
        else { pay = base; text = `你收錢放行。原來佢係${workState.stranger.who}，錢買唔到安全。` }
      } else if (choice === 'turn') {
        if (truth === 'informant' || truth === 'scout') { pay = base + 20; text = `你趕走咗佢。事後證實佢係${workState.stranger.who}，上面讚你眼利。` }
        else { pay = Math.round(base / 2); text = `你趕走咗佢。原來只係${workState.stranger.who}，街坊有微言，人工扣半。` }
      } else {
        const roll = 1 + Math.floor(Math.random() * 20) + modifier(player.stats.DEX)
        if (roll >= 12) { pay = base + 30; text = `你跟到佢去邊，證實佢係${workState.stranger.who}，情報值錢。` }
        else { pay = Math.round(base / 2); text = '你跟跟下跟失咗，仲畀人發現，人工扣半。' }
        text += `（隱匿檢定 ${roll}）`
      }
    } else {
      const roll = 1 + Math.floor(Math.random() * 20) + modifier(player.stats.CON)
      if (choice === 'hard') {
        pay = roll >= 12 ? base + 30 : Math.round(base / 2)
        text = roll >= 12 ? '你搏命做，上面睇到，今日有獎金。' : '你搏命做但出錯，人工扣半。'
      } else if (choice === 'steady') { pay = base; text = '穩穩陣陣做完一日，人工照計。' }
      else { pay = Math.round(base / 2); text = '你偷懶半日，人工減半，冇人出聲——今次。' }
      text += `（體質檢定 ${roll}）`
    }
    const now = new Date()
    const entry = {
      id: `w-${now.getTime()}`, author: player.name, type: '工作', category: 'green', sub: '工作',
      place: player.jobLabel, contact: '',
      text: `${text} 今日人工：$${pay}。（工作精神 -${workState.totalCost ?? actionCost(player, '工作')}）`,
      at: `${formatDate(today)} ${now.toTimeString().slice(0, 5)}`, dice: null,
    }
    setState((st) => ({
      ...st,
      player: { ...st.player, money: st.player.money + pay,
        spirit: spiritOf(st.player) - (workState.totalCost ?? actionCost(st.player, '工作')),
        spiritMax: spiritMax(st.player), stamina: undefined,
        currentPos: st.player.workPos || st.player.currentPos,
        lastWorkDate: formatDate(today) },
      feed: [entry, ...st.feed],
    }))
    setWorkState({ ...workState, result: { pay, text } })
  }

  const chatLog = ((state.chats && state.chats.length)
    ? state.chats.map((c) => ({
      id: c.messageId, author: c.speaker, type: '對話', text: c.message,
      at: c.time, createdAt: c.createdAt, groupName: c.groupName,
      contact: c.groupName ? '' : (c.allMembers || []).find((m) => m !== player.name) || '',
    }))
    : state.feed.filter((f) => f.type === '對話' || f.type === '交易'))
    .sort((a, b) => feedTimeValue(a.at) - feedTimeValue(b.at)
      || String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
      || String(a.id).localeCompare(String(b.id)))
  const pendingReplies = state.feed
    .filter((f) => isPendingReply(f, player.name, player.confirmedEntryIds))
    .sort((a, b) => feedTimeValue(b.at) - feedTimeValue(a.at))
  function isPendingDm(f) {
    if (f.dmReply && (player.dmChoices || {})[f.id]?.confirmed) return false
    if (f.dmReply && (player.dmChoices || {})[f.id]) return true
    if (f.dmReply && !(player.dmChoices || {})[f.id]) return true
    if (f.dmResolved) return false
    if (f.pendingDm) return true
    if (['社交', '探索'].includes(f.type)) return true
    return f.type === '搵工' && !(f.text || '').includes('官堂鹽地')
  }
  function mergeJobCards(cards) {
    const merged = []
    const byKey = {}
    cards.forEach((f) => {
      const jobs = f.dmReply && (f.dmReply.jobs
        || (f.dmReply.jobOffer ? [f.dmReply] : null))
      if (!jobs) { merged.push(f); return }
      const key = [f.author, f.at, f.text].join('|')
      if (!byKey[key]) {
        byKey[key] = { ...f, dmReply: { jobs: [...jobs] } }
        merged.push(byKey[key])
      } else {
        byKey[key].dmReply.jobs.push(...jobs)
      }
    })
    return merged
  }
  const dmActionCards = mergeJobCards(state.feed
    .filter((f) => f.author === player.name && f.dmReply
      && !(player.dmChoices || {})[f.id]?.confirmed)
    .sort((a, b) => feedTimeValue(b.at) - feedTimeValue(a.at)))
  const pendingDmActions = state.feed
    .filter((f) => f.author === player.name && !f.dmReply && isPendingDm(f))
    .sort((a, b) => feedTimeValue(b.at) - feedTimeValue(a.at))
  const actionBadge = pendingReplies.length + dmActionCards.length
  const unreadChats = (state.chats || []).filter((c) => c.speaker !== player.name
    && !(player.readChatIds || []).includes(c.messageId)).length
  function outcomeOf(f, choice) {
    if (!choice || choice.choice !== 'action') return null
    return choice.success ? f.dmReply.successOutcome : f.dmReply.failOutcome
  }
  function applyOutcome(playerState, outcome, entryId) {
    if (!outcome) return {}
    let finalMoney = Number(outcome.money) || 0
    const lostNames = []
    const fallbackNames = []
    let inventory = [...(playerState.inventory || [])]
    ;(outcome.loseItems || []).forEach((lose) => {
      let idx = lose.id ? inventory.findIndex((i) => i.id === lose.id) : -1
      if (idx < 0) idx = inventory.findIndex((i) => i.name === lose.name)
      if (idx >= 0) { inventory.splice(idx, 1); lostNames.push(lose.name) }
      else {
        finalMoney -= Math.abs(Number(lose.fallback) || 0)
        fallbackNames.push(lose.name)
      }
    })
    const money = (playerState.money || 0) + finalMoney
    ;(outcome.gainItems || []).forEach((gain, i) => {
      inventory.push({ id: `dm-${entryId}-${i}-${gain.name}`,
        name: gain.name, weight: Number(gain.weight) || 1, place: 'self' })
    })
    return { money, inventory,
      appliedOutcome: { finalMoney, lostNames, fallbackNames } }
  }
  function outcomeLines(outcome, applied) {
    if (!outcome) return null
    const lines = []
    if (applied && (applied.fallbackNames || []).length) {
      lines.push(`金額：${applied.finalMoney > 0 ? '+' : ''}$${applied.finalMoney}`)
      ;(applied.lostNames || []).forEach((n) => lines.push(`失去：${n}`))
    } else {
      if (Number(outcome.money)) {
        lines.push(`金錢 ${Number(outcome.money) > 0 ? '+' : ''}$${Number(outcome.money)}`)
      }
      ;(outcome.loseItems || []).forEach((i) => lines.push(applied
        ? `失去：${i.name}`
        : `失去：${i.name}${Number(i.fallback) ? `（冇咗就扣 $${Math.abs(Number(i.fallback))}）` : ''}`))
    }
    ;(outcome.gainItems || []).forEach((i) => lines.push(`得到：${i.name}`))
    return lines.length
      ? lines.map((line, i) => <p key={i} className="fineprint">{line}</p>)
      : null
  }
  function chooseDm(f, choice, job, jobIndex) {
    const reply = job || f.dmReply
    let result = { choice, jobIndex }
    if (choice === 'action') {
      const skill = SKILLS.find(([n]) => n === reply.skill)
      const bonus = skill
        ? modifier(player.stats[skill[1]])
          + (player.proficient?.includes(reply.skill) ? 2 : 0)
        : 0
      const roll = 1 + Math.floor(Math.random() * 20)
      result = { choice, jobIndex, roll, bonus, total: roll + bonus,
        success: roll + bonus >= reply.threshold }
    }
    setState((s) => ({
      ...s,
      player: { ...s.player,
        dmChoices: { ...(s.player.dmChoices || {}), [f.id]: result } },
    }))
  }
  function entryBody(f, showStatus) {
    const parts = String(f.text || '').split('\n----\n')
    return (<>
      <p>{parts[0]}</p>
      {f.dice && (
        <p className="fineprint">
          {f.dmReply ? `（${f.type}）` : ''}🎲 d20 = {f.dice.roll}
          {f.dice.skill ? `（${f.dice.skill} ${fmtMod(f.dice.bonus)}）` : ''}
          {' '}= <strong>{f.dice.total}</strong>
          {f.dice.roll === 20 ? '（大成功！）' : f.dice.roll === 1 ? '（大失敗…）' : ''}
        </p>
      )}
      {f.dmReply && (() => {
        const choice = (player.dmChoices || {})[f.id]
        const jobs = f.dmReply.jobs
          || (f.dmReply.jobOffer ? [f.dmReply] : null)
        if (jobs) {
          const chosenJob = choice && choice.jobIndex != null
            ? jobs[choice.jobIndex] : null
          return (<>
            {jobs.map((job, jobIndex) => (<div key={jobIndex}>
              <div className="entry-divider" />
              <JobLine job={job} player={player} routeBetween={routeBetween} />
              <p>{job.jobOffer.description}</p>
              {!choice && f.author === player.name && (
                <div className="dm-choice-row">
                  <button type="button" className="primary"
                    onClick={() => setPendingJobConfirm({ entryId: f.id, jobIndex })}>
                    {job.action}（{job.skill} {job.threshold}）
                  </button>
                </div>
              )}
            </div>))}
            {jobs.some((job) => job.jobOffer.workPos) && (
              <PinMap readOnly hideLabel
                extraPins={jobs.filter((job) => job.jobOffer.workPos)
                  .map((job) => ({ pos: job.jobOffer.workPos,
                    label: job.jobOffer.job || job.jobOffer.place }))} />
            )}
            {!choice && f.author === player.name && (
              <div className="dm-choice-row">
                <button type="button" className="primary"
                  onClick={() => setPendingJobConfirm({ entryId: f.id, leave: true })}>
                  唔見工
                </button>
              </div>
            )}
            {pendingJobConfirm && pendingJobConfirm.entryId === f.id
              && (pendingJobConfirm.leave || jobs[pendingJobConfirm.jobIndex]) && (
              <div className="modal-backdrop"
                onClick={() => setPendingJobConfirm(null)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <p>{pendingJobConfirm.leave
                    ? '確認唔見工嗎？'
                    : `確認見${jobs[pendingJobConfirm.jobIndex].jobOffer.place}嗎？你每次搵工只可以見一份工。`}</p>
                  <div className="modal-actions">
                    <button type="button" className="ghost"
                      onClick={() => setPendingJobConfirm(null)}>取消</button>
                    <button type="button" className="primary"
                      onClick={() => {
                        const pending = pendingJobConfirm
                        setPendingJobConfirm(null)
                        if (pending.leave) {
                          setState((st) => ({ ...st, player: { ...st.player,
                            dmChoices: { ...(st.player.dmChoices || {}),
                              [f.id]: { choice: 'leave', confirmed: true } } } }))
                        } else {
                          chooseDm(f, 'action', jobs[pending.jobIndex],
                            pending.jobIndex)
                        }
                      }}>確認</button>
                  </div>
                </div>
              </div>
            )}
            {choice && choice.choice === 'leave' && (<>
              <div className="entry-divider" />
              <p>你唔見工。</p>
            </>)}
            {choice && chosenJob && (<>
              <div className="entry-divider" />
              <p>你見{chosenJob.jobOffer.place}嗎？</p>
              <p className="fineprint">
                （見工）🎲 d20 = {choice.roll}（{chosenJob.skill} {fmtMod(choice.bonus)}）
                {' '}= <strong>{choice.total}</strong>
                {choice.roll === 20 ? '（大成功！）' : choice.roll === 1 ? '（大失敗…）' : ''}
              </p>
              <p>{choice.success ? chosenJob.success : chosenJob.fail}</p>
              {!choice.confirmed && f.author === player.name && (
                <div className="confirm-row">
                  <button type="button" className="primary"
                    onClick={() => setState((st) => ({ ...st, player: { ...st.player,
                      ...(choice.success ? {
                        job: 'other', jobLabel: chosenJob.jobOffer.place,
                        workPos: chosenJob.jobOffer.workPos || st.player.workPos,
                        jobLog: chosenJob.jobOffer.place !== st.player.jobLabel
                          ? [...(st.player.jobLog || []),
                            { text: st.player.jobLabel || '（未有工作）',
                              at: `${formatDate(today)} ${new Date().toTimeString().slice(0, 5)}` }]
                          : st.player.jobLog,
                      } : {}),
                      dmChoices: { ...(st.player.dmChoices || {}),
                        ...(choice.success ? Object.fromEntries(st.feed
                          .filter((x) => x.id !== f.id && x.author === st.player.name
                            && x.dmReply && (x.dmReply.jobs || x.dmReply.jobOffer)
                            && !(st.player.dmChoices || {})[x.id]?.confirmed)
                          .map((x) => [x.id,
                            { choice: 'leave', confirmed: true }])) : {}),
                        [f.id]: { ...choice, confirmed: true } } } }))}>確認</button>
                </div>
              )}
            </>)}
          </>)
        }
        const isEvent = !!f.dmReply.event
        const eventAck = isEvent && f.dmReply.mode !== 3
        return (<>
          <div className="entry-divider" />
          <p>{f.dmReply.main}</p>
          {eventAck && f.dmReply.mode === 2
            && outcomeLines(f.dmReply.outcome, f.dmReply.applied)}
          {!choice && f.author === player.name && (
            <div className="dm-choice-row">
              {eventAck ? (
                <button type="button" className="primary"
                  onClick={() => chooseDm(f, 'ack')}>
                  確認
                </button>
              ) : (<>
                <button type="button" className="primary"
                  onClick={() => chooseDm(f, 'action')}>
                  {f.dmReply.action}（{f.dmReply.skill} {f.dmReply.threshold}）
                </button>
                {!isEvent && (
                  <button type="button" className="primary"
                    onClick={() => chooseDm(f, 'leave')}>
                    離開
                  </button>
                )}
              </>)}
            </div>
          )}
          {choice && (<>
            {choice.choice === 'ack'
              ? (<>
                  <div className="entry-divider" />
                  <p>你確認咗。</p>
                </>)
              : choice.choice === 'leave'
              ? (<>
                  <div className="entry-divider" />
                  <p>你離開咗。</p>
                </>)
              : (<>
                  <p className="fineprint">
                    （{f.dmReply.action}）🎲 d20 = {choice.roll}（{f.dmReply.skill} {fmtMod(choice.bonus)}）
                    {' '}= <strong>{choice.total}</strong>
                    {choice.roll === 20 ? '（大成功！）' : choice.roll === 1 ? '（大失敗…）' : ''}
                  </p>
                  <div className="entry-divider" />
                  <p>{choice.success ? f.dmReply.success : f.dmReply.fail}</p>
                  {outcomeLines(outcomeOf(f, choice), choice.appliedOutcome)}
                </>)}
            {!choice.confirmed && f.author === player.name && (
              <div className="confirm-row">
                <button type="button" className="primary"
                  onClick={() => {
                    setState((st) => {
                      const applied = applyOutcome(
                        st.player, outcomeOf(f, choice), f.id)
                      return { ...st, player: { ...st.player, ...applied,
                        dmChoices: { ...(st.player.dmChoices || {}),
                          [f.id]: { ...choice, confirmed: true,
                            appliedOutcome: applied.appliedOutcome } } } }
                    })
                    setTimeout(doSave, 50)
                  }}>確認</button>
              </div>
            )}
          </>)}
        </>)
      })()}
      {parts.length > 1 && (<>
        <div className="entry-divider" />
        <p>{parts.slice(1).join('\n----\n')}</p>
        <div className="entry-divider" />
        {showStatus && (
          <p className="fineprint">{(player.rejectedEntryIds || []).includes(f.id)
            ? '玩家已拒絕'
            : (player.confirmedEntryIds || []).includes(f.id)
              ? '玩家已確認'
              : '（等待玩家選擇）'}</p>
        )}
      </>)}
    </>)
  }
  function confirmEntry(f) {
    const now = new Date()
    setState((s) => ({
      ...s,
      player: { ...s.player, job: 'saltfarm', jobLabel: '官堂鹽地', everSaltfarm: true,
        workPos: { lat: 22.312, lng: 114.226 },
        jobLog: s.player.jobLabel && s.player.jobLabel !== '官堂鹽地'
          ? [...(s.player.jobLog || []),
            { text: s.player.jobLabel,
              at: `${formatDate(today)} ${now.toTimeString().slice(0, 5)}` }]
          : s.player.jobLog,
        confirmedEntryIds: [...(s.player.confirmedEntryIds || []), f.id] },
      feed: s.feed.map((x) => (x.id === f.id ? { ...x, replied: true } : x)),
    }))
    setActionType('工作')
  }
  function rejectEntry(f) {
    setState((s) => ({
      ...s,
      player: { ...s.player,
        saltfarmCooldownUntil: Date.now() + 2 * 24 * 3600 * 1000,
        rejectedEntryIds: [...(s.player.rejectedEntryIds || []), f.id],
        confirmedEntryIds: [...(s.player.confirmedEntryIds || []), f.id] },
      feed: s.feed.map((x) => (x.id === f.id ? { ...x, replied: true } : x)),
    }))
  }
  function feedCard(f) {
    const cat = FEED_CATEGORIES.find((c) => c.key === feedCategory(f))
    const pending = isPendingDm(f)
    return (
      <article key={f.id} className="card feed-item"
        style={{ borderLeft: `4px solid ${cat.color}` }}>
        <header>
          <strong>{pending ? '⏳' : '✅'} {f.author}</strong>
          <span><span className="cat-dot" style={{ background: cat.color }} />
            {cat.label}{feedCategory(f) === 'green' && feedSub(f) ? ` · ${feedSub(f)}` : ''}
            {f.place ? ` · ${f.place}` : ''}
            {f.contact ? ` · 同${f.contact}` : ''} · {displayTime(f.at)}</span>
        </header>
        {entryBody(f, true)}
        {pending && !f.dmReply && <p className="pending-dm">待DM裁決</p>}
      </article>
    )
  }

  function replyTo(f) {
    setActionType('對話')
    setContact(f.contact || f.author || '')
    document.querySelector('.action-card')?.scrollIntoView({ behavior: 'smooth' })
  }

  function answerJobOffer(f, accept) {
    if (napping) return
    const now = new Date()
    const label = f.jobLabel || f.author || '新工作'
    const entry = {
      id: `a-${now.getTime()}`, author: player.name, type: '搵工', category: 'green', sub: '搵工',
      text: accept ? `我接受咗${label}嘅工作邀請。` : `我拒絕咗${label}嘅工作邀請。`,
      at: `${formatDate(today)} ${now.toTimeString().slice(0, 5)}`, dice: null,
    }
    setState((s) => ({
      ...s,
      player: accept
        ? { ...s.player, job: f.job || 'other', jobLabel: label,
            workPos: f.workPos || s.player.workPos,
            jobLog: label !== s.player.jobLabel
              ? [...(s.player.jobLog || []),
                { text: s.player.jobLabel || '（未有工作）',
                  at: `${formatDate(today)} ${now.toTimeString().slice(0, 5)}` }]
              : s.player.jobLog }
        : s.player,
      feed: [entry, ...s.feed.map((x) => (x.id === f.id ? { ...x, replied: true } : x))],
    }))
    if (accept) setActionType('工作')
  }

  return (
    <div className="page">
      <header className="topbar">
        <button type="button" className="ghost reset-day" title="刪除所有本地儲存並登出"
          onClick={() => {
            setWorkState(null)
            setCommuted(false)
            skipSaveRef.current = true
            try { localStorage.clear() } catch { /* ignore */ }
            setState({ player: null, loggedIn: false, feed: [], notes: [], chats: [], session: null })
          }}>↺ 重置</button>
        <div>
          <h1>寒港官堂鹽地</h1>
          <p>{formatDate(today)} · {player.name}
            {player.jobLabel ? ` · ${player.jobLabel}` : ' · 未有工'}</p>
        </div>
        <button type="button" className="ghost"
          onClick={() => setState((s) => ({ ...s, loggedIn: false }))}>登出</button>
      </header>

      <nav className="tabs main-tabs">
        {[['feed', '行動'], ['chat', '對話'], ['record', '記錄'],
          ['me', '我'], ['world', '筆記']].map(([id, label]) => (
          <button key={id} type="button"
            className={tab === id ? 'tab active' : 'tab'}
            onClick={() => { endTravelNow(); setTab(id)
              if (id === 'chat' && actionType !== '對話') setActionType('對話')
              if (id === 'feed' && actionType === '對話') setActionType(player?.job ? '工作' : '搵工')
            }}>{label}{(id === 'feed' && actionBadge > 0) || (id === 'chat' && unreadChats > 0)
              ? <span className="tab-badge">{id === 'feed' ? actionBadge : unreadChats}</span>
              : null}</button>
        ))}
      </nav>
      {syncMsg && <p className="error">{syncMsg}</p>}
      {napping && (
        <p className="error">😴 休息緊，{new Date(player.napUntil).toTimeString().slice(0, 5)} 起身，
          休息期間唔可以做任何嘢。</p>
      )}

      {tab === 'feed' && (
        <section>
          <form className="card form action-card" onSubmit={submitAction}>
            <h2>行動</h2>
            <div className="tabs">
              {actionTypes.map((t) => (
                <button key={t} type="button" disabled={t === '搬屋'}
                  className={actionType === t ? 'tab active' : 'tab'}
                  onClick={() => { endTravelNow(); setActionType(t); setPlace(''); setPlacePos(null); setFrozenRoute(null) }}>{t}</button>
              ))}
            </div>
            <div className="check-row">
              <strong>⚡ 精神 {spiritOf(player)}/{spiritMax(player)}</strong>
              <span className="fineprint">每晚{player.sleepStart || '23:30'}瞓覺、{player.sleepEnd || '07:00'}起身，恢復 {sleepRecovery(player.sleepStart, player.sleepEnd)} 精神（每 6 分鐘 1 點，上限 75）。</span>
            </div>
            <div className="stamina-bar">
              <div className="stamina-reserve" style={{
                width: `${Math.max(0, Math.min(100, Math.min(reserveCost, spiritOf(player)) / spiritMax(player) * 100))}%`,
              }} />
              <div className="stamina-fill" style={{
                width: `${Math.max(0, Math.min(100, (spiritOf(player) - Math.min(reserveCost + previewCost, spiritOf(player))) / spiritMax(player) * 100))}%`,
              }} />
              <div className="stamina-preview" style={{
                width: `${Math.max(0, Math.min(100, Math.min(previewCost, Math.max(0, spiritOf(player) - reserveCost)) / spiritMax(player) * 100))}%`,
              }} />
            </div>
            {actionError && <p className="error">{actionError}</p>}
            {spiritShort && <p className="error">精神唔夠（包括返屋企路程）</p>}
            <p className="fineprint">
              {actionType === '休息'
                ? '返屋企休息，每 10 分鐘恢復 1 精神，最多恢復 60，每日一次'
                : actionType === '搬屋'
                ? '搬屋需要 5 次交通嘅精神，按路程長度計'
                : ['工作', '社交', '探索'].includes(actionType)
                  ? `${actionType}需要 ${actionCost(player, actionType)} 精神，交通另計（按路程長度）`
                  : `${actionType}需要 ${actionCost(player, actionType)} 精神`}
              {reserveCost > 0 && `，另預留返屋企交通 ${reserveCost} 點精神`}
              {actionType === '對話'
                && ` · 今日對話已用 ${player.talkTradeDate === formatDate(today) ? (player.talkTradeCount || 0) : 0}/3 次`}
            </p>
            {actionType === '搵工' && (
              <>
                <label>
                  揀一份工
                  <select value={jobChoice} onChange={(e) => setJobChoice(e.target.value)}>
                    <option value="saltfarm">官堂鹽地</option>
                    <option value="other">其他</option>
                  </select>
                </label>
                {jobChoice === 'saltfarm' ? (
                  <>
                    <p className="fineprint">工作地點：駱駝漆大廈第二座（鹽倉）</p>
                    <PinMap value="官堂（駱駝漆大廈第二座）" onChange={() => {}} homePos={player.homePos} workPos={{ lat: 22.312, lng: 114.226 }} currentPos={player.currentPos} readOnly labelOnTop route={shownRoute} routeColor="#2563eb" dashedRoute={homeRoute} animate={travelAnim} onAnimationDone={travelDone} />
                    {jobRouteLines()}
                  </>
                ) : (
                  <>
                    <label>
                      你想做咩工？
                      <input value={jobOther} placeholder="例如：加入胡氏堂、教書、走私、開檔"
                        onChange={(e) => setJobOther(e.target.value)} />
                    </label>
                    <p className="fineprint">喺邊度做？撳地圖揀地點，唔揀就用你而家嘅位置。</p>
                    <PinMap value={place} onChange={(label, pos) => { setPlace(label); setPlacePos(pos); setFrozenRoute(null) }} homePos={player.homePos} workPos={player.workPos} currentPos={player.currentPos} markerEmoji="🏢" selectedPos={placePos} labelOnTop route={shownRoute} routeColor="#2563eb" dashedRoute={homeRoute} animate={travelAnim} onAnimationDone={travelDone} />
                    {jobRouteLines()}
                  </>
                )}
                {player.quitCooldownUntil
                  && Date.now() < player.quitCooldownUntil && (
                  <p className="error">你啱啱辭工，未來兩日唔可以搵新工。等冷靜期過咗先再嚟。</p>
                )}
                {jobChoice === 'saltfarm' && player.saltfarmCooldownUntil
                  && Date.now() < player.saltfarmCooldownUntil && (
                  <p className="error">你拒絕咗鹽地份工，未來兩日唔可以再申請官堂鹽地。</p>
                )}
                <button type="submit" className="primary" disabled={busy || spiritShort || napping || travelAnim
                  || (jobChoice === 'saltfarm' && ((player.saltfarmCooldownUntil
                    && Date.now() < player.saltfarmCooldownUntil)
                    || state.feed.some((f) => isConfirmable(f)
                      && !(player.confirmedEntryIds || []).includes(f.id))
                    || (player.currentPos
                      && Math.abs(player.currentPos.lat - 22.312) < 0.0005
                      && Math.abs(player.currentPos.lng - 114.226) < 0.0005)))}>{travelAnim ? '交通中…' : busy ? '計緊路程…' : jobChoice === 'saltfarm' ? '去見工' : '去搵工'}</button>
              </>
            )}
            {['社交', '探索', '搬屋'].includes(actionType) && (<>
              {['社交', '探索'].includes(actionType) && <p className="field-label">去邊度？</p>}
              <PinMap value={place} onChange={(label, pos) => { setPlace(label); setPlacePos(pos); setFrozenRoute(null) }} homePos={player.homePos} workPos={player.workPos} currentPos={player.currentPos} key={actionType} markerEmoji={actionType === '社交' ? '🎉' : actionType === '探索' ? '🔍' : '📦'} selectedPos={placePos} route={shownRoute} routeColor={actionType === '社交' ? '#dc2626' : '#16a34a'} animate={travelAnim} onAnimationDone={travelDone} />
              {['社交', '探索'].includes(actionType) && routeLine('')}
              {['社交', '探索'].includes(actionType) && bringWhat()}
            </>)}
            {actionType === '工作' && (
              <div className="work-game">
                <p>目前工作：{player.jobLabel === '官堂鹽地' ? '睇鹵水 - 官堂鹽地' : player.jobLabel || '未有工作'}</p>
                {showQuitModal && (
                  <div className="modal-backdrop" onClick={() => setShowQuitModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                      <h3>辭工</h3>
                      <p>你確定要辭工？警告：辭工之後，未來兩日唔可以搵新工。</p>
                      <div className="check-row">
                        <button type="button" className="primary" onClick={() => {
                          setShowQuitModal(false)
                          setWorkState(null)
                          setCommuted(false)
                          setActionType('搵工')
                          setState((st) => ({
                            ...st,
                            player: { ...st.player, job: null, jobLabel: '',
                              everSaltfarm: st.player.everSaltfarm || st.player.job === 'saltfarm',
                              workPos: null, quitCooldownUntil: Date.now() + 2 * 24 * 3600 * 1000,
                              jobLog: [...(st.player.jobLog || []),
                                { text: st.player.jobLabel || '（未有工作）',
                                  at: `${formatDate(today)} ${new Date().toTimeString().slice(0, 5)}` }] },
                            feed: [{
                              id: `q-${Date.now()}`, author: player.name, type: '辭工',
                              place: '', contact: '', text: '我辭咗工。未來兩日，唔可以搵新工。',
                              at: formatDate(today), dice: null,
                            }, ...st.feed],
                          }))
                        }}>確認辭工</button>
                        <button type="button" className="ghost" onClick={() => setShowQuitModal(false)}>取消</button>
                      </div>
                    </div>
                  </div>
                )}
                {!atWork && (<>
                  <PinMap value={player.jobLabel} onChange={() => {}} homePos={player.homePos} workPos={player.workPos} currentPos={player.currentPos} readOnly hideLabel route={shownRoute} routeColor="#2563eb" animate={travelAnim} onAnimationDone={travelDone} />
                  {routeLine('去公司：')}
                </>)}
                {player.lastWorkDate === formatDate(today) && !workState?.result ? (
                  <p>今日已經做完工，人工已出。聽日再嚟。</p>
                ) : !atWork && !workState ? (
                  <>
                    <p>先返公司，先可以開工。</p>
                    {bringWhat()}
                    <button type="button" className="primary" onClick={goToWork} disabled={busy || spiritShort || napping}>{travelAnim ? '交通中…' : busy ? '計緊路程…' : '返公司'}</button>
                  </>
                ) : !workState ? (
                  <>
                    <p>{player.job === 'saltfarm'
                      ? '今日嘅工作：睇鹵水。判斷鹵水濃度，決定收鹽、等一日、定放水。'
                      : player.job === 'lau'
                        ? '今日嘅工作：睇船。今晚有船出西貢，貨係咩，你唔好問。'
                        : ['shiu', 'wut', 'cheung'].includes(player.job)
                          ? '今日嘅工作：睇人。門口會有人嚟，係客、係線、定係探子，你話事。'
                          : `今日喺${player.jobLabel}開工。點做，由你決定。`}
                      基本日薪 ${ { saltfarm: 30, shiu: 80, lau: 70, wut: 60, cheung: 70, melexia: 100, other: 40 }[player.job] || 40 }。</p>
                    <div className="check-row">
                      <button type="button" className="primary" onClick={startWork} disabled={spiritShort || napping}>開工</button>
                      <button type="button" className="ghost" onClick={() => setShowQuitModal(true)}>辭工</button>
                    </div>
                  </>
                ) : workState.result ? (
                  <p>{workState.result.text}<br />
                    <strong>今日人工：${workState.result.pay}</strong>（已入帳，現有 ${player.money}）</p>
                ) : (
                  <>
                    <WeatherVisual weather={workState.weather}
                      density={workState.density} tested={!!workState.hint}
                      showEgg={player.job === 'saltfarm' && !!workState.hint} />
                    {workState.hint && (
                      <p>天氣：{workState.weather}。蛋浮喺鹵水上面，高度反映濃度。</p>
                    )}
                    {player.job === 'lau' && workState.cargo && (
                      <p>今晚嘅船：{workState.cargo.cues}</p>
                    )}
                    {['shiu', 'wut', 'cheung'].includes(player.job) && workState.stranger && (
                      <p>門口嚟咗個人：{workState.stranger.cues}</p>
                    )}
                    {workState.hint && <p className="fineprint">{workState.hint}</p>}
                    <div className="check-row">
                      {player.job === 'saltfarm' ? (
                        <>
                          <button type="button" className="ghost" onClick={workHint}>用蛋試鹵水（察覺）</button>
                          <button type="button" className="primary" onClick={() => workDecide('harvest')}>收鹽</button>
                          <button type="button" className="ghost" onClick={() => workDecide('wait')}>等一日</button>
                          <button type="button" className="ghost" onClick={() => workDecide('drain')}>放水重曬</button>
                        </>
                      ) : player.job === 'lau' ? (
                        <>
                          <button type="button" className="primary" onClick={() => workDecide('main')}>大路快船（隱匿檢定）</button>
                          <button type="button" className="ghost" onClick={() => workDecide('small')}>石澳小路</button>
                          <button type="button" className="ghost" onClick={() => workDecide('refuse')}>唔出船</button>
                        </>
                      ) : ['shiu', 'wut', 'cheung'].includes(player.job) ? (
                        <>
                          <button type="button" className="ghost" onClick={workHint}>睇真啲（洞悉）</button>
                          <button type="button" className="primary" onClick={() => workDecide('pass')}>放行</button>
                          <button type="button" className="ghost" onClick={() => workDecide('toll')}>收錢</button>
                          <button type="button" className="ghost" onClick={() => workDecide('turn')}>趕走</button>
                          <button type="button" className="ghost" onClick={() => workDecide('follow')}>跟蹤（隱匿檢定）</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="primary" onClick={() => workDecide('hard')}>搏命做（體質檢定）</button>
                          <button type="button" className="ghost" onClick={() => workDecide('steady')}>穩陣做</button>
                          <button type="button" className="ghost" onClick={() => workDecide('slack')}>偷懶</button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
            {actionType === '休息' && (
              <div>
                {!atHome && (<>
                  <PinMap value={player.home || ''} onChange={() => {}} homePos={player.homePos} workPos={player.workPos} currentPos={player.currentPos} readOnly hideLabel route={shownRoute} routeColor="#2563eb" animate={travelAnim} onAnimationDone={travelDone} />
                  {routeLine('返屋企：')}
                </>)}
                {napping ? (
                  <p>😴 休息緊，{new Date(player.napUntil).toTimeString().slice(0, 5)} 起身
                    （仲有 {Math.max(1, Math.ceil((player.napUntil - nowTick) / 60000))} 分鐘）。
                    休息期間唔可以做任何嘢。</p>
                ) : player.lastNapDate === formatDate(today) ? (
                  <p>今日已經休息過，聽日先可以再休息。</p>
                ) : !atHome ? (
                  <>
                    <p>先返屋企，先可以休息。</p>
                    <button type="button" className="primary" onClick={goHomeForNap}
                      disabled={busy}>{travelAnim ? '交通中…' : busy ? '計緊路程…' : '返屋企'}</button>
                  </>
                ) : (() => {
                  const maxMinutes = Math.floor((napDeadline(player) - Date.now()) / 60000)
                  if (maxMinutes < 60) {
                    return <p>而家太夜，休息要喺夜晚瞓覺時間（{player.sleepStart || '23:30'}）2 小時之前完，
                      唔夠 1 小時，今日休息唔到。</p>
                  }
                  const capped = Math.min(napMinutes, maxMinutes)
                  return (
                    <>
                      <label>
                        休息幾耐？{Math.floor(capped / 60)} 小時{capped % 60 ? ` ${capped % 60} 分鐘` : ''}
                        （恢復 {Math.min(60, Math.floor(capped / 10))} 精神）
                        <input type="range" min="60" max={maxMinutes} step="10"
                          value={capped}
                          onChange={(e) => setNapMinutes(Number(e.target.value))} />
                      </label>
                      <p className="fineprint">
                        至少 1 小時，要喺夜晚瞓覺時間 2 小時之前完
                        （最遲 {napDeadline(player).toTimeString().slice(0, 5)} 起身）。
                        每 10 分鐘恢復 1 精神，最多恢復 60。每日只可以休息一次，
                        休息期間唔可以做任何嘢。
                      </p>
                      <button type="button" className="primary"
                        onClick={() => startNap(capped)}>開始休息</button>
                    </>
                  )
                })()}
              </div>
            )}
            {!['工作', '搵工', '休息'].includes(actionType) && (
              <>
                <label>
                  {actionType === '搬屋' ? ''
                    : actionType === '社交' ? '做咩社交？'
                    : actionType === '探索' ? '做咩探索？' : '你做咩？'}
                  <textarea value={actionText} rows={3}
                    placeholder="寫低你嘅行動，GM 會回覆結果"
                    onChange={(e) => setActionText(e.target.value)} />
                </label>
                {['社交', '探索'].includes(actionType) && (
                  <label>
                    預算金額 ${Math.min(budget, budgetCap(player, state.chats, state.feed))} / 上限 ${budgetCap(player, state.chats, state.feed)}（提交即扣）
                    <input type="range" min="0" max={budgetCap(player, state.chats, state.feed)} step="1"
                      value={Math.min(budget, budgetCap(player, state.chats, state.feed))}
                      onChange={(e) => setBudget(Number(e.target.value))} />
                  </label>
                )}
                <button type="submit" className="primary" disabled={busy || spiritShort || napping}>{travelAnim ? '交通中…' : busy ? '計緊路程…' : `去${actionType}`}</button>
              </>
            )}
          </form>
          {(pendingReplies.length > 0 || dmActionCards.length > 0) && (
            <div className="reply-section">
              <h2 className="reply-title">回應行動</h2>
              <div className="feed">
                {dmActionCards.map((f) => feedCard(f))}
                {pendingReplies.map((f) => (
                  <article key={f.id} className="card feed-item reply-item">
                    <header>
                      <strong>{f.author}</strong>
                      <span><span className="cat-dot" style={{ background: '#e5484d' }} />
                        {f.jobOffer || f.type === '工作邀請' ? '工作邀請' : f.type} · {displayTime(f.at)}</span>
                    </header>
                    {isConfirmable(f) ? entryBody(f) : <p>{f.text}</p>}
                    <div className={isConfirmable(f) ? 'confirm-row' : 'reply-actions'}>
                      {isConfirmable(f) ? (<>
                        <button type="button" className="ghost"
                          onClick={() => rejectEntry(f)}>拒絕</button>
                        <button type="button" className="primary"
                          onClick={() => confirmEntry(f)}>確認</button>
                      </>
                      ) : f.jobOffer || f.type === '工作邀請' ? (<>
                        <button type="button" className="primary"
                          onClick={() => answerJobOffer(f, true)}>接受</button>
                        <button type="button" className="ghost"
                          onClick={() => answerJobOffer(f, false)}>拒絕</button>
                      </>) : (
                        <button type="button" className="primary"
                          onClick={() => replyTo(f)}>回覆</button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
          {pendingDmActions.length > 0 && (
            <div className="reply-section">
              <h2 className="feed-title">待回應行動</h2>
              <div className="feed">
                {pendingDmActions.map((f) => feedCard(f))}
              </div>
            </div>
          )}
        </section>
      )}

      {tab === 'record' && (
        <section>
          <div className="feed-head">
            <h2 className="feed-title">記錄</h2>
            <button type="button" className="ghost"
              onClick={() => setShowFilterModal(true)}>篩選</button>
          </div>
          <div className="feed">
            {mergeJobCards([...state.feed])
              .filter((f) => {
                const cat = feedCategory(f)
                if (!feedFilter[cat]) return false
                if (cat === 'green') {
                  const sub = feedSub(f)
                  if (sub && !feedFilter[sub]) return false
                }
                return true
              })
              .sort((a, b) => feedTimeValue(b.at) - feedTimeValue(a.at))
              .map((f, i, arr) => {
                const dateLabel = feedDateLabel(f.at)
                const showDate = i === 0 || feedDateLabel(arr[i - 1].at) !== dateLabel
                return (
                  <React.Fragment key={f.id}>
                    {showDate && <h3 className="feed-date">{dateLabel}</h3>}
                    {feedCard(f)}
                  </React.Fragment>
                )
              })}
          </div>
          {showFilterModal && (
            <div className="modal-backdrop" onClick={() => setShowFilterModal(false)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h3>篩選行動</h3>
                {FEED_CATEGORIES.map((c) => (
                  <React.Fragment key={c.key}>
                    <label className="filter-row">
                      <input type="checkbox" checked={feedFilter[c.key]}
                        onChange={(e) => setFeedFilter({ ...feedFilter, [c.key]: e.target.checked })} />
                      <span className="cat-dot" style={{ background: c.color }} />
                      {c.label}
                    </label>
                    {c.key === 'green' && feedFilter.green && GREEN_SUBS.map((sub) => (
                      <label key={sub} className="filter-row filter-sub">
                        <input type="checkbox" checked={feedFilter[sub]}
                          onChange={(e) => setFeedFilter({ ...feedFilter, [sub]: e.target.checked })} />
                        {sub}
                      </label>
                    ))}
                  </React.Fragment>
                ))}
                <div className="modal-actions">
                  <button type="button" className="primary"
                    onClick={() => setShowFilterModal(false)}>完成</button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {tab === 'me' && (
        <section className="card">
          <h2>{player.name}</h2>
          <h3>體能值</h3>
          <div className="stat-bars">
            <div className="stat-bar-row">
              <span>生命 {player.hp}/{player.hpMax}</span>
              <div className="stamina-bar">
                <div className="health-fill" style={{ width: `${Math.max(0, Math.min(100, player.hpMax ? player.hp / player.hpMax * 100 : 0))}%` }} />
              </div>
            </div>
            <div className="stat-bar-row">
              <span>⚡ 精神 {spiritOf(player)}/{spiritMax(player)}</span>
              <div className="stamina-bar">
                <div className="stamina-fill" style={{ width: `${Math.max(0, Math.min(100, spiritMax(player) ? spiritOf(player) / spiritMax(player) * 100 : 0))}%` }} />
              </div>
            </div>
          </div>
          <h3>物品</h3>
          <p>
            <span className="pill">💰 ${player.money}{tradeLockedMoney(player, state.chats, state.feed) > 0
              ? <> (${Math.max(0, (player.money || 0) - tradeLockedMoney(player, state.chats, state.feed))} + <span style={{ color: 'var(--accent)' }}>●</span> ${tradeLockedMoney(player, state.chats, state.feed)})</>
              : null}</span>{' '}
            身上負重 {fmtKg(selfWeight(player))} / 上限 {fmtKg(carryLimit(player))}
            （上限 = 10 + (力量 {player.stats.STR} − 10) kg）
          </p>
          <p className="fineprint">橙色 = 喺身上，綠色 = 喺屋企。返到屋企，喺行動頁面出發之前先可以揀帶咩。</p>
          {itemPills(false)}
          <h3>六圍</h3>
          <div className="ability-cols">
          <Radar stats={player.stats} />
          <div className="ability-list">
            {ABILITIES.map((a) => (
              <div key={a.key}>{a.label}：{player.stats[a.key]}
                （{fmtMod(modifier(player.stats[a.key]))}）</div>
            ))}
          </div>
          </div>
          <h3>18 技能</h3>
          <div className="skill-grid">
            {SKILLS.map(([name, ability]) => {
              const bonus = modifier(player.stats[ability])
                + (player.proficient?.includes(name) ? 2 : 0)
              return (
                <div key={name} className="skill-row">
                  <span>{name}（{ability}）</span><strong>{fmtMod(bonus)}</strong>
                </div>
              )
            })}
          </div>
          <h3>資料</h3>
          <dl className="reg-list">
            {[
              { label: '#817宇宙名稱', value: player.name, field: 'name', weekly: true, log: 'nameLog' },
              { label: '真名', value: player.realName || '（未填）' },
              { label: '真男／女', value: player.gender },
              { label: '瞓覺時間', sleep: true,
                value: `${player.sleepStart || '23:30'} 至 ${player.sleepEnd || '07:00'}（每晚恢復 ${sleepRecovery(player.sleepStart, player.sleepEnd)} 精神）` },
              { label: '邊個帶你入鹽地', value: player.referredBy || '（未填）' },
              { label: '點解當初會入鹽地', value: player.whyJoined || '（未填）' },
              { label: '幾時入鹽地', value: player.joinedWhen || '（未填）' },
              { label: '出生日期', value: player.birthdate
                ? `${player.birthdate}（今日你 ${ageOn(player.birthdate, new Date())} 歲，喺${formatDate(today)}，你 ${ageOn(player.birthdate, today)} 歲。）`
                : '（未填）' },
              { label: '住址', value: player.home || '（未填）', log: 'homeLog', history: 'home' },
              { label: '工作', value: player.jobLabel || '（未有工作）', log: 'jobLog', history: 'job' },
              { label: '興趣喜好／生活技能', value: player.skills || '（未填）', field: 'skills', weekly: true, log: 'skillsLog' },
              { label: '人生目標', value: player.goal || '（未填）', field: 'goal', weekly: true, log: 'goalLog' },
              { label: '人生大事', value: player.lifeEvents || '（未填）', field: 'lifeEvents', weekly: true, log: 'lifeEventsLog' },
              { label: '有冇咩話題唔好掂', value: player.offLimits || '（未填）', field: 'offLimits' },
            ].map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd className="reg-value">{row.value}</dd>
                <dd className="reg-actions">
                  {(row.field || row.sleep) && (
                    <button type="button" className="ghost small"
                      disabled={row.weekly && !canUpdateWeekly(row.field)}
                      title={row.weekly && !canUpdateWeekly(row.field) ? '每星期只可更新一次' : ''}
                      onClick={() => {
                        if (row.sleep) {
                          setSleepDraft({ start: player.sleepStart || '23:30',
                            end: player.sleepEnd || '07:00' })
                          setSleepMsg('')
                        } else {
                          setEditField(row.field)
                          setEditText(player[row.field] || '')
                        }
                      }}>Edit</button>
                  )}
                  {row.log && (
                    <button type="button" className="ghost small"
                      onClick={() => setShowHistory(row.history || row.field)}>Past records</button>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {editField && (
            <div className="modal-backdrop" onClick={() => setEditField(null)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h3>{{ name: '#817宇宙名稱', goal: '人生目標',
                  lifeEvents: '人生大事', offLimits: '有冇咩話題唔好掂',
                  skills: '興趣喜好／生活技能' }[editField]}</h3>
                <p className="fineprint">
                  最後更新：{player[`${editField}UpdatedAt`] || '登記時'}
                  {editField !== 'offLimits' && ' · 每星期只可更新一次'}
                </p>
                {editField === 'name' ? (
                  <input value={editText} autoFocus
                    onChange={(e) => setEditText(e.target.value)} />
                ) : (
                  <textarea value={editText} rows={4} autoFocus
                    onChange={(e) => setEditText(e.target.value)} />
                )}
                <div className="modal-actions check-row">
                  <button type="button" className="ghost"
                    onClick={() => setEditField(null)}>取消</button>
                  <button type="button" className="primary"
                    onClick={() => { updateField(editField); setEditField(null) }}>儲存</button>
                </div>
              </div>
            </div>
          )}
          {sleepDraft && (
            <div className="modal-backdrop" onClick={() => setSleepDraft(null)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h3>瞓覺時間</h3>
                <div className="check-row time-row">
                  <input type="time" value={sleepDraft.start} aria-label="瞓覺時間"
                    onChange={(e) => setSleepDraft({ ...sleepDraft, start: e.target.value })} />
                  <span>至</span>
                  <input type="time" value={sleepDraft.end} aria-label="起身時間"
                    onChange={(e) => setSleepDraft({ ...sleepDraft, end: e.target.value })} />
                </div>
                <p className="fineprint">
                  瞓覺要喺晚上 8:00 至凌晨 2:30 之間開始，起身要喺朝早 5:30 至中午 12:00 之間。
                  每瞓 6 分鐘恢復 1 精神，最多恢復 75。
                  {sleepTimeError(sleepDraft.start, sleepDraft.end)
                    ? sleepTimeError(sleepDraft.start, sleepDraft.end)
                    : `會恢復 ${sleepRecovery(sleepDraft.start, sleepDraft.end)} 精神。`}
                </p>
                {sleepMsg && <p className="error">{sleepMsg}</p>}
                <div className="modal-actions check-row">
                  <button type="button" className="ghost"
                    onClick={() => { setSleepDraft(null); setSleepMsg('') }}>取消</button>
                  <button type="button" className="primary" onClick={() => {
                    const err = sleepTimeError(sleepDraft.start, sleepDraft.end)
                    if (err) { setSleepMsg(err); return }
                    setState((st) => ({ ...st, player: { ...st.player,
                      sleepStart: sleepDraft.start, sleepEnd: sleepDraft.end } }))
                    setSleepDraft(null); setSleepMsg('')
                  }}>儲存</button>
                </div>
              </div>
            </div>
          )}
          {showHistory && (
            <div className="modal-backdrop" onClick={() => setShowHistory(null)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h3>{{ name: '#817宇宙名稱', goal: '人生目標',
                  lifeEvents: '人生大事', skills: '興趣喜好／生活技能',
                  job: '工作', home: '住址' }[showHistory]} — Past records</h3>
                {(player[`${showHistory}Log`] || []).length ? (
                  <ul className="history-list">
                    {[...(player[`${showHistory}Log`] || [])].reverse().map((h, i) => (
                      <li key={i}><span>{displayTime(h.at)}</span>{h.text || '（未填）'}</li>
                    ))}
                  </ul>
                ) : <p>冇過去紀錄。</p>}
                <div className="modal-actions">
                  <button type="button" className="ghost"
                    onClick={() => setShowHistory(null)}>關閉</button>
                </div>
              </div>
            </div>
          )}
          <h3>地圖</h3>
          <MeMap homePos={player.homePos} workPos={player.workPos} currentPos={player.currentPos || player.homePos} />
        </section>
      )}

      {tab === 'chat' && (
        <section className="card">
          <h2>對話</h2>
          <div className="spirit-sticky">
            <div className="check-row">
              <strong>⚡ 精神 {spiritOf(player)}/{spiritMax(player)}</strong>
              <span className="fineprint">每晚{player.sleepStart || '23:30'}瞓覺、{player.sleepEnd || '07:00'}起身，恢復 {sleepRecovery(player.sleepStart, player.sleepEnd)} 精神（每 6 分鐘 1 點，上限 75）。</span>
            </div>
            <div className="stamina-bar">
              <div className="stamina-fill" style={{
                width: `${Math.max(0, Math.min(100, (spiritOf(player) - Math.min(previewCost, spiritOf(player))) / spiritMax(player) * 100))}%`,
              }} />
              <div className="stamina-preview" style={{
                width: `${Math.max(0, Math.min(100, Math.min(previewCost, spiritOf(player)) / spiritMax(player) * 100))}%`,
              }} />
            </div>
            <p className="fineprint">
              {`對話需要 ${actionCost(player, '對話')} 精神`}
              {` · 今日對話已用 ${player.talkTradeDate === formatDate(today) ? (player.talkTradeCount || 0) : 0}/3 次`}
            </p>
          </div>
          {!chatSel ? (
            <>
              <h3>私人訊息</h3>
              {contacts.length === 0 && <p>未有對話。</p>}
              {contacts.map((c) => (
                <button key={c.name} type="button" className="chat-select"
                  onClick={() => setChatSel({ kind: 'private', name: c.name })}>
                  <strong>{c.active ? '★' : '☆'} {c.name}</strong><span>{c.role}</span>
                  {c.role === '新對話' && <span className="notice-dot" aria-label="新訊息" />}
                </button>
              ))}
            </>
          ) : (
            <>
              <div className="check-row">
                <button type="button" className="ghost" onClick={() => setChatSel(null)}>
                  ← 返去揀對話
                </button>
                <strong>{(contacts.find((c) => c.name === chatSel.name)?.active ?? true) ? '★' : '☆'} {chatSel.name}</strong>
                <span className="fineprint">私人訊息</span>
              </div>
              <div className="chat-log">
                {chatLog
                  .filter((f) => f.contact === chatSel.name || f.author === chatSel.name)
                  .map((f) => (
                    <div key={f.id} className={f.author === player.name ? 'bubble mine' : 'bubble'}>
                      <header>{f.author === player.name ? '你' : f.author}{f.contact ? ` → ${f.contact === player.name ? '你' : f.contact}` : ''} {f.type}
                        <span>{displayTime(f.at)}</span></header>
                      <p>{f.text}</p>
                    </div>
                  ))}
                {chatLog.filter((f) => f.contact === chatSel.name || f.author === chatSel.name).length === 0
                  && <p>呢個對話未有訊息。</p>}
              </div>
              {actionError && <p className="error">{actionError}</p>}
              {!(contacts.find((c) => c.name === chatSel.name)?.active ?? true) && (
                <p className="fineprint">呢個對話唔再活躍，唔可以對話。</p>
              )}
              {awaitingReplyFrom(state.chats, state.feed, player.name, chatSel.name) && (
                <p className="fineprint">等緊{chatSel.name}回覆，佢回覆之後先可以再同佢對話。</p>
              )}
              {awaitingReplyFrom(state.chats, state.feed, player.name, chatSel.name)
                && ((player.tradeLockedItems || []).some((t) => t && t.contact === chatSel.name)
                  || (player.tradeLockedMoney || []).some((t) => t && t.contact === chatSel.name && t.amount > 0)) && (
                <button type="button" className="ghost"
                  onClick={() => setShowCancelTrade(true)}>取消交易</button>
              )}
              {showCancelTrade && (
                <div className="modal-backdrop" onClick={() => setShowCancelTrade(false)}>
                  <div className="modal" onClick={(e) => e.stopPropagation()}>
                    <h3>取消交易？</h3>
                    <p style={{ color: 'var(--accent)' }}>警告：取消之後，交易鎖定嘅物品同金額會即刻退回俾你，{chatSel.name}唔可以再接受呢次交易。對話訊息唔會撤回，仍然要等{chatSel.name}回覆先可以再對話。</p>
                    <div className="check-row">
                      <button type="button" className="primary"
                        onClick={() => cancelTrade()}>確認取消交易</button>
                      <button type="button" className="ghost"
                        onClick={() => setShowCancelTrade(false)}>返去</button>
                    </div>
                  </div>
                </div>
              )}
              {(player.pendingCounters || [])
                .filter((c) => c && c.contact === chatSel.name)
                .map((c) => {
                  const expired = Number(c.expiresAt) <= Date.now()
                  const missing = (c.receiveItems || []).filter((i) =>
                    !(player.inventory || []).some((item) => item.id === i.id))
                  const notEnoughMoney = (player.money || 0) < (Number(c.receiveMoney) || 0)
                  const canAccept = !expired && !missing.length && !notEnoughMoney
                  return (
                    <div key={c.id} className="card">
                      <p><strong>反交易</strong>：你俾 {(c.receiveItems || []).map((i) => i.name).join('、') || '無物品'}
                        {c.receiveMoney ? ` + $${c.receiveMoney}` : ''}；
                        {c.contact} 俾 {(c.giveItems || []).map((i) => typeof i === 'string' ? i : i.name).join('、') || '無物品'}
                        {c.giveMoney ? ` + $${c.giveMoney}` : ''}</p>
                      <p className="fineprint">{expired
                        ? '已過期，將自動拒絕，物品送返屋企。'
                        : `一日內要決定（到期：${new Date(Number(c.expiresAt)).toLocaleString('zh-HK')}），過期自動拒絕。收到嘅物品會送返屋企（綠圈）。`}</p>
                      {missing.length > 0 && (
                        <p className="error">你已經冇晒：{missing.map((i) => i.name).join('、')}，唔可以接受。</p>)}
                      {notEnoughMoney && (
                        <p className="error">你嘅錢唔夠 $${c.receiveMoney}，唔可以接受。</p>)}
                      <div className="check-row">
                        <button type="button" className="primary" disabled={!canAccept}
                          onClick={() => resolveCounter(c, 'accept')}>接受反交易</button>
                        <button type="button" className="ghost"
                          onClick={() => resolveCounter(c, 'deny')}>拒絕反交易</button>
                      </div>
                    </div>
                  )
                })}
              <div className="chat-composer">
                <textarea value={chatText} rows={2} placeholder="輸入訊息…"
                  disabled={!(contacts.find((c) => c.name === chatSel.name)?.active ?? true)}
                  onChange={(e) => setChatText(e.target.value)} />
                <button type="button" className="primary"
                  disabled={!(contacts.find((c) => c.name === chatSel.name)?.active ?? true)
                    || !chatText.trim()
                    || awaitingReplyFrom(state.chats, state.feed, player.name, chatSel.name)}
                  onClick={() => { setTradeItemIds([]); setTradeOpen(false); setTradeMoney(0); setConfirmChat('對話') }}>對話</button>
              </div>
              {confirmChat && (
                <div className="modal-backdrop" onClick={() => setConfirmChat(null)}>
                  <div className="modal" onClick={(e) => e.stopPropagation()}>
                    {tradeOpen ? (<>
                      <h3>選擇揀交易物品</h3>
                      {(player.inventory || []).length === 0
                        ? <p>你冇任何物品。</p>
                        : (
                          <div className="pill-row">
                            {(player.inventory || []).map((item) => {
                              const selected = tradeItemIds.includes(item.id)
                              const locked = tradeLockedIds(player, state.chats, state.feed).includes(item.id)
                              return (
                                <button key={item.id} type="button" disabled={locked}
                                  title={locked ? '交易中，唔可以再用嚟交易' : undefined}
                                  className={`pill item-pill ${item.place === 'home' ? 'pill-home' : 'pill-self'}${selected ? ' pill-selected' : ''}`}
                                  onClick={() => setTradeItemIds(selected
                                    ? tradeItemIds.filter((id) => id !== item.id)
                                    : [...tradeItemIds, item.id])}>
                                  {locked ? <span style={{ color: 'var(--accent)' }}>● </span> : selected ? '✓ ' : ''}{item.name} · {fmtKg(item.weight)}
                                </button>
                              )
                            })}
                          </div>
                        )}
                      <label>
                        交易金額 ${Math.min(tradeMoney, player.money || 0)} / ${player.money || 0}
                        <input type="range" min="0" max={player.money || 0} step="1"
                          value={Math.min(tradeMoney, player.money || 0)}
                          onChange={(e) => setTradeMoney(Number(e.target.value))} />
                      </label>
                      <p style={{ color: 'var(--accent)' }}>提交後, 物品會被放置. {chatSel.name}會接受, 或拒絕, 或提出一次反交易. 若果交易失敗, 物品會退回給你.</p>
                      <div className="check-row">
                        <button type="button" className="primary"
                          onClick={() => setTradeOpen(false)}>確認選擇</button>
                        <button type="button" className="ghost"
                          onClick={() => setTradeOpen(false)}>返去</button>
                      </div>
                    </>) : (<>
                      <h3>確認對話</h3>
                      <p>{chatText.trim() || '（未輸入訊息）'}</p>
                      <p>若想交易, 請{' '}
                        <button type="button" className="ghost"
                          onClick={() => setTradeOpen(true)}>選擇揀交易物品</button>
                      </p>
                      {(tradeItemIds.length > 0 || tradeMoney > 0) && (
                        <p>已揀交易物品：{(player.inventory || []).filter((item) => tradeItemIds.includes(item.id)).map((item) => item.name).join('、') || '無'}
                          {tradeMoney > 0 ? `，交易金額：$${Math.min(tradeMoney, player.money || 0)}` : ''}</p>
                      )}
                      <p style={{ color: 'var(--accent)' }}>每日最多對話 3 次。呢次對話會用今日對話次數 1 次
                        （已用 {player.talkTradeDate === formatDate(today) ? (player.talkTradeCount || 0) : 0}/3），
                        同埋 {actionCost(player, '對話')} 精神
                        （你而家有 {spiritOf(player)}/{spiritMax(player)}）。</p>
                      <p style={{ color: 'var(--accent)' }}>送出之後，要等{chatSel.name}回覆，先可以再同佢繼續對話。</p>
                      <div className="check-row">
                        <button type="button" className="primary" disabled={!chatText.trim()}
                          onClick={() => submitChat()}>確認</button>
                        <button type="button" className="ghost"
                          onClick={() => setConfirmChat(null)}>取消</button>
                      </div>
                    </>)}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {tab === 'world' && (
        <section className="card">
          <h2>筆記</h2>
          <div className="tabs">
            {[['mine', '我嘅筆記'], ['game', '遊戲筆記'],
              ['map', '地圖']].map(([id, label]) => (
              <button key={id} type="button"
                className={notesTab === id ? 'tab active' : 'tab'}
                onClick={() => setNotesTab(id)}>{label}</button>
            ))}
          </div>

          {notesTab === 'mine' && (
            <div className="note-list">
              <div className="note-item">
                {writingNote ? (
                  <div className="note-edit">
                    <label>
                      筆記標題
                      <input value={noteTitle} placeholder="例如：阿烈嘅人喺西貢出現"
                        onChange={(e) => setNoteTitle(e.target.value)} />
                    </label>
                    <label>
                      筆記內容
                      <textarea rows={6} className="notes" value={noteBody}
                        placeholder="寫低你查到嘅嘢、懷疑嘅人、記住嘅地點…只有你睇到。"
                        onChange={(e) => setNoteBody(e.target.value)} />
                    </label>
                    <div className="note-actions">
                      <button type="button" className="primary"
                        disabled={!noteTitle.trim() || !noteBody.trim()}
                        onClick={() => {
                          const note = { id: `note-${Date.now()}`,
                            title: noteTitle.trim(), body: noteBody.trim(),
                            date: formatDate(today) }
                          setState((st) => ({ ...st, player: { ...st.player,
                            myNotes: [...(Array.isArray(st.player.myNotes)
                              ? st.player.myNotes : []), note] } }))
                          setNoteTitle(''); setNoteBody('')
                          setWritingNote(false)
                          setOpenNote(note.id)
                        }}>儲存筆記</button>
                      <button type="button" className="ghost"
                        onClick={() => setWritingNote(false)}>取消</button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="chat-select"
                    onClick={() => {
                      setWritingNote(true)
                      setOpenNote(null)
                      setEditingNoteId(null)
                    }}>
                    <strong>寫筆記</strong>
                  </button>
                )}
              </div>
              {(Array.isArray(player.myNotes) ? player.myNotes : []).map((n) => (
                <div key={n.id} className="note-item">
                  <button type="button" className="chat-select"
                    onClick={() => {
                      if (openNote === n.id) {
                        setOpenNote(null)
                        if (editingNoteId === n.id) setEditingNoteId(null)
                      } else {
                        setOpenNote(n.id)
                        setWritingNote(false)
                        if (editingNoteId !== n.id) setEditingNoteId(null)
                      }
                    }}>
                    <strong>{n.title}</strong><span>{n.date}</span>
                  </button>
                  {openNote === n.id && editingNoteId !== n.id
                    && <p className="note-body">{n.body}</p>}
                  {openNote === n.id && (editingNoteId === n.id ? (
                    <div className="note-edit">
                      <label>
                        筆記標題
                        <input value={editNoteTitle}
                          onChange={(e) => setEditNoteTitle(e.target.value)} />
                      </label>
                      <label>
                        筆記內容
                        <textarea rows={6} className="notes" value={editNoteBody}
                          onChange={(e) => setEditNoteBody(e.target.value)} />
                      </label>
                      <div className="note-actions">
                        <button type="button" className="primary"
                          disabled={!editNoteTitle.trim() || !editNoteBody.trim()}
                          onClick={() => {
                            setState((st) => ({ ...st, player: { ...st.player,
                              myNotes: (st.player.myNotes || []).map((m) => m.id === n.id
                                ? { ...m, title: editNoteTitle.trim(), body: editNoteBody.trim() }
                                : m) } }))
                            setEditingNoteId(null)
                          }}>儲存</button>
                        <button type="button" className="ghost"
                          onClick={() => setEditingNoteId(null)}>取消</button>
                      </div>
                    </div>
                  ) : (
                    <div className="note-actions">
                      <button type="button" className="ghost"
                        onClick={() => {
                          setEditingNoteId(n.id)
                          setEditNoteTitle(n.title)
                          setEditNoteBody(n.body)
                          setOpenNote(n.id)
                        }}>編輯</button>
                      <button type="button" className="ghost"
                        onClick={() => {
                          setState((st) => ({ ...st, player: { ...st.player,
                            myNotes: (st.player.myNotes || []).filter((m) => m.id !== n.id) } }))
                          setOpenNote(null)
                          setEditingNoteId(null)
                        }}>刪除</button>
                    </div>
                  ))}
                </div>
              ))}
              {(Array.isArray(player.myNotes) ? player.myNotes : []).length === 0
                && <p className="fineprint">未有筆記。</p>}
            </div>
          )}

          {notesTab === 'game' && (
            <div className="note-list">
              {(Array.isArray(player.gameNotes) ? player.gameNotes : []).map((n) => (
                <div key={n.id} className="note-item">
                  <button type="button" className="chat-select"
                    onClick={() => setOpenGameNote(openGameNote === n.id ? null : n.id)}>
                    <strong>{n.title}</strong><span>{n.from}</span><span>{n.date}</span>
                  </button>
                  {openGameNote === n.id && <p className="note-body">{n.body}</p>}
                </div>
              ))}
              {(Array.isArray(player.gameNotes) ? player.gameNotes : []).length === 0
                && <p className="fineprint">未有遊戲筆記。</p>}
            </div>
          )}

          {notesTab === 'map' && (
            <div>
              <NotesMap homePos={player.homePos} workPos={player.workPos}
                currentPos={player.currentPos}
                pins={Array.isArray(player.mapPins) ? player.mapPins : []}
                pendingPos={pinDraftPos}
                onMapClick={(pos) => setPinDraftPos(pos)}
                onPinClick={(pin) => {
                  setOpenPinId(pin.id)
                  if (editingPinId !== pin.id) setEditingPinId(null)
                  setTimeout(() => {
                    const el = document.getElementById(`pin-item-${pin.id}`)
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                  }, 0)
                }} />
              {pinDraftPos && (
                <div className="note-edit">
                  <p className="fineprint">
                    新圖釘位置：（{pinDraftPos.lat.toFixed(5)}, {pinDraftPos.lng.toFixed(5)}）
                  </p>
                  <label>
                    圖釘標題
                    <input value={pinTitle} placeholder="例如：阿烈嘅人喺呢度出現"
                      onChange={(e) => setPinTitle(e.target.value)} />
                  </label>
                  <label>
                    圖釘內容
                    <textarea rows={4} className="notes" value={pinBody}
                      placeholder="寫低呢個地點有咩值得記住…"
                      onChange={(e) => setPinBody(e.target.value)} />
                  </label>
                  <div className="note-actions">
                    <button type="button" className="primary"
                      disabled={!pinTitle.trim() || !pinBody.trim()}
                      onClick={() => {
                        const pin = { id: `pin-${Date.now()}`,
                          title: pinTitle.trim(), body: pinBody.trim(),
                          lat: pinDraftPos.lat, lng: pinDraftPos.lng,
                          date: formatDate(today) }
                        setState((st) => ({ ...st, player: { ...st.player,
                          mapPins: [...(Array.isArray(st.player.mapPins)
                            ? st.player.mapPins : []), pin] } }))
                        setPinDraftPos(null); setPinTitle(''); setPinBody('')
                        setOpenPinId(pin.id)
                      }}>儲存圖釘</button>
                    <button type="button" className="ghost"
                      onClick={() => setPinDraftPos(null)}>取消</button>
                  </div>
                </div>
              )}
              <div className="note-list">
                {(Array.isArray(player.mapPins) ? player.mapPins : []).map((pin) => (
                  <div key={pin.id} id={`pin-item-${pin.id}`} className="note-item">
                    <button type="button" className="chat-select"
                      onClick={() => {
                        if (openPinId === pin.id) {
                          setOpenPinId(null)
                          if (editingPinId === pin.id) setEditingPinId(null)
                        } else {
                          setOpenPinId(pin.id)
                          if (editingPinId !== pin.id) setEditingPinId(null)
                        }
                      }}>
                      <strong>📌 {pin.title}</strong>
                      <span>（{pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}）</span>
                    </button>
                    {openPinId === pin.id && editingPinId !== pin.id
                      && <p className="note-body">{pin.body}</p>}
                    {openPinId === pin.id && (editingPinId === pin.id ? (
                      <div className="note-edit">
                        <label>
                          圖釘標題
                          <input value={editPinTitle}
                            onChange={(e) => setEditPinTitle(e.target.value)} />
                        </label>
                        <label>
                          圖釘內容
                          <textarea rows={4} className="notes" value={editPinBody}
                            onChange={(e) => setEditPinBody(e.target.value)} />
                        </label>
                        <div className="note-actions">
                          <button type="button" className="primary"
                            disabled={!editPinTitle.trim() || !editPinBody.trim()}
                            onClick={() => {
                              setState((st) => ({ ...st, player: { ...st.player,
                                mapPins: (st.player.mapPins || []).map((m) => m.id === pin.id
                                  ? { ...m, title: editPinTitle.trim(), body: editPinBody.trim() }
                                  : m) } }))
                              setEditingPinId(null)
                            }}>儲存</button>
                          <button type="button" className="ghost"
                            onClick={() => setEditingPinId(null)}>取消</button>
                        </div>
                      </div>
                    ) : (
                      <div className="note-actions">
                        <button type="button" className="ghost"
                          onClick={() => {
                            setEditingPinId(pin.id)
                            setEditPinTitle(pin.title)
                            setEditPinBody(pin.body)
                            setOpenPinId(pin.id)
                          }}>編輯</button>
                        <button type="button" className="ghost"
                          onClick={() => {
                            setState((st) => ({ ...st, player: { ...st.player,
                              mapPins: (st.player.mapPins || []).filter((m) => m.id !== pin.id) } }))
                            setOpenPinId(null)
                            setEditingPinId(null)
                          }}>刪除</button>
                      </div>
                    ))}
                  </div>
                ))}
                {(Array.isArray(player.mapPins) ? player.mapPins : []).length === 0
                  && <p className="fineprint">未有圖釘。撳地圖任何位置加圖釘。</p>}
              </div>
            </div>
          )}

        </section>
      )}
    </div>
  )
}

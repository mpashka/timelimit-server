// @tag:messenger-peer
import { setImmediate } from 'node:timers'
import assert from 'node:assert/strict'
import { test } from 'node:test'

process.env.DATABASE_URL = 'sqlite::memory:'

const { default: serialization } = await import('../build/action/serialization/index.js')
const { default: notify } = await import('../build/function/messenger-peer/notify.js')
const { default: messengerpeer } = await import('../build/model/messengerpeer.js')
const { default: replacepeer } = await import('../build/function/sync/apply-actions/dispatch-app-logic-action/replacepeer.js')
const { default: main } = await import('../build/database/main.js')

const { parseAppLogicAction } = serialization
const { defaultDatabase, sequelize } = main

const OLD = '.peer.tg.-4001'
const NEW = '.peer.tg.-1001234567890'
const family = { familyId: 'family0001' }
const ofChild = { ...family, userId: 'chi001' }

test('a messenger peer is told from apps and other pseudo apps', () => {
  assert.equal(messengerpeer.messengerOfPeer('.peer.tg.12345'), 'tg')
  assert.equal(messengerpeer.messengerOfPeer('.peer.ya.0/0/5f3c-11'), 'ya')
  for (const other of ['com.peer.tg.1', '.dummy.peer', '.peer.tg', '.peer.tg.1@dev001', '.peer.tg.1:x']) {
    assert.equal(messengerpeer.isMessengerPeer(other), false, other)
  }
})

test('REPLACE_PEER takes only two different peers of one messenger', () => {
  const action = { type: 'REPLACE_PEER', oldPackageName: OLD, newPackageName: NEW }

  assert.equal(parseAppLogicAction(action).newPackageName, NEW)
  assert.throws(() => parseAppLogicAction({ ...action, newPackageName: OLD }))
  assert.throws(() => parseAppLogicAction({ ...action, newPackageName: '.peer.wa.1' }))
  assert.throws(() => parseAppLogicAction({ ...action, oldPackageName: 'com.game' }))
})

async function replace ({ apps = [], newApps = [], rules = [] }) {
  const tables = ['categoryApp', 'newApp', 'appRule', 'appAllowance', 'appIcon'].map((name) => defaultDatabase[name])

  await sequelize.query('PRAGMA foreign_keys = OFF')
  for (const table of tables) await table.sync({ force: true })

  await defaultDatabase.categoryApp.bulkCreate(apps.map(([categoryId, packageName]) => ({ ...family, categoryId, packageName })))
  await defaultDatabase.newApp.bulkCreate(newApps.map((packageName) => ({ ...ofChild, packageName, title: '5Б', section: '', installedAt: '1', deviceId: 'dev001' })))
  await defaultDatabase.appRule.bulkCreate(rules.map((packageName) => ({ ...ofChild, packageName, days: 127, limitMinutes: 30, hidden: false })))
  await defaultDatabase.appIcon.create({ ...family, packageName: OLD, title: '5Б', icon: 'aWNvbg==', versionCode: null })

  const database = {
    ...defaultDatabase,
    device: { findOne: async () => ({ currentUserId: 'chi001' }) },
    user: { findOne: async () => ({ userId: 'chi001' }) },
    category: { findAll: async () => [{ categoryId: 'games1' }, { categoryId: 'study1' }] }
  }
  const cache = {
    ...family, transaction: { legacy: { database, transaction: undefined } },
    categoriesWithModifiedApps: new Set(), replacedPeers: [], incrementTriggeredSyncLevel () {}
  }

  await replacepeer.dispatchReplacePeer({ deviceId: 'dev001', action: { oldPackageName: OLD, newPackageName: NEW }, cache })

  const names = async (table) => (await defaultDatabase[table].findAll()).map((item) => item.packageName).sort()

  return {
    apps: (await defaultDatabase.categoryApp.findAll()).map((item) => [item.categoryId, item.packageName]).sort(),
    newApps: await names('newApp'),
    rules: await names('appRule'),
    titleOfNew: (await defaultDatabase.appIcon.findOne({ where: { packageName: NEW } }))?.title,
    modified: [...cache.categoriesWithModifiedApps].sort()
  }
}

test('a sorted group keeps its category, rule and name under the new id and is not new', async () => {
  assert.deepEqual(await replace({
    apps: [['study1', OLD], ['games1', OLD + '@dev001'], ['games1', OLD + '5'], ['games1', 'com.game']], newApps: [NEW], rules: [OLD]
  }), {
    apps: [['games1', 'com.game'], ['games1', NEW + '@dev001'], ['games1', OLD + '5'], ['study1', NEW]].sort(),
    newApps: [], rules: [NEW], titleOfNew: '5Б', modified: ['games1', 'study1']
  })
})

test('an undecided group stays undecided, once', async () => {
  assert.deepEqual((await replace({ newApps: [OLD] })).newApps, [NEW])
  assert.deepEqual((await replace({ newApps: [OLD, NEW] })).newApps, [NEW])
})

test('what the parent already decided about the new id stays', async () => {
  assert.deepEqual((await replace({ apps: [['games1', OLD], ['study1', NEW]] })).apps, [['study1', NEW]])
})

test('new peers that come one after another make one notice, a replaced one is not counted', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const sent = []
  const notices = new notify.NewPeerNotices(async (notice) => { sent.push(notice) })
  const peer = (id) => ({ familyId: 'fam001', childId: 'chi001', childName: 'Миша', deviceName: 'Y700', packageName: '.peer.tg.' + id, title: 'Чат ' + id })

  for (let id = 1; id <= 7; id++) {
    notices.add(peer(id))
    t.mock.timers.tick(50_000)
  }
  const replaced = (from, to, isNew) => ({ familyId: 'fam001', childId: 'chi001', oldPackageName: '.peer.tg.' + from, newPackageName: '.peer.tg.' + to, isNew })

  notices.replace(replaced(7, 70, false))
  notices.replace(replaced(6, 60, true))
  assert.equal(sent.length, 0)
  t.mock.timers.tick(10_000)
  assert.deepEqual(sent, [{
    kind: 'new-peers', familyId: 'fam001', childId: 'chi001', childName: 'Миша', deviceName: 'Y700',
    count: 6, titles: ['Чат 1', 'Чат 2', 'Чат 3', 'Чат 4', 'Чат 5']
  }])

  // chats that never stop coming do not hold the notice back for more than ten minutes
  for (let id = 1; id <= 14; id++) {
    notices.add(peer(id))
    t.mock.timers.tick(50_000)
  }
  assert.equal(sent.length, 2)
})

test('a notice that was not delivered is repeated with the peers that came since, but not forever', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const counts = []
  let isDown = true
  const notices = new notify.NewPeerNotices(async ({ count }) => { counts.push(count); if (isDown) throw new Error('down') })
  const peer = (id) => ({ familyId: 'fam001', childId: 'chi001', childName: 'Миша', deviceName: 'Y700', packageName: '.peer.tg.' + id, title: 'Чат ' + id })
  const tick = async (ms) => { t.mock.timers.tick(ms); await new Promise((resolve) => setImmediate(resolve)) }

  notices.add(peer(1))
  await tick(60_000)
  notices.add(peer(2))
  isDown = false
  await tick(60_000)
  await tick(3_600_000)
  assert.deepEqual(counts, [1, 2])

  isDown = true
  notices.add(peer(3))
  for (let i = 0; i < 20; i++) await tick(300_000)
  assert.deepEqual(counts, [1, 2, 1, 1, 1, 1, 1])
})

// @tag:child-request-notify
import assert from 'node:assert/strict'
import { test } from 'node:test'
import notify from '../build/function/child-request/notify.js'
import telegram from '../build/function/child-request/telegram.js'

const { sendChildRequestNotices } = notify
const { getTelegramChildRequestText } = telegram

const notice = {
  familyId: 'fam001', requestId: 'req001', childId: 'chi001', childName: 'Миша', deviceName: 'Y700',
  appTitle: 'Roblox', categoryTitle: 'Games', word: 'доиграть уровень'
}

test('Telegram text names the child, the app, the category, the word, the device and the requests panel', () => {
  assert.equal(
    getTelegramChildRequestText(notice, 'https://example.org/console/'),
    'Миша просит Roblox\nКатегория: Games\n«доиграть уровень»\nУстройство: Y700\nhttps://example.org/console/#/requests'
  )
  assert.equal(
    getTelegramChildRequestText({ ...notice, categoryTitle: '', word: '' }, ''),
    'Миша просит Roblox\nУстройство: Y700'
  )
})

test('a failing channel neither rejects nor stops the other channels', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const delivered = []

  await sendChildRequestNotices([notice], [
    async () => { throw new Error('channel down') },
    async (item) => { delivered.push(item.requestId) }
  ])

  assert.deepEqual(delivered, ['req001'])
})

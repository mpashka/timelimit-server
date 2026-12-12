// @tag:child-request-notify
import assert from 'node:assert/strict'
import { test } from 'node:test'
import notify from '../build/function/child-request/notify.js'

const { sendChildRequestNotices } = notify

const notice = {
  familyId: 'fam001', requestId: 'req001', childId: 'chi001', childName: 'Миша', deviceName: 'Y700',
  appTitle: 'Roblox', categoryTitle: 'Games', word: 'доиграть уровень'
}

test('a failing channel neither rejects nor stops the other channels', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const delivered = []

  await sendChildRequestNotices([notice], [
    async () => { throw new Error('channel down') },
    async (item) => { delivered.push(item.requestId) }
  ])

  assert.deepEqual(delivered, ['req001'])
})

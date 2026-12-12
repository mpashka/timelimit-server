// @tag:child-request-notify
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import webhook from '../build/function/child-request/webhook.js'

const { createWebhookChildRequestNotifier } = webhook

const notice = {
  familyId: 'fam001', requestId: 'req001', childId: 'chi001', childName: 'Миша', deviceName: 'Y700',
  appTitle: 'Roblox', categoryTitle: 'Games', word: 'доиграть уровень'
}

test('webhook is off without the url or the secret', () => {
  assert.equal(createWebhookChildRequestNotifier({ url: '', secret: 's' }), null)
  assert.equal(createWebhookChildRequestNotifier({ url: 'http://x/', secret: '' }), null)
})

test('webhook posts the notice with the secret header and rejects on an error answer', async (t) => {
  const received = []
  let status = 204
  const server = createServer((req, res) => {
    let body = ''
    req.on('data', (chunk) => { body += chunk })
    req.on('end', () => {
      received.push({ path: req.url, secret: req.headers['x-child-request-secret'], body: JSON.parse(body) })
      res.statusCode = status
      res.end()
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())

  const notifier = createWebhookChildRequestNotifier({ url: 'http://127.0.0.1:' + server.address().port + '/internal/child-request', secret: 'top' })
  await notifier(notice)
  assert.deepEqual(received, [{ path: '/internal/child-request', secret: 'top', body: notice }])

  status = 403
  await assert.rejects(notifier({ ...notice, childId: 'chi002' }), /answered 403/)
})

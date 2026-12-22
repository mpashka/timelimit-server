// @tag:child-request
import assert from 'node:assert/strict'
import { test } from 'node:test'
import model from '../build/model/childrequest.js'
import serialization from '../build/action/serialization/index.js'

const { getNewChildRequestRefusal, childRequestLifetime, childRequestRepeatAfterDenial } = model
const { parseAppLogicAction, parseParentAction } = serialization

const now = 1790000000000
const request = (packageName, createdAt, answer) => ({
  id: 'req001', packageName, categoryId: '', deviceId: 'dev001', word: '', createdAt,
  expiresAt: createdAt + childRequestLifetime, answer
})
const denied = (at) => ({ kind: 'deny', until: 0, word: '', parentUserId: 'par001', at, repeatAfter: at + childRequestRepeatAfterDenial })

test('one waiting request per app, again after expiry or 30 minutes after a denial', () => {
  const refusal = (existing) => getNewChildRequestRefusal({ existing, packageName: 'com.roblox.client', categoryId: 'gAm3s1', now })

  assert.equal(refusal([]), null)
  assert.notEqual(refusal([request('com.roblox.client', now - 60000)]), null)
  assert.equal(refusal([request('com.other', now - 60000)]), null)
  assert.equal(refusal([request('com.roblox.client', now - childRequestLifetime)]), null)
  assert.notEqual(refusal([request('com.roblox.client', now - 120000, denied(now - 60000))]), null)
  assert.equal(refusal([request('com.roblox.client', now - 3600000, denied(now - childRequestRepeatAfterDenial))]), null)
})

test('a request without an app asks for its category and waits apart from requests for apps', () => {
  const forCategory = (categoryId, createdAt, answer) => ({ ...request('', createdAt, answer), categoryId })
  const refusal = (existing) => getNewChildRequestRefusal({ existing, packageName: '', categoryId: 'gAm3s1', now })

  assert.notEqual(refusal([forCategory('gAm3s1', now - 60000)]), null)
  assert.notEqual(refusal([forCategory('gAm3s1', now - 120000, denied(now - 60000))]), null)
  assert.equal(refusal([forCategory('v1de0s', now - 60000)]), null)
  assert.equal(refusal([{ ...request('com.roblox.client', now - 60000), categoryId: 'gAm3s1' }]), null)

  const base = { type: 'CREATE_CHILD_REQUEST', requestId: 'req001', word: '' }

  assert.doesNotThrow(() => parseAppLogicAction({ ...base, packageName: '', categoryId: 'gAm3s1' }))
  assert.throws(() => parseAppLogicAction({ ...base, packageName: '', categoryId: '' }))
})

test('an answer carries until exactly when it allows', () => {
  const base = { type: 'ANSWER_CHILD_REQUEST', requestId: 'req001', word: '' }

  assert.doesNotThrow(() => parseParentAction({ ...base, answer: 'app', until: now }))
  assert.doesNotThrow(() => parseParentAction({ ...base, answer: 'deny', until: 0 }))
  assert.throws(() => parseParentAction({ ...base, answer: 'deny', until: now }))
  assert.throws(() => parseParentAction({ ...base, answer: 'category', until: 0 }))
})

// @tag:new-app-report
import assert from 'node:assert/strict'
import { test } from 'node:test'
import appspecifier from '../build/model/appspecifier.js'

const { appLevelNamesOnDevice, isNewAppDecidedBy, parseAppSpecifier } = appspecifier

test('a category app name splits into package, activity and device as on the tablet', () => {
  assert.deepEqual(parseAppSpecifier('com.roblox.client'), { packageName: 'com.roblox.client', activityName: null, deviceId: null })
  assert.deepEqual(parseAppSpecifier('com.roblox.client@dev001'), { packageName: 'com.roblox.client', activityName: null, deviceId: 'dev001' })
  assert.deepEqual(parseAppSpecifier('com.roblox.client:.Main'), { packageName: 'com.roblox.client', activityName: '.Main', deviceId: null })
  assert.deepEqual(parseAppSpecifier('com.roblox.client:.Main@dev001'), { packageName: 'com.roblox.client', activityName: '.Main', deviceId: 'dev001' })
})

test('assigning pkg@D decides the new app reported by D, but not the one reported by another tablet', () => {
  const newApp = { packageName: 'com.roblox.client', deviceId: 'dev001' }

  assert.equal(isNewAppDecidedBy({ ...newApp, names: ['com.roblox.client@dev001'] }), true)
  assert.equal(isNewAppDecidedBy({ ...newApp, names: ['com.roblox.client'] }), true)
  assert.equal(isNewAppDecidedBy({ ...newApp, names: ['com.roblox.client@dev002'] }), false)
  assert.equal(isNewAppDecidedBy({ ...newApp, names: ['com.roblox.client:.Main'] }), false)
  assert.equal(isNewAppDecidedBy({ ...newApp, names: ['com.roblox'] }), false)
})

test('REPORT_NEW_APP from D sees a category given to the app for all tablets or only for D', () => {
  assert.deepEqual(appLevelNamesOnDevice({ packageName: 'com.roblox.client', deviceId: 'dev001' }), ['com.roblox.client', 'com.roblox.client@dev001'])
})

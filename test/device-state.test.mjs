// @tag:device-state
import assert from 'node:assert/strict'
import { test } from 'node:test'
import deviceState from '../build/function/device-state/index.js'

const { getDeviceStates, reportDeviceConnected, reportDeviceDisconnected, reportForegroundApp } = deviceState
const minutes = (count) => count * 60_000

test('a device with an open websocket is seen now, without syncs and app switches', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: minutes(0) })
  reportDeviceConnected('fam001', 'dev001')
  t.mock.timers.tick(minutes(30))

  assert.deepEqual(getDeviceStates('fam001', ['dev001']), [{ deviceId: 'dev001', seen: minutes(30), app: '', appSince: 0 }])
  reportDeviceDisconnected('fam001', 'dev001')
})

test('the app stays as reported while the websocket keeps the device seen', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: minutes(0) })
  reportForegroundApp('fam002', 'dev001', 'com.mojang.minecraftpe')
  reportDeviceConnected('fam002', 'dev001')
  t.mock.timers.tick(minutes(10))

  assert.deepEqual(getDeviceStates('fam002', ['dev001']), [{ deviceId: 'dev001', seen: minutes(10), app: 'com.mojang.minecraftpe', appSince: 0 }])
  reportDeviceDisconnected('fam002', 'dev001')
})

test('seen stops at the moment the last websocket of the device closes', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: minutes(0) })
  reportDeviceConnected('fam003', 'dev001')
  reportDeviceConnected('fam003', 'dev001')
  t.mock.timers.tick(minutes(5))
  reportDeviceDisconnected('fam003', 'dev001')
  t.mock.timers.tick(minutes(5))
  assert.equal(getDeviceStates('fam003', ['dev001'])[0].seen, minutes(10))

  reportDeviceDisconnected('fam003', 'dev001')
  t.mock.timers.tick(minutes(5))
  assert.equal(getDeviceStates('fam003', ['dev001'])[0].seen, minutes(10))
})

test('a device never seen and not connected has no state', () => {
  assert.deepEqual(getDeviceStates('fam004', ['dev001']), [])
})

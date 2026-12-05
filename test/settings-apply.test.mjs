// @tag:settings-apply
import assert from 'node:assert/strict'
import { test } from 'node:test'
import status from '../build/function/parent/settings-apply-status.js'

const { settingsApplyStatus } = status

const cli = 'cli001'
const devices = [
  { deviceId: 'tab001', name: 'Study', lastConnectivity: '1764936000000' },
  { deviceId: 'tab002', name: 'Games', lastConnectivity: '1764936000000' },
  { deviceId: 'tab003', name: 'Old', lastConnectivity: '1764936000000' }
]

test('a pong to the asking device is applied, its own ping is pending, the opposite direction or another stamp is unknown', () => {
  const result = settingsApplyStatus({
    senderDeviceId: cli,
    settingsStamp: '000042',
    devices,
    pings: [
      { type: 2, receiverDeviceId: cli, senderDeviceId: 'tab001', token: '000042' },
      { type: 1, receiverDeviceId: 'tab002', senderDeviceId: cli, token: '000042' },
      { type: 2, receiverDeviceId: 'tab003', senderDeviceId: cli, token: '000042' },
      { type: 1, receiverDeviceId: cli, senderDeviceId: 'tab003', token: '000042' },
      { type: 2, receiverDeviceId: cli, senderDeviceId: 'tab003', token: '000041' }
    ],
    seen: [{ deviceId: 'tab002', seen: 1764950400000 }]
  })

  assert.deepEqual(result, {
    applied: false,
    devices: [
      { deviceId: 'tab001', name: 'Study', state: 'applied' },
      { deviceId: 'tab002', name: 'Games', state: 'pending', seen: 1764950400000, seenRounded: false },
      { deviceId: 'tab003', name: 'Old', state: 'unknown', seen: 1764936000000, seenRounded: true }
    ]
  })
})

test('applied as a whole needs at least one device and every device applied', () => {
  const pong = { type: 2, receiverDeviceId: cli, senderDeviceId: 'tab001', token: '000042' }

  assert.equal(settingsApplyStatus({ senderDeviceId: cli, settingsStamp: '000042', devices: [devices[0]], pings: [pong], seen: [] }).applied, true)
  assert.equal(settingsApplyStatus({ senderDeviceId: cli, settingsStamp: '000042', devices: [], pings: [pong], seen: [] }).applied, false)
})

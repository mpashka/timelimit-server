/*
 * server component for the TimeLimit App
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, version 3 of the License.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { types as pingTypes } from '../../database/ping'

export type SettingsApplyState = 'applied' | 'pending' | 'unknown'

export interface SettingsApplyDevice {
  deviceId: string
  name: string
  state: SettingsApplyState
  seen?: number
  seenRounded?: boolean
}

// @tag:settings-apply
// A PONG with the stamp means the device wrote the settings it got together with the PING
// in one database transaction; the PING row stays until that PONG arrives
export function settingsApplyStatus ({ senderDeviceId, settingsStamp, devices, pings, seen }: {
  // the device whose token asks: it sent the pings
  senderDeviceId: string
  settingsStamp: string
  devices: Array<{ deviceId: string, name: string, lastConnectivity: string }>
  pings: Array<{ receiverDeviceId: string, senderDeviceId: string, type: number, token: string }>
  // from the memory of the process, exact
  seen: Array<{ deviceId: string, seen: number }>
}): { applied: boolean, devices: Array<SettingsApplyDevice> } {
  const has = (type: number, receiverDeviceId: string, fromDeviceId: string) => pings.some((ping) =>
    ping.type === type && ping.receiverDeviceId === receiverDeviceId &&
    ping.senderDeviceId === fromDeviceId && ping.token === settingsStamp
  )

  const result = devices.map(({ deviceId, name, lastConnectivity }): SettingsApplyDevice => {
    if (has(pingTypes.pong, senderDeviceId, deviceId)) return { deviceId, name, state: 'applied' }

    const state = has(pingTypes.ping, deviceId, senderDeviceId) ? 'pending' : 'unknown'
    const exact = seen.find((item) => item.deviceId === deviceId)

    return exact
      ? { deviceId, name, state, seen: exact.seen, seenRounded: false }
      : { deviceId, name, state, seen: parseInt(lastConnectivity, 10), seenRounded: true }
  })

  return {
    applied: result.length > 0 && result.every((device) => device.state === 'applied'),
    devices: result
  }
}

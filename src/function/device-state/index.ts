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
import { ConnectedDevicesManager } from '../../connected-devices'
import { ServerDeviceState } from '../../object/serverdatastatus'

// @tag:device-state
// ponytail: kept in the memory of this one process; after a restart a device is online again once
// its websocket reconnects, the app is unknown until it changes; move to a table when the server
// runs more than one process
const states = new Map<string, Map<string, ServerDeviceState>>()
// open websockets of devices: a device with one is online without syncing; a second counter next
// to the websocket's own, which is not reachable from the sync and parent handlers
const sockets = new ConnectedDevicesManager()

function stateOf (familyId: string, deviceId: string): ServerDeviceState {
  let family = states.get(familyId)

  if (!family) {
    family = new Map()
    states.set(familyId, family)
  }

  let state = family.get(deviceId)

  if (!state) {
    state = { deviceId, seen: 0, app: '', appSince: 0 }
    family.set(deviceId, state)
  }

  return state
}

export function reportDeviceSeen (familyId: string, deviceId: string) {
  stateOf(familyId, deviceId).seen = Date.now()
}

export function reportDeviceConnected (familyId: string, deviceId: string) {
  sockets.reportDeviceConnected({ key: ConnectedDevicesManager.buildKey({ familyId, deviceId }) })
}

export function reportDeviceDisconnected (familyId: string, deviceId: string) {
  const key = ConnectedDevicesManager.buildKey({ familyId, deviceId })

  sockets.reportDeviceDisconnected({ key })
  if (!sockets.isDeviceConnected({ key })) reportDeviceSeen(familyId, deviceId)
}

export function reportForegroundApp (familyId: string, deviceId: string, packageName: string) {
  const state = stateOf(familyId, deviceId)
  const now = Date.now()

  state.seen = now

  if (state.app !== packageName) {
    state.app = packageName
    state.appSince = now
  }
}

// a device with an open websocket is seen now: a websocket without app switches and syncs stays
// open for hours, and clients count a device online by the age of seen
export function getDeviceStates (familyId: string, deviceIds: Array<string>): Array<ServerDeviceState> {
  const family = states.get(familyId)
  const now = Date.now()

  return deviceIds.flatMap((deviceId) => {
    const state = family?.get(deviceId)

    if (sockets.isDeviceConnected({ key: ConnectedDevicesManager.buildKey({ familyId, deviceId }) })) {
      return [{ ...(state ?? { deviceId, app: '', appSince: 0 }), seen: now }]
    }

    return state ? [{ ...state }] : []
  })
}

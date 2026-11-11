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

import { UpdateDeviceLauncherAction } from '../../../../action'
import { Cache } from '../cache'
import { MissingDeviceException } from '../exception/missing-item'

// @tag:child-homescreen
export async function dispatchUpdateDeviceLauncher ({ action, cache }: {
  action: UpdateDeviceLauncherAction
  cache: Cache
}) {
  const where = { familyId: cache.familyId, deviceId: action.deviceId }
  const oldDevice = await cache.transaction.legacy.database.device.findOne({
    transaction: cache.transaction.legacy.transaction,
    where
  })

  if (!oldDevice) {
    throw new MissingDeviceException()
  }

  if (oldDevice.launcher === action.packageName) return

  await cache.transaction.legacy.database.device.update({ launcher: action.packageName }, {
    transaction: cache.transaction.legacy.transaction,
    where
  })

  cache.invalidiateDeviceList = true
  cache.incrementTriggeredSyncLevel(1)
  cache.incrementTargetedTriggeredSyncLevel(action.deviceId, 2)
}

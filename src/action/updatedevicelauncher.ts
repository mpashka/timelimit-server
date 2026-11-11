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
import { ParentAction } from './basetypes'
import { InvalidActionParameterException } from './meta/exception'
import { assertIdWithinFamily } from './meta/util'

const actionType = 'UpdateDeviceLauncherAction'

// @tag:child-homescreen
export class UpdateDeviceLauncherAction extends ParentAction {
  readonly deviceId: string
  readonly packageName: string

  constructor ({ deviceId, packageName }: Omit<SerializedUpdateDeviceLauncherAction, 'type'>) {
    super()

    assertIdWithinFamily({ actionType, field: 'deviceId', value: deviceId })

    if (packageName.length > 256) {
      throw new InvalidActionParameterException({ actionType, staticMessage: 'packageName must be at most 256 chars' })
    }

    this.deviceId = deviceId
    this.packageName = packageName
  }

  static parse = ({ deviceId, packageName }: SerializedUpdateDeviceLauncherAction) => (
    new UpdateDeviceLauncherAction({ deviceId, packageName })
  )
}

export interface SerializedUpdateDeviceLauncherAction {
  type: 'UPDATE_DEVICE_LAUNCHER'
  deviceId: string
  packageName: string
}

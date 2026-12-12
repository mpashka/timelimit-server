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

export interface AppSpecifier {
  packageName: string
  activityName: string | null
  deviceId: string | null
}

// @tag:new-app-report
// pkg[:activity][@deviceId] must parse as AppSpecifier.decode does on the tablet, or the server and the tablet disagree on the category
export function parseAppSpecifier (input: string): AppSpecifier {
  const activityIndex = input.indexOf(':')
  const deviceIndex = input.indexOf('@', Math.max(activityIndex, 0))
  const packageNameEnd = activityIndex !== -1 ? activityIndex : deviceIndex

  return {
    packageName: packageNameEnd === -1 ? input : input.substring(0, packageNameEnd),
    activityName: activityIndex === -1 ? null : input.substring(activityIndex + 1, deviceIndex === -1 ? input.length : deviceIndex),
    deviceId: deviceIndex === -1 ? null : input.substring(deviceIndex + 1)
  }
}

// @tag:new-app-report
export const appLevelNamesOnDevice = ({ packageName, deviceId }: { packageName: string, deviceId: string }) =>
  [packageName, packageName + '@' + deviceId]

// @tag:new-app-report
export const isNewAppDecidedBy = ({ names, packageName, deviceId }: { names: Array<string>, packageName: string, deviceId: string }) =>
  names.map(parseAppSpecifier).some((item) =>
    item.packageName === packageName && item.activityName === null && (item.deviceId === null || item.deviceId === deviceId)
  )

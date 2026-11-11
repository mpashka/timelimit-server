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
import * as Sequelize from 'sequelize'
import { familyIdColumn, idWithinFamilyColumn, timestampColumn } from './columns'
import { SequelizeAttributes } from './types'

const packageNameColumn = { type: Sequelize.STRING(256), allowNull: false }

// @tag:app-rule
export interface AppRuleAttributes {
  familyId: string
  userId: string
  packageName: string
  days: number
  limitMinutes: number
  hidden: boolean // @tag:app-hidden
}

export type AppRuleModel = Sequelize.Model<AppRuleAttributes> & AppRuleAttributes
export type AppRuleModelStatic = typeof Sequelize.Model & {
  new (values?: object, options?: Sequelize.BuildOptions): AppRuleModel;
}

export const createAppRuleModel = (sequelize: Sequelize.Sequelize): AppRuleModelStatic => sequelize.define('AppRule', {
  familyId: { ...familyIdColumn, primaryKey: true },
  userId: { ...idWithinFamilyColumn, primaryKey: true },
  packageName: { ...packageNameColumn, primaryKey: true },
  days: { type: Sequelize.INTEGER, allowNull: false },
  limitMinutes: { type: Sequelize.INTEGER, allowNull: false },
  hidden: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false }
} satisfies SequelizeAttributes<AppRuleAttributes>) as AppRuleModelStatic

// @tag:app-usage
export interface AppUsageAttributes {
  familyId: string
  deviceId: string
  day: number
  packageName: string
  userId: string
  ms: string
}

export type AppUsageModel = Sequelize.Model<AppUsageAttributes> & AppUsageAttributes
export type AppUsageModelStatic = typeof Sequelize.Model & {
  new (values?: object, options?: Sequelize.BuildOptions): AppUsageModel;
}

export const createAppUsageModel = (sequelize: Sequelize.Sequelize): AppUsageModelStatic => sequelize.define('AppUsage', {
  familyId: { ...familyIdColumn, primaryKey: true },
  deviceId: { ...idWithinFamilyColumn, primaryKey: true },
  day: { type: Sequelize.INTEGER, allowNull: false, primaryKey: true },
  packageName: { ...packageNameColumn, primaryKey: true },
  userId: { ...idWithinFamilyColumn },
  ms: { ...timestampColumn }
} satisfies SequelizeAttributes<AppUsageAttributes>) as AppUsageModelStatic

// @tag:new-app
export interface NewAppAttributes {
  familyId: string
  userId: string
  packageName: string
  title: string
  section: string
  installedAt: string
  deviceId: string
}

export type NewAppModel = Sequelize.Model<NewAppAttributes> & NewAppAttributes
export type NewAppModelStatic = typeof Sequelize.Model & {
  new (values?: object, options?: Sequelize.BuildOptions): NewAppModel;
}

export const createNewAppModel = (sequelize: Sequelize.Sequelize): NewAppModelStatic => sequelize.define('NewApp', {
  familyId: { ...familyIdColumn, primaryKey: true },
  userId: { ...idWithinFamilyColumn, primaryKey: true },
  packageName: { ...packageNameColumn, primaryKey: true },
  title: { type: Sequelize.STRING(100), allowNull: false },
  section: { type: Sequelize.STRING(32), allowNull: false },
  installedAt: { ...timestampColumn },
  deviceId: { ...idWithinFamilyColumn }
} satisfies SequelizeAttributes<NewAppAttributes>) as NewAppModelStatic

// @tag:app-icon
export interface AppIconAttributes {
  familyId: string
  packageName: string
  title: string
  icon: string
  versionCode: string | null
}

export type AppIconModel = Sequelize.Model<AppIconAttributes> & AppIconAttributes
export type AppIconModelStatic = typeof Sequelize.Model & {
  new (values?: object, options?: Sequelize.BuildOptions): AppIconModel;
}

export const createAppIconModel = (sequelize: Sequelize.Sequelize): AppIconModelStatic => sequelize.define('AppIcon', {
  familyId: { ...familyIdColumn, primaryKey: true },
  packageName: { ...packageNameColumn, primaryKey: true },
  title: { type: Sequelize.STRING(100), allowNull: false },
  icon: { type: Sequelize.TEXT, allowNull: false },
  versionCode: { type: Sequelize.BIGINT, allowNull: true }
} satisfies SequelizeAttributes<AppIconAttributes>) as AppIconModelStatic

// @tag:app-icon @tag:app-service
export interface AppIconDeviceAttributes {
  familyId: string
  deviceId: string
  packageName: string
}

export type AppIconDeviceModel = Sequelize.Model<AppIconDeviceAttributes> & AppIconDeviceAttributes
export type AppIconDeviceModelStatic = typeof Sequelize.Model & {
  new (values?: object, options?: Sequelize.BuildOptions): AppIconDeviceModel;
}

export const createAppIconDeviceModel = (sequelize: Sequelize.Sequelize): AppIconDeviceModelStatic => sequelize.define('AppIconDevice', {
  familyId: { ...familyIdColumn, primaryKey: true },
  deviceId: { ...idWithinFamilyColumn, primaryKey: true },
  packageName: { ...packageNameColumn, primaryKey: true }
} satisfies SequelizeAttributes<AppIconDeviceAttributes>) as AppIconDeviceModelStatic

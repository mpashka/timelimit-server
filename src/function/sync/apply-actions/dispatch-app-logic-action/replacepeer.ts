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
import { ReplacePeerAction } from '../../../../action'
import { parseAppSpecifier } from '../../../../model/appspecifier'
import { Cache } from '../cache'
import { requireChildOfDevice } from './newui'

/**
 * The messenger gave a chat a new id (a Telegram group became a supergroup): everything the parent decided
 * about the old one goes over to the new one. What is already decided about the new one stays.
 */
// @tag:messenger-peer
// ponytail: the time per app of the past days stays under the old id; the time of the category is not affected
export async function dispatchReplacePeer ({ deviceId, action, cache }: { deviceId: string, action: ReplacePeerAction, cache: Cache }) {
  const { familyId } = cache
  const { oldPackageName, newPackageName } = action
  const childId = await requireChildOfDevice(cache, deviceId)
  const database = cache.transaction.legacy.database
  const transaction = cache.transaction.legacy.transaction

  const categoryIds = (await database.category.findAll({ where: { familyId, childId }, attributes: ['categoryId'], transaction }))
    .map((item) => item.categoryId)
  const assigned = (await database.categoryApp.findAll({
    where: {
      familyId,
      categoryId: { [Sequelize.Op.in]: categoryIds },
      [Sequelize.Op.or]: [oldPackageName, newPackageName].flatMap((name) => [{ packageName: name }, { packageName: { [Sequelize.Op.startsWith]: name + '@' } }])
    },
    transaction
  })).map(({ categoryId, packageName }) => ({ categoryId, packageName, peer: parseAppSpecifier(packageName).packageName }))
  const ofOld = assigned.filter((item) => item.peer === oldPackageName)
  const isNewDecided = assigned.some((item) => item.peer === newPackageName)

  for (const { categoryId, packageName } of ofOld) {
    await database.categoryApp.destroy({ where: { familyId, categoryId, packageName }, transaction })

    if (!isNewDecided) {
      await database.categoryApp.create({ familyId, categoryId, packageName: newPackageName + packageName.substring(oldPackageName.length) }, { transaction })
    }

    cache.categoriesWithModifiedApps.add(categoryId)
  }

  const wherePeer = (packageName: string) => ({ familyId, userId: childId, packageName })

  // the row of the old one moves while nobody decided; the new one is not new if the old one was decided
  const oldNewApp = await database.newApp.findOne({ where: wherePeer(oldPackageName), transaction })

  if (oldNewApp) {
    const { title, section, installedAt, deviceId: reportedBy } = oldNewApp

    await oldNewApp.destroy({ transaction })

    if (!isNewDecided && ofOld.length === 0) {
      await database.newApp.findOrCreate({ where: wherePeer(newPackageName), defaults: { ...wherePeer(newPackageName), title, section, installedAt, deviceId: reportedBy }, transaction })
    }
  }

  if (ofOld.length > 0) await database.newApp.destroy({ where: wherePeer(newPackageName), transaction })

  const rule = await database.appRule.findOne({ where: wherePeer(oldPackageName), transaction })

  if (rule) {
    const { days, limitMinutes, hidden } = rule

    await rule.destroy({ transaction })
    await database.appRule.findOrCreate({ where: wherePeer(newPackageName), defaults: { ...wherePeer(newPackageName), days, limitMinutes, hidden }, transaction })
  }

  const allowance = await database.appAllowance.findOne({ where: wherePeer(oldPackageName), transaction })

  if (allowance) {
    const { until } = allowance

    await allowance.destroy({ transaction })
    await database.appAllowance.findOrCreate({ where: wherePeer(newPackageName), defaults: { ...wherePeer(newPackageName), until }, transaction })
  }

  // the old icon stays: the time of the past days is still shown under the old id
  const icon = await database.appIcon.findOne({ where: { familyId, packageName: oldPackageName }, transaction })

  if (icon) {
    await database.appIcon.findOrCreate({
      where: { familyId, packageName: newPackageName },
      defaults: { familyId, packageName: newPackageName, title: icon.title, icon: icon.icon, versionCode: icon.versionCode },
      transaction
    })
  }

  cache.replacedPeers.push({ familyId, childId, packageName: oldPackageName }, { familyId, childId, packageName: newPackageName })
  cache.invalidiateUserList = true
  cache.incrementTriggeredSyncLevel(2)
}

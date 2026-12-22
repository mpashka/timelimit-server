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
import { Database, Transaction } from '../../database'
import { isCategoryRequest } from '../../model/childrequest'
import { webhookChildRequestNotifier } from './webhook'

export interface ChildRequestNotice {
  familyId: string
  requestId: string
  childId: string
  childName: string
  deviceName: string
  /** empty when the child asks for the whole category */
  appTitle: string
  categoryTitle: string
  word: string
}

export type ChildRequestNotifier = (notice: ChildRequestNotice) => Promise<void>

// @tag:child-request-notify
// ponytail: only the webhook — the parent console BFF behind it sends to Telegram and Web Push by the family's settings; FCM goes into this list when it exists
export const childRequestNotifiers: Array<ChildRequestNotifier> = [webhookChildRequestNotifier].filter((item): item is ChildRequestNotifier => item !== null)

// @tag:child-request-notify
export async function getChildRequestNotice ({ database, transaction, familyId, requestId, childId, deviceId, packageName, categoryId, word }: {
  database: Database
  transaction: Transaction
  familyId: string
  requestId: string
  childId: string
  deviceId: string
  packageName: string
  categoryId: string
  word: string
}): Promise<ChildRequestNotice> {
  const child = await database.user.findOne({ where: { familyId, userId: childId }, attributes: ['name'], transaction })
  const device = await database.device.findOne({ where: { familyId, deviceId }, attributes: ['name'], transaction })
  const app = isCategoryRequest({ packageName })
    ? null
    : await database.appIcon.findOne({ where: { familyId, packageName }, attributes: ['title'], transaction })
  const category = categoryId === ''
    ? null
    : await database.category.findOne({ where: { familyId, categoryId }, attributes: ['title'], transaction })

  return {
    familyId,
    requestId,
    childId,
    childName: child?.name || childId,
    deviceName: device?.name || deviceId,
    appTitle: app?.title || packageName,
    categoryTitle: category?.title || (isCategoryRequest({ packageName }) ? categoryId : ''),
    word
  }
}

// @tag:child-request-notify
// never rejects: Sequelize awaits afterCommit hooks inside commit() and would fail the sync on a rejection
export async function sendChildRequestNotices (notices: Array<ChildRequestNotice>, notifiers: Array<ChildRequestNotifier> = childRequestNotifiers): Promise<void> {
  await Promise.all(notices.flatMap((notice) => notifiers.map(async (notifier) => {
    try {
      await notifier(notice)
    } catch (ex) {
      console.warn('failure while notifying parents about child request ' + notice.requestId, ex)
    }
  })))
}

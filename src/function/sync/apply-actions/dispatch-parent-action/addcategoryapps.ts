/*
 * server component for the TimeLimit App
 * Copyright (C) 2019 - 2026 Jonas Lochmann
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
import { AddCategoryAppsAction } from '../../../../action'
import { CategoryAppAttributes } from '../../../../database/categoryapp'
import { isNewAppDecidedBy, parseAppSpecifier } from '../../../../model/appspecifier'
import { getCategoryWithParentCategories, GetParentCategoriesException } from '../../../../util/category'
import { Cache } from '../cache'
import { SourceUserNotFoundException } from '../exception/illegal-state'
import { MissingCategoryException } from '../exception/missing-item'
import { CanNotModifyOtherUsersBySelfLimitationException, SelfLimitationException } from '../exception/self-limit'

export async function dispatchAddCategoryApps ({ action, cache, fromChildSelfLimitAddChildUserId }: {
  action: AddCategoryAppsAction
  cache: Cache
  fromChildSelfLimitAddChildUserId: string | null
}) {
  const categoryEntryUnsafe = await cache.transaction.legacy.database.category.findOne({
    where: {
      familyId: cache.familyId,
      categoryId: action.categoryId
    },
    transaction: cache.transaction.legacy.transaction,
    attributes: ['childId']
  })

  if (!categoryEntryUnsafe) {
    throw new MissingCategoryException()
  }

  const { childId } = categoryEntryUnsafe

  if (fromChildSelfLimitAddChildUserId !== null) {
    if (childId !== fromChildSelfLimitAddChildUserId) {
      throw new CanNotModifyOtherUsersBySelfLimitationException()
    }
  }

  const categoriesOfSameChild = (await cache.transaction.legacy.database.category.findAll({
    where: {
      familyId: cache.familyId,
      childId
    },
    attributes: ['categoryId', 'parentCategoryId'],
    transaction: cache.transaction.legacy.transaction
  })).map((item) => ({
    categoryId: item.categoryId,
    parentCategoryId: item.parentCategoryId
  }))

  const userCategoryIds = categoriesOfSameChild.map((item) => item.categoryId)

  const oldCategories = (await cache.transaction.legacy.database.categoryApp.findAll({
    attributes: [ 'categoryId' ],
    group: [ 'categoryId' ],
    where: {
      familyId: cache.familyId,
      categoryId: {
        [Sequelize.Op.in]: userCategoryIds
      },
      packageName: {
        [Sequelize.Op.in]: action.packageNames
      }
    },
    transaction: cache.transaction.legacy.transaction
  })).map((item) => item.categoryId)

  if (fromChildSelfLimitAddChildUserId !== null) {
    for (let i = 0; i < action.packageNames.length; i++) {
      const packageName = action.packageNames[i]

      if (packageName.indexOf('@') !== -1) {
        throw new SelfLimitationException({
          staticMessage: 'can not do device specific assignments as child'
        })
      }
    }

    try {
      const parentCategoriesOfTargetCategory = getCategoryWithParentCategories(categoriesOfSameChild, action.categoryId)
      const userEntryUnsafe = await cache.transaction.legacy.database.user.findOne({
        attributes: [ 'categoryForNotAssignedApps' ],
        where: {
          familyId: cache.familyId,
          userId: fromChildSelfLimitAddChildUserId
        },
        transaction: cache.transaction.legacy.transaction
      })

      if (!userEntryUnsafe) {
        throw new SourceUserNotFoundException()
      }

      const userEntry = { categoryForNotAssignedApps: userEntryUnsafe.categoryForNotAssignedApps }
      const validatedDefaultCategoryId = categoriesOfSameChild.find((item) => item.categoryId === userEntry.categoryForNotAssignedApps)?.categoryId
      const allowUnassignedElements = validatedDefaultCategoryId !== undefined &&
        parentCategoriesOfTargetCategory.indexOf(validatedDefaultCategoryId) !== -1

      const assertCanAddApp = async (packageName: string, isApp: boolean) => {
        const categoryAppEntryUnsafe = await cache.transaction.legacy.database.categoryApp.findOne({
          attributes: [ 'categoryId' ],
          where: {
            familyId: cache.familyId,
            categoryId: {
              [Sequelize.Op.in]: userCategoryIds
            },
            packageName: packageName
          },
          transaction: cache.transaction.legacy.transaction
        })

        const categoryAppEntry = categoryAppEntryUnsafe ? { categoryId: categoryAppEntryUnsafe.categoryId } : null

        if (categoryAppEntry === null) {
          if ((isApp && allowUnassignedElements) || (!isApp)) {
            // allow
          } else {
            throw new SelfLimitationException({
              staticMessage: 'can not assign apps without category as child'
            })
          }
        } else {
          if (parentCategoriesOfTargetCategory.indexOf(categoryAppEntry.categoryId) !== -1) {
            // allow
          } else {
            throw new SelfLimitationException({
              staticMessage: 'can not add app which is not contained in the parent category as child'
            })
          }
        }
      }

      for (let i = 0; i < action.packageNames.length; i++) {
        const packageName = action.packageNames[i]

        if (packageName.indexOf(':') !== -1) {
          await assertCanAddApp(packageName.substring(0, packageName.indexOf(':')), true)
          await assertCanAddApp(packageName, false)
        } else {
          await assertCanAddApp(packageName, true)
        }
      }
    } catch (ex) {
      if (ex instanceof GetParentCategoriesException) {
        throw new MissingCategoryException()
      } else throw ex
    }
  }

  if (oldCategories.length > 0) {
    await cache.transaction.legacy.database.categoryApp.destroy({
      where: {
        familyId: cache.familyId,
        categoryId: {
          [Sequelize.Op.in]: categoriesOfSameChild.map((item) => item.categoryId)
        },
        packageName: {
          [Sequelize.Op.in]: action.packageNames
        }
      },
      transaction: cache.transaction.legacy.transaction
    })
  }

  await cache.transaction.legacy.database.categoryApp.bulkCreate(
    action.packageNames.map((packageName): CategoryAppAttributes => ({
      familyId: cache.familyId,
      categoryId: action.categoryId,
      packageName
    })),
    {
      transaction: cache.transaction.legacy.transaction
    }
  )

  // @tag:new-app @tag:new-app-report
  // ponytail: NewApps keeps one row per child and package with the last reporting device, so pkg@D
  // decides the row only when D reported it last; a per-device row would be needed to be exact
  const newApps = await cache.transaction.legacy.database.newApp.findAll({
    attributes: ['packageName', 'deviceId'],
    where: {
      familyId: cache.familyId,
      userId: childId,
      packageName: { [Sequelize.Op.in]: [...new Set(action.packageNames.map((name) => parseAppSpecifier(name).packageName))] }
    },
    transaction: cache.transaction.legacy.transaction
  })
  const decided = newApps
    .filter((item) => isNewAppDecidedBy({ names: action.packageNames, packageName: item.packageName, deviceId: item.deviceId }))
    .map((item) => item.packageName)

  if (decided.length > 0) {
    await cache.transaction.legacy.database.newApp.destroy({
      where: { familyId: cache.familyId, userId: childId, packageName: { [Sequelize.Op.in]: decided } },
      transaction: cache.transaction.legacy.transaction
    })

    cache.invalidiateUserList = true
  }

  oldCategories.forEach((categoryId) => cache.categoriesWithModifiedApps.add(categoryId))
  cache.categoriesWithModifiedApps.add(action.categoryId)
  cache.incrementTriggeredSyncLevel(2)
}

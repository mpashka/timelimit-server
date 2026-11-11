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

import { DataTypes, QueryInterface, Sequelize, Transaction } from 'sequelize'
import { attributesVersion17 as deviceAttributes } from '../../device'

// @tag:child-homescreen @tag:app-hidden
export async function up (queryInterface: QueryInterface, sequelize: Sequelize) {
  await sequelize.transaction({
    type: Transaction.TYPES.EXCLUSIVE
  }, async (transaction) => {
    await queryInterface.addColumn('Devices', 'launcher', {
      ...deviceAttributes.launcher
    }, {
      transaction
    })

    await queryInterface.addColumn('AppRules', 'hidden', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    }, {
      transaction
    })
  })
}

export async function down (queryInterface: QueryInterface, sequelize: Sequelize) {
  await sequelize.transaction({
    type: Transaction.TYPES.EXCLUSIVE
  }, async (transaction) => {
    await queryInterface.removeColumn('AppRules', 'hidden', { transaction })
    await queryInterface.removeColumn('Devices', 'launcher', { transaction })
  })
}

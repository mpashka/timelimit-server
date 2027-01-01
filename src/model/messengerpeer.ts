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

// @tag:messenger-peer
// A MessengerPeer — one account or one group in one messenger — is assigned to categories like an app,
// under a pseudo package name: .peer.<messenger>.<id>
const messengerPeerPattern = /^\.peer\.([a-z]+)\.[A-Za-z0-9_.-]+$/

/** the short name of the messenger, null if this is not a MessengerPeer */
export const messengerOfPeer = (packageName: string): string | null => messengerPeerPattern.exec(packageName)?.[1] ?? null

export const isMessengerPeer = (packageName: string): boolean => messengerOfPeer(packageName) !== null

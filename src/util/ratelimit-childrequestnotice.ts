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
import { RateLimiterAbstract, RateLimiterMemory } from 'rate-limiter-flexible'

const childLimitFiveMinutes: RateLimiterAbstract = new RateLimiterMemory({
  keyPrefix: 'timelimit:childrequestnotice:child:fiveminutes',
  points: 3,
  duration: 60 * 5
})

const childLimitDay: RateLimiterAbstract = new RateLimiterMemory({
  keyPrefix: 'timelimit:childrequestnotice:child:day',
  points: 20,
  duration: 60 * 60 * 24
})

// @tag:messenger-peer
// its own budget: new chats must not use up the notices about requests of the child
const newPeerLimitDay: RateLimiterAbstract = new RateLimiterMemory({
  keyPrefix: 'timelimit:newpeernotice:child:day',
  points: 20,
  duration: 60 * 60 * 24
})

// Telegram allows a bot about 20 messages per minute into one group; the BFF behind the webhook sends there
const channelLimitMinute: RateLimiterAbstract = new RateLimiterMemory({
  keyPrefix: 'timelimit:childrequestnotice:channel:minute',
  points: 20,
  duration: 60
})

// @tag:child-request-notify
export const canSendChildRequestNotice = async ({ channel, familyId, childId }: { channel: string, familyId: string, childId: string }) => {
  const childKey = channel + ':' + familyId + ':' + childId

  try {
    await childLimitFiveMinutes.consume(childKey)
    await childLimitDay.consume(childKey)
    await channelLimitMinute.consume(channel)

    return true
  } catch (ex) {
    return false
  }
}

// @tag:messenger-peer
export const canSendNewPeerNotice = async ({ familyId, childId }: { familyId: string, childId: string }) => {
  try {
    await newPeerLimitDay.consume(familyId + ':' + childId)
    await channelLimitMinute.consume('webhook')

    return true
  } catch (ex) {
    return false
  }
}

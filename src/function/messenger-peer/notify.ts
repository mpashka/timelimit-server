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

import { canSendNewPeerNotice } from '../../util/ratelimit-childrequestnotice'
import { childRequestWebhook, postToWebhook, WebhookConfig } from '../child-request/webhook'

// @tag:messenger-peer @tag:child-request-notify
export interface NewPeer {
  familyId: string
  childId: string
  childName: string
  deviceName: string
  packageName: string
  title: string
}

export interface ReplacedPeer {
  familyId: string
  childId: string
  oldPackageName: string
  newPackageName: string
  /** the parent decided about neither of them */
  isNew: boolean
}

export interface NewPeersNotice {
  kind: 'new-peers'
  familyId: string
  childId: string
  childName: string
  deviceName: string
  /** how many are new; titles has only the first ones */
  count: number
  titles: Array<string>
}

const quietMs = 60 * 1000
const maxWaitMs = 10 * 60 * 1000
const retryMs = 5 * 60 * 1000
const maxFailures = 5
const maxTitles = 5

/**
 * Collects the new peers of a child and sends one notice once no other one came for a minute: the first
 * sign-in into a messenger brings all its chats at once, in many sync requests.
 */
// ponytail: kept in memory, a restart within that minute loses the notice, not the peers — they stay in newApps
export class NewPeerNotices {
  private readonly pending = new Map<string, { since: number, peers: Map<string, NewPeer>, failures: number, timer: NodeJS.Timeout }>()
  private readonly send: (notice: NewPeersNotice) => Promise<void>

  constructor (send: (notice: NewPeersNotice) => Promise<void>) {
    this.send = send
  }

  add (peer: NewPeer) {
    const key = peer.familyId + ':' + peer.childId
    const known = this.pending.get(key)

    const since = known?.since ?? Date.now()
    const peers = known?.peers ?? new Map<string, NewPeer>()
    const wait = Math.max(0, Math.min(quietMs, since + maxWaitMs - Date.now()))

    peers.set(peer.packageName, peer)

    this.schedule(key, { since, peers, failures: known?.failures ?? 0 }, wait)
  }

  /** the peer got another id: it waits under that one while the parent did not decide, otherwise it is not new */
  replace ({ familyId, childId, oldPackageName, newPackageName, isNew }: ReplacedPeer) {
    const peers = this.pending.get(familyId + ':' + childId)?.peers
    const peer = peers?.get(newPackageName) ?? peers?.get(oldPackageName)

    if (!peers || !peer) return

    peers.delete(oldPackageName)
    peers.delete(newPackageName)

    if (isNew) peers.set(newPackageName, { ...peer, packageName: newPackageName })
  }

  private schedule (key: string, item: { since: number, peers: Map<string, NewPeer>, failures: number }, wait: number) {
    clearTimeout(this.pending.get(key)?.timer)

    this.pending.set(key, { ...item, timer: setTimeout(() => { void this.flush(key) }, wait).unref() })
  }

  private async flush (key: string) {
    const item = this.pending.get(key)
    const peers = [...item?.peers.values() ?? []]

    this.pending.delete(key)

    if (!item || peers.length === 0) return

    const { familyId, childId, childName, deviceName } = peers[peers.length - 1]

    try {
      await this.send({
        kind: 'new-peers', familyId, childId, childName, deviceName,
        count: peers.length,
        titles: peers.slice(0, maxTitles).map((item) => item.title)
      })
    } catch (ex) {
      console.warn('failure while notifying parents about new messenger peers', ex)

      const failures = item.failures + 1

      if (failures >= maxFailures) return

      // others may have come while this was being sent
      const later = this.pending.get(key)?.peers ?? new Map<string, NewPeer>()

      this.schedule(key, { since: Date.now(), peers: new Map([...item.peers, ...later]), failures }, retryMs)
    }
  }
}

const sendNewPeersNotice = async (webhook: WebhookConfig, notice: NewPeersNotice) => {
  if (!await canSendNewPeerNotice({ familyId: notice.familyId, childId: notice.childId })) throw new Error('rate limit')

  await postToWebhook(webhook, notice)
}

/** null while no receiver is configured */
export const newPeerNotices: NewPeerNotices | null = childRequestWebhook === null
  ? null
  : new NewPeerNotices((notice) => sendNewPeersNotice(childRequestWebhook as WebhookConfig, notice))

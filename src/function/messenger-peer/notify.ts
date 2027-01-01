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
const maxTitles = 5

/**
 * Collects the new peers of a child and sends one notice once no other one came for a minute: the first
 * sign-in into a messenger brings all its chats at once, in many sync requests.
 */
// ponytail: kept in memory, a restart within that minute loses the notice, not the peers — they stay in newApps
export class NewPeerNotices {
  private readonly pending = new Map<string, { since: number, peers: Map<string, NewPeer>, timer: NodeJS.Timeout }>()
  private readonly send: (notice: NewPeersNotice) => Promise<void>

  constructor (send: (notice: NewPeersNotice) => Promise<void>) {
    this.send = send
  }

  add (peer: NewPeer) {
    const key = peer.familyId + ':' + peer.childId
    const known = this.pending.get(key)

    if (known) clearTimeout(known.timer)

    const since = known?.since ?? Date.now()
    const peers = known?.peers ?? new Map<string, NewPeer>()
    const wait = Math.max(0, Math.min(quietMs, since + maxWaitMs - Date.now()))

    peers.set(peer.packageName, peer)

    this.pending.set(key, { since, peers, timer: setTimeout(() => { void this.flush(key) }, wait).unref() })
  }

  /** the peer was replaced: under neither id is it a new one */
  remove ({ familyId, childId, packageName }: { familyId: string, childId: string, packageName: string }) {
    this.pending.get(familyId + ':' + childId)?.peers.delete(packageName)
  }

  private async flush (key: string) {
    const peers = [...this.pending.get(key)?.peers.values() ?? []]

    this.pending.delete(key)

    if (peers.length === 0) return

    const { familyId, childId, childName, deviceName } = peers[peers.length - 1]

    try {
      await this.send({
        kind: 'new-peers', familyId, childId, childName, deviceName,
        count: peers.length,
        titles: peers.slice(0, maxTitles).map((item) => item.title)
      })
    } catch (ex) {
      console.warn('failure while notifying parents about new messenger peers', ex)
    }
  }
}

const sendNewPeersNotice = async (webhook: WebhookConfig, notice: NewPeersNotice) => {
  if (!await canSendNewPeerNotice({ familyId: notice.familyId, childId: notice.childId })) {
    console.warn('skipped webhook notice about new messenger peers: rate limit')

    return
  }

  await postToWebhook(webhook, notice)
}

/** null while no receiver is configured */
export const newPeerNotices: NewPeerNotices | null = childRequestWebhook === null
  ? null
  : new NewPeerNotices((notice) => sendNewPeersNotice(childRequestWebhook as WebhookConfig, notice))

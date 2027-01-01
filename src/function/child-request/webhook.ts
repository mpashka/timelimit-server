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
import { canSendChildRequestNotice } from '../../util/ratelimit-childrequestnotice'
import type { ChildRequestNotice, ChildRequestNotifier } from './notify'

// the BFF answers after its own Telegram and Web Push sends, each up to 10 s and in parallel
const requestTimeoutMs = 20 * 1000

class WebhookSendException extends Error {}

// @tag:child-request-notify
export interface WebhookConfig { url: string, secret: string }

// @tag:child-request-notify
export async function postToWebhook ({ url, secret }: WebhookConfig, body: object): Promise<void> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Child-Request-Secret': secret },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(requestTimeoutMs)
  })

  if (!response.ok) {
    throw new WebhookSendException('child request webhook ' + url + ' answered ' + response.status + ': ' + await response.text())
  }
}

// @tag:child-request-notify
export function createWebhookChildRequestNotifier ({ url, secret }: WebhookConfig): ChildRequestNotifier | null {
  if (url === '' || secret === '') return null

  return async (notice: ChildRequestNotice) => {
    if (!await canSendChildRequestNotice({ channel: 'webhook', familyId: notice.familyId, childId: notice.childId })) {
      console.warn('skipped webhook notice about child request ' + notice.requestId + ': rate limit')

      return
    }

    await postToWebhook({ url, secret }, notice)

    console.log('sent webhook notice about child request ' + notice.requestId)
  }
}

// @tag:child-request-notify
// ponytail: one receiver for the whole server (the parent console BFF next to it), fits a server of one family
const config: WebhookConfig = {
  url: process.env.CHILD_REQUEST_WEBHOOK_URL || '',
  secret: process.env.CHILD_REQUEST_WEBHOOK_SECRET || ''
}

export const childRequestWebhook: WebhookConfig | null = config.url === '' || config.secret === '' ? null : config
export const webhookChildRequestNotifier = createWebhookChildRequestNotifier(config)

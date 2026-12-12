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

const botToken = process.env.TELEGRAM_BOT_TOKEN || ''
const chatId = process.env.TELEGRAM_CHAT_ID || ''
const parentConsoleUrl = process.env.PARENT_CONSOLE_URL || ''
const requestTimeoutMs = 10 * 1000

// @tag:child-request-notify
export function getTelegramChildRequestText (notice: ChildRequestNotice, consoleUrl: string): string {
  return [
    notice.childName + ' просит ' + notice.appTitle,
    notice.categoryTitle === '' ? null : 'Категория: ' + notice.categoryTitle,
    notice.word === '' ? null : '«' + notice.word + '»',
    'Устройство: ' + notice.deviceName,
    consoleUrl === '' ? null : consoleUrl + '#/requests'
  ].filter((line) => line !== null).join('\n')
}

async function sendTelegramMessage (text: string) {
  const response = await fetch('https://api.telegram.org/bot' + botToken + '/sendMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
    signal: AbortSignal.timeout(requestTimeoutMs)
  })

  if (!response.ok) {
    throw new TelegramSendException('Telegram sendMessage to chat ' + chatId + ' answered ' + response.status + ': ' + await response.text())
  }
}

class TelegramSendException extends Error {}

// @tag:child-request-notify
// ponytail: one chat for the whole server, fits a server of one family; per-family chats need a column in Families
export const telegramChildRequestNotifier: ChildRequestNotifier | null = botToken === '' || chatId === ''
  ? null
  : async (notice) => {
    if (!await canSendChildRequestNotice({ channel: 'telegram', familyId: notice.familyId, childId: notice.childId })) {
      console.warn('skipped Telegram notice about child request ' + notice.requestId + ': rate limit')

      return
    }

    await sendTelegramMessage(getTelegramChildRequestText(notice, parentConsoleUrl))
    console.log('sent Telegram notice about child request ' + notice.requestId)
  }

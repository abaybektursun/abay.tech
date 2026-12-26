import 'server-only'
import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { serializeMessages } from '@/lib/serialize-messages'
import type { UIMessage } from 'ai'

const TableName = process.env.DYNAMODB_TABLE

export async function getChatRecord(id: string, userId: string) {
  const command = new GetCommand({
    TableName,
    Key: { userId, id },
  })
  const response = await db.send(command)
  return response.Item ?? null
}

export async function saveChatRecord(chat: {
  id: string
  messages: UIMessage[]
  userId: string
  exerciseId: string
}) {
  const firstUserMessage = chat.messages.find((m) => m.role === 'user')
  const firstTextPart = firstUserMessage?.parts.find((p) => p.type === 'text')
  const title =
    firstTextPart && 'text' in firstTextPart
      ? firstTextPart.text.substring(0, 100)
      : 'New Chat'

  const item = {
    userId: chat.userId,
    id: chat.id,
    title,
    exerciseId: chat.exerciseId,
    createdAt: Date.now(),
    path: `/apps/growth-tools/${chat.exerciseId}/${chat.id}`,
    messages: serializeMessages(chat.messages),
  }

  await db.send(new PutCommand({ TableName, Item: item }))
  revalidatePath('/apps/growth-tools')
}

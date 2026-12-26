'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  QueryCommand,
  DeleteCommand,
  BatchWriteCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb'
import { auth } from '@/auth'
import { db } from '@/lib/db'
import { getChatRecord, saveChatRecord } from '@/lib/chats-server'
import type { UIMessage } from 'ai'

const TableName = process.env.DYNAMODB_TABLE

async function getAuthenticatedUserId(): Promise<string | null> {
  const session = await auth()
  return session?.user?.email || session?.user?.id || null
}

export async function getChats(_clientUserId?: string | null) {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return []
  }

  const command = new QueryCommand({
    TableName,
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: {
      ':userId': userId,
    },
    ExpressionAttributeNames: {
      '#p': 'path',
    },
    ProjectionExpression: 'id, title, #p, createdAt, pinned, exerciseId',
  })

  const response = await db.send(command)
  const items = response.Items ?? []
  return items.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
}

export async function getChat(id: string, _clientUserId?: string) {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return null
  }
  return getChatRecord(id, userId)
}

export async function removeChat({ id, path }: { id: string; path: string; userId?: string }) {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return { error: 'Unauthorized' }
  }

  await db.send(
    new DeleteCommand({
      TableName,
      Key: { userId, id },
    }),
  )

  revalidatePath('/')
  revalidatePath(path)
  redirect('/')
}

export async function clearChats(_clientUserId?: string | null) {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return { error: 'Unauthorized' }
  }

  const chats = await getChats()
  if (chats.length === 0) {
    return
  }

  // DynamoDB BatchWrite supports max 25 items per request
  for (let i = 0; i < chats.length; i += 25) {
    const chunk = chats.slice(i, i + 25)
    const deleteRequests = chunk.map((chat) => ({
      DeleteRequest: {
        Key: { userId, id: chat.id },
      },
    }))
    await db.send(
      new BatchWriteCommand({
        RequestItems: { [TableName!]: deleteRequests },
      }),
    )
  }

  revalidatePath('/')
  redirect('/')
}

export async function saveChat(chat: {
  id: string
  messages: UIMessage[]
  userId?: string
  exerciseId: string
}) {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return { error: 'Unauthorized' }
  }
  await saveChatRecord({
    id: chat.id,
    messages: chat.messages,
    userId,
    exerciseId: chat.exerciseId,
  })
}

export async function migrateChats(
  chats: {
    id: string
    title: string
    createdAt: number
    messages: unknown[]
  }[],
  _clientUserId?: string,
) {
  const userId = await getAuthenticatedUserId()
  if (!userId || chats.length === 0) return { success: false }

  for (let i = 0; i < chats.length; i += 25) {
    const batch = chats.slice(i, i + 25)
    const putRequests = batch.map((chat) => ({
      PutRequest: {
        Item: {
          userId,
          id: chat.id,
          title: chat.title,
          createdAt: chat.createdAt,
          path: `/apps/growth-tools/needs-assessment/${chat.id}`,
          messages: JSON.stringify(chat.messages),
        },
      },
    }))

    await db.send(
      new BatchWriteCommand({
        RequestItems: { [TableName!]: putRequests },
      }),
    )
  }

  revalidatePath('/apps/growth-tools')
  return { success: true }
}

export async function toggleChatPin(id: string, _clientUserId?: string): Promise<boolean> {
  const userId = await getAuthenticatedUserId()
  if (!userId) return false

  const chat = await getChatRecord(id, userId)
  if (!chat) return false

  const newPinned = !chat.pinned

  await db.send(
    new UpdateCommand({
      TableName,
      Key: { userId, id },
      UpdateExpression: 'SET pinned = :pinned',
      ExpressionAttributeValues: { ':pinned': newPinned },
    }),
  )

  revalidatePath('/apps/growth-tools')
  return newPinned
}

export async function deleteChat(id: string, _clientUserId?: string): Promise<boolean> {
  const userId = await getAuthenticatedUserId()
  if (!userId) return false

  await db.send(
    new DeleteCommand({
      TableName,
      Key: { userId, id },
    }),
  )

  revalidatePath('/apps/growth-tools')
  return true
}

'use server'

/**
 * Memory Service
 * Manages persistent user memories for the Chat Mode long-term memory system.
 * Memories are retrieved and injected into Chat Mode system prompts.
 */

import { and, desc, eq, gte } from 'drizzle-orm'

import {
  FollowUpTask,
  NewFollowUpTask,
  NewSessionSummary,
  NewUserMemory,
  SessionSummary,
  UserMemory,
  followUpTasks,
  sessionSummaries,
  userMemories
} from '@/lib/db/schema'
import { withRLS } from '@/lib/db/with-rls'
import { db } from '@/lib/db'

// ─── Memory CRUD ─────────────────────────────────────────────────────────────

/**
 * Store a new memory for a user.
 */
export async function storeMemory(
  userId: string,
  data: Omit<NewUserMemory, 'userId'>
): Promise<UserMemory> {
  return withRLS(userId, async tx => {
    const [memory] = await tx
      .insert(userMemories)
      .values({ ...data, userId })
      .returning()
    return memory
  })
}

/**
 * Retrieve the most relevant memories for a user.
 * Returns memories sorted by importanceScore desc, then createdAt desc.
 * Uses a simple importance + recency ranking (no vector search needed for MVP).
 *
 * @param userId - Target user
 * @param maxCount - How many memories to return (default: 20)
 * @param types - Optional filter by memory types
 */
export async function retrieveRelevantMemories(
  userId: string,
  maxCount = 20,
  types?: UserMemory['memoryType'][]
): Promise<UserMemory[]> {
  return withRLS(userId, async tx => {
    const conditions = [
      eq(userMemories.userId, userId),
      eq(userMemories.isActive, true)
    ]

    const results = await tx
      .select()
      .from(userMemories)
      .where(and(...conditions))
      .orderBy(desc(userMemories.importanceScore), desc(userMemories.createdAt))
      .limit(maxCount)

    // Filter by types client-side if provided (Drizzle enum arrays need extra work)
    if (types && types.length > 0) {
      return results.filter(m => types.includes(m.memoryType as UserMemory['memoryType']))
    }

    return results
  })
}

/**
 * Build a structured context string from memories suitable for system prompt injection.
 * Groups memories by type for clarity.
 */
export async function buildMemoryContext(memories: UserMemory[]): Promise<string> {
  if (memories.length === 0) return ''

  const grouped: Record<string, string[]> = {}
  for (const memory of memories) {
    const type = memory.memoryType
    if (!grouped[type]) grouped[type] = []
    grouped[type].push(memory.content)
  }

  const sections: string[] = [
    '## What I know about this user (long-term memory):'
  ]

  const typeLabels: Record<string, string> = {
    fact: '📋 Facts',
    goal: '🎯 Goals',
    preference: '💡 Preferences',
    interest: '❤️ Interests',
    event: '📅 Past Events',
    recommendation: '✅ Recommendations Given',
    communication_style: '💬 Communication Style',
    progress: '📈 Progress Notes'
  }

  for (const [type, items] of Object.entries(grouped)) {
    const label = typeLabels[type] || type
    sections.push(`\n${label}:\n${items.map(i => `- ${i}`).join('\n')}`)
  }

  return sections.join('\n')
}

/**
 * Update a memory's content or importance.
 */
export async function updateMemory(
  userId: string,
  memoryId: string,
  update: Partial<Pick<UserMemory, 'content' | 'importanceScore' | 'isActive'>>
): Promise<UserMemory | null> {
  return withRLS(userId, async tx => {
    const [updated] = await tx
      .update(userMemories)
      .set({ ...update, updatedAt: new Date() })
      .where(
        and(eq(userMemories.id, memoryId), eq(userMemories.userId, userId))
      )
      .returning()
    return updated ?? null
  })
}

/**
 * Soft-deactivate (hide) a memory without deleting it.
 */
export async function deactivateMemory(
  userId: string,
  memoryId: string
): Promise<boolean> {
  const result = await updateMemory(userId, memoryId, { isActive: false })
  return result !== null
}

/**
 * Extract and store memories from a completed chat session using AI.
 * This is called server-side after a Chat Mode session ends.
 * Returns a list of stored memory IDs.
 */
export async function extractAndStoreMemoriesFromSession(
  userId: string,
  chatId: string,
  conversationText: string,
  extractFn: (text: string) => Promise<Array<{
    content: string
    type: UserMemory['memoryType']
    importance: number
  }>>
): Promise<string[]> {
  const extracted = await extractFn(conversationText)
  const storedIds: string[] = []

  for (const item of extracted) {
    const memory = await storeMemory(userId, {
      content: item.content,
      memoryType: item.type,
      importanceScore: item.importance,
      sourceType: 'ai_extracted',
      sourceChatId: chatId,
      isActive: true
    })
    storedIds.push(memory.id)
  }

  return storedIds
}

// ─── Session Summaries ────────────────────────────────────────────────────────

/**
 * Store an AI-generated session summary.
 */
export async function storeSessionSummary(
  userId: string,
  data: Omit<NewSessionSummary, 'userId'>
): Promise<SessionSummary> {
  return withRLS(userId, async tx => {
    const [summary] = await tx
      .insert(sessionSummaries)
      .values({ ...data, userId })
      .returning()
    return summary
  })
}

/**
 * Get recent session summaries for a user (for Chat Mode context injection).
 */
export async function getRecentSessionSummaries(
  userId: string,
  maxCount = 5
): Promise<SessionSummary[]> {
  return withRLS(userId, async tx => {
    return tx
      .select()
      .from(sessionSummaries)
      .where(eq(sessionSummaries.userId, userId))
      .orderBy(desc(sessionSummaries.createdAt))
      .limit(maxCount)
  })
}

/**
 * Build a context string from recent session summaries.
 */
export async function buildSessionContext(summaries: SessionSummary[]): Promise<string> {
  if (summaries.length === 0) return ''

  const lines = ['## Recent session history:']
  for (const s of summaries) {
    const date = s.createdAt.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
    lines.push(`\n**${date}**: ${s.summary}`)
    if (s.actionItems && Array.isArray(s.actionItems) && s.actionItems.length > 0) {
      const pending = (s.actionItems as { text: string; completed: boolean }[])
        .filter(a => !a.completed)
        .map(a => `  - [ ] ${a.text}`)
      if (pending.length > 0) {
        lines.push('  Open action items:')
        lines.push(...pending)
      }
    }
  }

  return lines.join('\n')
}

// ─── Follow-Up Tasks ──────────────────────────────────────────────────────────

/**
 * Get all pending follow-up tasks for a user (for Chat Mode prompt injection).
 */
export async function getPendingFollowUps(
  userId: string,
  maxCount = 10
): Promise<typeof followUpTasks.$inferSelect[]> {
  return withRLS(userId, async tx => {
    return tx
      .select()
      .from(followUpTasks)
      .where(
        and(
          eq(followUpTasks.userId, userId),
          // Only get pending and in_progress
          eq(followUpTasks.status, 'pending')
        )
      )
      .orderBy(desc(followUpTasks.priority), desc(followUpTasks.createdAt))
      .limit(maxCount)
  })
}

/**
 * Build a follow-up prompt block for Chat Mode injection.
 */
export async function buildFollowUpContext(
  tasks: Array<{ followUpPrompt: string | null; taskText: string }>
): Promise<string> {
  if (tasks.length === 0) return ''

  const prompts = tasks
    .map(t => t.followUpPrompt || `How did the following go? "${t.taskText}"`)
    .slice(0, 3)

  return [
    '## Follow-up check-ins to address (pick 1-2 naturally in conversation):',
    ...prompts.map(p => `- ${p}`)
  ].join('\n')
}

/**
 * Build a complete Chat Mode context string from all memory sources.
 * This is injected into the system prompt at the start of each Chat Mode session.
 */
export async function buildChatModeContext(userId: string): Promise<{
  systemContext: string
  memoriesUsed: string[]
  summariesUsed: string[]
  followUpsUsed: string[]
}> {
  const [memories, summaries, followUps] = await Promise.all([
    retrieveRelevantMemories(userId, 20),
    getRecentSessionSummaries(userId, 3),
    getPendingFollowUps(userId, 5)
  ])

  const sections: string[] = []

  const memoryContext = await buildMemoryContext(memories)
  if (memoryContext) sections.push(memoryContext)

  const sessionContext = await buildSessionContext(summaries)
  if (sessionContext) sections.push(sessionContext)

  const followUpContext = await buildFollowUpContext(followUps)
  if (followUpContext) sections.push(followUpContext)

  return {
    systemContext: sections.join('\n\n'),
    memoriesUsed: memories.map(m => m.id),
    summariesUsed: summaries.map(s => s.id),
    followUpsUsed: followUps.map(t => t.id)
  }
}

/**
 * Get all follow-up tasks for a user.
 */
export async function getAllFollowUps(
  userId: string,
  maxCount = 50
): Promise<FollowUpTask[]> {
  return withRLS(userId, async tx => {
    return tx
      .select()
      .from(followUpTasks)
      .where(eq(followUpTasks.userId, userId))
      .orderBy(desc(followUpTasks.createdAt))
      .limit(maxCount)
  })
}

/**
 * Update a follow-up task's status or completion details.
 */
export async function updateFollowUpTask(
  userId: string,
  taskId: string,
  update: Partial<Pick<FollowUpTask, 'status' | 'completionNotes' | 'completedAt'>>
): Promise<FollowUpTask | null> {
  return withRLS(userId, async tx => {
    const [updated] = await tx
      .update(followUpTasks)
      .set({
        ...update,
        updatedAt: new Date()
      })
      .where(and(eq(followUpTasks.id, taskId), eq(followUpTasks.userId, userId)))
      .returning()
    return updated ?? null
  })
}

/**
 * Create a new follow-up task.
 */
export async function storeFollowUpTask(
  userId: string,
  data: Omit<NewFollowUpTask, 'userId'>
): Promise<FollowUpTask> {
  return withRLS(userId, async tx => {
    const [task] = await tx
      .insert(followUpTasks)
      .values({ ...data, userId })
      .returning()
    return task
  })
}

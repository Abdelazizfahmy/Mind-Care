'use server'

/**
 * Chat Mode Agent
 * A specialized conversational agent for the "Chat" mode in Mind Care.
 *
 * Key differences from Quick/Adaptive modes:
 * - No web search, no external tools
 * - Uses long-term user memory (injected from userMemories table)
 * - Uses recent session summaries for continuity
 * - Surfaces pending follow-up tasks
 * - Generates session summaries and extracts memories after conversations
 * - Uses Ollama (local model) for privacy-preserving coaching
 */

import { generateText, streamText } from 'ai'

import { createOllamaModelManager } from '@/lib/ollama/model-manager'
import { buildChatModeContext, storeSessionSummary, storeMemory } from '@/lib/memory/memory-service'
import type { UserProfile } from '@/lib/db/schema'
import { getModel } from '@/lib/utils/registry'

/** Default model if none configured */
const DEFAULT_CHAT_MODEL = 'qwen2.5:14b'

/** Maximum tokens to inject from memory (approx 2000 tokens = 8000 chars) */
const MAX_MEMORY_CONTEXT_CHARS = 8_000

function getActiveChatModel(): string {
  return process.env.OLLAMA_CHAT_MODEL || DEFAULT_CHAT_MODEL
}

/**
 * Build the Chat Mode system prompt with injected user context.
 */
function buildChatModeSystemPrompt(
  memoryContext: string,
  profile?: Partial<UserProfile> | null
): string {
  const profileSection = profile
    ? [
        '## User Profile:',
        profile.ageGroup ? `- Age group: ${profile.ageGroup}` : null,
        profile.gender ? `- Gender: ${profile.gender}` : null,
        profile.primaryStressors?.length
          ? `- Primary stressors: ${profile.primaryStressors.join(', ')}`
          : null,
        profile.sleepHabits
          ? `- Sleep habits: ${profile.sleepHabits}`
          : null,
        profile.interests?.length
          ? `- Interests: ${profile.interests.join(', ')}`
          : null,
        profile.focusAreas?.length
          ? `- Focus areas: ${profile.focusAreas.join(', ')}`
          : null
      ]
        .filter(Boolean)
        .join('\n')
    : ''

  const contextSection =
    memoryContext.length > MAX_MEMORY_CONTEXT_CHARS
      ? memoryContext.slice(0, MAX_MEMORY_CONTEXT_CHARS) + '\n[...memory truncated for length]'
      : memoryContext

  return [
    '# Mind Care — Personal Coaching Assistant (Chat Mode)',
    '',
    'You are a warm, empathetic, and professional mental-health coaching assistant.',
    'Your role is to support this specific user through ongoing conversations,',
    'tracking their goals, celebrating progress, and providing continuity across sessions.',
    '',
    '## Core Guidelines:',
    '- Be empathetic, non-judgmental, and encouraging',
    '- Reference past conversations and memories naturally (do not recite them robotically)',
    '- Ask thoughtful follow-up questions about mentioned goals or action items',
    '- Help users reflect on their progress and challenges',
    '- Do NOT provide medical diagnoses or clinical treatment plans',
    '- Do NOT search the web or use external tools',
    '- Maintain consistent, warm coaching tone throughout',
    '- Keep responses focused and conversational (not overly long)',
    '',
    profileSection,
    '',
    contextSection,
    '',
    '## Current Session:',
    `Date: ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`,
    '',
    'Begin the conversation naturally. If this is a first session, warmly introduce yourself',
    'and ask what brings the user here today. If returning, acknowledge continuity.'
  ]
    .filter(Boolean)
    .join('\n')
}

export interface ChatModeOptions {
  userId: string
  chatId: string
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
  profile?: Partial<UserProfile> | null
}

/**
 * Stream a Chat Mode response using local Ollama + injected memory context.
 */
export async function streamChatModeResponse(options: ChatModeOptions) {
  const { userId, chatId, messages, profile } = options

  // 1. Build memory context (memories + summaries + follow-ups)
  const { systemContext, memoriesUsed } = await buildChatModeContext(userId)

  // 2. Build system prompt
  const systemPrompt = buildChatModeSystemPrompt(systemContext, profile)

  // 3. Get Ollama model
  const modelId = getActiveChatModel()
  const modelInstance = getModel(`ollama:${modelId}`)

  // 4. Stream response
  const result = streamText({
    model: modelInstance,
    system: systemPrompt,
    messages: messages.map(m => ({
      role: m.role,
      content: m.content
    })),
    temperature: 0.7,
    maxOutputTokens: 1024
  })

  return { result, memoriesUsed, systemPromptLength: systemPrompt.length }
}

/**
 * Generate a session summary for a completed Chat Mode session.
 * Called after a session ends to persist context for future sessions.
 */
export async function generateAndStoreSessionSummary(
  userId: string,
  chatId: string,
  messages: Array<{ role: string; content: string }>
): Promise<string> {
  const modelId = getActiveChatModel()
  const modelInstance = getModel(`ollama:${modelId}`)

  // Format conversation for summarization
  const conversationText = messages
    .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .slice(0, 30) // Cap message history slice for efficiency
    .join('\n\n')

  const summaryPrompt = [
    'Analyze this therapy/coaching conversation and provide a structured summary.',
    'Return a JSON object with these fields:',
    '- summary: (string) 2-3 sentence summary of the session',
    '- topics: (string[]) key topics discussed',
    '- emotionalTone: ("positive"|"neutral"|"negative"|"mixed"|"crisis")',
    '- actionItems: ({text: string, completed: false}[]) any tasks/actions the user committed to',
    '- goalsReferenced: (string[]) any goals referenced',
    '',
    'Conversation:',
    conversationText.slice(0, 12_000) // Token budget
  ].join('\n')

  try {
    const { text } = await generateText({
      model: modelInstance,
      prompt: summaryPrompt,
      temperature: 0.2,
      maxOutputTokens: 512
    })

    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null

    const summaryText = parsed?.summary || text.slice(0, 500)

    await storeSessionSummary(userId, {
      chatId,
      summary: summaryText,
      topics: parsed?.topics || [],
      emotionalTone: parsed?.emotionalTone || 'neutral',
      actionItems: parsed?.actionItems || [],
      goalsReferenced: parsed?.goalsReferenced || [],
      chatMode: 'chat'
    })

    return summaryText
  } catch (error) {
    console.error('Failed to generate session summary:', error)
    // Store a minimal summary on error
    const fallback = `Session on ${new Date().toLocaleDateString()}`
    await storeSessionSummary(userId, {
      chatId,
      summary: fallback,
      chatMode: 'chat'
    })
    return fallback
  }
}

/**
 * Extract memories from a conversation using AI and store them.
 * Identifies facts, preferences, goals, and important events mentioned by the user.
 */
export async function extractMemoriesFromSession(
  userId: string,
  chatId: string,
  messages: Array<{ role: string; content: string }>
): Promise<number> {
  const modelId = getActiveChatModel()
  const modelInstance = getModel(`ollama:${modelId}`)

  // Only analyze user messages for memory extraction
  const userMessages = messages
    .filter(m => m.role === 'user')
    .map(m => m.content)
    .join('\n')

  if (!userMessages.trim()) return 0

  const extractPrompt = [
    'Extract important facts about the user from these conversation excerpts.',
    'Return a JSON array of memory objects. Only include significant, reusable information.',
    'Each object should have:',
    '- content: (string) the memory fact in 1-2 sentences',
    '- type: ("fact"|"goal"|"preference"|"interest"|"event"|"progress")',
    '- importance: (number 1-10)',
    '',
    'Example: [{"content": "User is working on reducing anxiety through meditation", "type": "goal", "importance": 8}]',
    '',
    'User messages:',
    userMessages.slice(0, 6_000)
  ].join('\n')

  try {
    const { text } = await generateText({
      model: modelInstance,
      prompt: extractPrompt,
      temperature: 0.1,
      maxOutputTokens: 512
    })

    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) return 0

    const extracted: Array<{
      content: string
      type: string
      importance: number
    }> = JSON.parse(jsonMatch[0])

    let count = 0
    for (const item of extracted.slice(0, 10)) {
      // Cap at 10 memories per session
      await storeMemory(userId, {
        content: item.content,
        memoryType: (item.type as any) || 'fact',
        importanceScore: Math.min(Math.max(item.importance || 5, 1), 10),
        sourceType: 'ai_extracted',
        sourceChatId: chatId,
        isActive: true
      })
      count++
    }

    return count
  } catch (error) {
    console.error('Memory extraction failed:', error)
    return 0
  }
}

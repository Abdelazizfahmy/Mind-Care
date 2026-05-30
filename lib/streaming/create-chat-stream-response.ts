import {
  consumeStream,
  convertToModelMessages,
  generateText,
  pruneMessages,
  smoothStream,
  streamText
} from 'ai'
import { randomUUID } from 'crypto'
import { Langfuse } from 'langfuse'

import { researcher } from '@/lib/agents/researcher'
import { isTracingEnabled } from '@/lib/utils/telemetry'

import { loadChat } from '../actions/chat'
import { generateChatTitle } from '../agents/title-generator'
import { Model } from '../types/models'
import {
  getMaxAllowedTokens,
  shouldTruncateMessages,
  truncateMessages
} from '../utils/context-window'
import { getTextFromParts } from '../utils/message-utils'
import { perfLog, perfTime } from '../utils/perf-logging'

import { persistStreamResults } from './helpers/persist-stream-results'
import { prepareMessages } from './helpers/prepare-messages'
import { stripReasoningParts } from './helpers/strip-reasoning-parts'
import { stripSpecFromMessages } from './helpers/strip-spec-from-messages'
import type { StreamContext } from './helpers/types'
import { BaseStreamConfig } from './types'

// Constants
const DEFAULT_CHAT_TITLE = 'Untitled'

export async function createChatStreamResponse(
  config: BaseStreamConfig
): Promise<Response> {
  const {
    message,
    model,
    chatId,
    userId,
    trigger,
    messageId,
    abortSignal,
    isNewChat,
    searchMode,
    userProfile,
    personalityProfile
  } = config

  // Verify that chatId is provided
  if (!chatId) {
    return new Response('Chat ID is required', {
      status: 400,
      statusText: 'Bad Request'
    })
  }

  // Skip loading chat for new chats optimization
  let initialChat = null
  if (!isNewChat) {
    const loadChatStart = performance.now()
    // Fetch chat data for authorization check and cache it
    initialChat = await loadChat(chatId, userId)
    perfTime('loadChat completed', loadChatStart)

    // Authorization check: if chat exists, it must belong to the user
    if (initialChat && initialChat.userId !== userId) {
      return new Response('You are not allowed to access this chat', {
        status: 403,
        statusText: 'Forbidden'
      })
    }
  } else {
    perfLog('loadChat skipped for new chat')
  }

  // Create parent trace ID for grouping all operations
  let parentTraceId: string | undefined
  let langfuse: Langfuse | undefined

  if (isTracingEnabled()) {
    parentTraceId = randomUUID()
    langfuse = new Langfuse()

    // Create parent trace with name "research"
    langfuse.trace({
      id: parentTraceId,
      name: 'research',
      metadata: {
        chatId,
        userId,
        modelId: `${model.providerId}:${model.id}`,
        trigger
      }
    })
  }

  // Create stream context with trace ID
  const context: StreamContext = {
    chatId,
    userId,
    modelId: `${model.providerId}:${model.id}`,
    messageId,
    trigger,
    initialChat,
    abortSignal,
    parentTraceId,
    isNewChat
  }

  // Declare titlePromise in outer scope for onFinish access
  let titlePromise: Promise<string> | undefined

  try {
    // Prepare messages for the model
    const prepareStart = performance.now()
    perfLog(
      `prepareMessages - Invoked: trigger=${trigger}, isNewChat=${isNewChat}`
    )
    const messagesToModel = await prepareMessages(context, message)
    perfTime('prepareMessages completed (stream)', prepareStart)

    // Get the researcher agent with parent trace ID and search mode.
    const researchAgent = researcher({
      model: context.modelId,
      modelConfig: model,
      parentTraceId,
      searchMode,
      userProfile,
      personalityProfile
    })

    // For OpenAI models, strip reasoning parts from UIMessages before conversion
    // OpenAI's Responses API requires reasoning items and their following items to be kept together
    // See: https://github.com/vercel/ai/issues/11036
    const isOpenAI =
      context.modelId.startsWith('openai:') ||
      context.modelId.startsWith('openai-compatible:')
    const messagesWithoutSpec = stripSpecFromMessages(messagesToModel)
    const messagesToConvert = isOpenAI
      ? stripReasoningParts(messagesWithoutSpec)
      : messagesWithoutSpec

    // Convert to model messages and apply context window management
    let modelMessages = await convertToModelMessages(messagesToConvert)

    // Prune messages to reduce token usage while keeping recent context
    modelMessages = pruneMessages({
      messages: modelMessages,
      reasoning: 'before-last-message',
      toolCalls: 'before-last-2-messages',
      emptyMessages: 'remove'
    })

    if (shouldTruncateMessages(modelMessages, model)) {
      const maxTokens = getMaxAllowedTokens(model)
      const originalCount = modelMessages.length
      modelMessages = truncateMessages(modelMessages, maxTokens, model.id)

      if (process.env.NODE_ENV === 'development') {
        console.log(
          `Context window limit reached. Truncating from ${originalCount} to ${modelMessages.length} messages`
        )
      }
    }

    // Start title generation in parallel if it's a new chat
    if (!initialChat && message) {
      const userContent = getTextFromParts(message.parts)
      titlePromise = generateChatTitle({
        userMessageContent: userContent,
        modelId: context.modelId,
        abortSignal,
        parentTraceId
      }).catch(error => {
        console.error('Error generating title:', error)
        return DEFAULT_CHAT_TITLE
      })
    }

    const llmStart = performance.now()
    perfLog(
      `researchAgent.stream - Start: model=${context.modelId}, searchMode=${searchMode}`
    )
    const result = await researchAgent.stream({
      messages: modelMessages,
      abortSignal,
      experimental_transform: smoothStream({ chunking: 'word' })
    })
    result.consumeStream()

    return result.toUIMessageStreamResponse({
      messageMetadata: ({ part }) => {
        if (part.type === 'start') {
          return {
            traceId: parentTraceId,
            searchMode,
            modelId: context.modelId
          }
        }
      },
      onFinish: async ({ responseMessage, isAborted }) => {
        try {
          perfTime('researchAgent.stream completed', llmStart)
          if (isAborted || !responseMessage) return

          // Persist stream results to database
          await persistStreamResults(
            responseMessage,
            chatId,
            userId,
            titlePromise,
            parentTraceId,
            searchMode,
            context.modelId,
            context.pendingInitialSave,
            context.pendingInitialUserMessage
          )

          // Run background personality analysis loop (non-blocking)
          if (userId && userId !== 'anonymous-user' && userId !== 'anonymous') {
            analyzeAndSavePersonality({
              chatId,
              userId,
              modelId: context.modelId,
              modelConfig: model
            }).catch(err => {
              console.error('Failed to analyze personality in background:', err)
            })
          }
        } finally {
          if (langfuse) {
            await langfuse.flushAsync()
          }
        }
      },
      onError: (error: unknown) => {
        return error instanceof Error ? error.message : String(error)
      },
      consumeSseStream: consumeStream
    })
  } catch (error) {
    if (langfuse) {
      await langfuse.flushAsync()
    }
    console.error('Stream execution error:', error)
    const errorMessage = error instanceof Error ? error.message : String(error)
    return new Response(errorMessage, {
      status: 500,
      statusText: 'Internal Server Error'
    })
  }
}

async function analyzeAndSavePersonality({
  chatId,
  userId,
  modelId,
  modelConfig
}: {
  chatId: string
  userId: string
  modelId: string
  modelConfig: Model
}) {
  if (!userId || userId === 'anonymous-user' || userId === 'anonymous') {
    return
  }

  try {
    const { getPersonalityProfile, upsertPersonalityProfile } = await import('@/lib/db/profile-actions')
    const { loadChat } = await import('../actions/chat')
    const { getModel } = await import('../utils/registry')

    // Load recent chat messages
    const chat = await loadChat(chatId, userId)
    if (!chat || !chat.messages || chat.messages.length === 0) {
      return
    }

    // Format chat history for the analyzer (take last 6 messages to keep context window small but sufficient)
    const recentMessages = chat.messages.slice(-6)
    const recentMessagesText = recentMessages
      .map(msg => `${msg.role.toUpperCase()}: ${getTextFromParts(msg.parts as any[])}`)
      .join('\n\n')

    // Load current personality profile
    const currentPersonality = await getPersonalityProfile(userId)

    const modelInstance = getModel(modelId)

    const prompt = `You are a supportive, insightful coaching assistant for a mental health and positive psychology application named "Mind Care".
Your task is to analyze the recent conversation between the user and the AI coach, evaluate the user's disclosures, self-reflections, behavior, and feelings, and update their coaching profile.

Recent Conversation History:
${recentMessagesText}

Existing Personality Profile:
- Strengths: ${currentPersonality?.strengths || 'None analyzed yet'}
- Weaknesses: ${currentPersonality?.weaknesses || 'None analyzed yet'}
- Secret Powers: ${currentPersonality?.secretPowers || 'None analyzed yet'}
- Active Coaching Notes: ${currentPersonality?.notes || 'No notes yet'}

Reflect on the conversation. Look for:
1. Strengths: Positive coping skills, self-awareness, or emotional progress matching the PERMA framework (Positive Emotions, Engagement, Relationships, Meaning, Achievement).
2. Weaknesses/growth areas: Growth challenges, anxiety patterns, limiting beliefs, or specific stressors.
3. Secret Powers: A fun, empowering, and supportive name for their unique coping capability or mindset (e.g., 'Gratitude Architect', 'Mindfulness Beacon', 'Resilience Anchor').
4. Notes: Specific context and actionable goals discussed (e.g., "Practicing 4-7-8 breathing", "Reframing work stress", "Eager to reconnect with old friends") to maintain conversation history continuity.

Update the profile, keeping the tone warm, empowering, and positive. Under no circumstances should you provide clinical psychiatric diagnoses or claims of clinical therapy.
Return a valid JSON object matching this schema exactly (no markdown formatting, no code block backticks, just raw JSON text):
{
  "strengths": "Brief sentence describing user's key psychological strengths",
  "weaknesses": "Brief sentence describing areas of growth or weaknesses",
  "secretPowers": "A fun/empowering name for their unique superpower",
  "notes": "Coaching note for the AI coach to remember for future sessions"
}`

    const { textStream } = streamText({
      model: modelInstance,
      prompt,
      ...(modelConfig.providerOptions && {
        providerOptions: modelConfig.providerOptions
      })
    })

    let generatedText = ''
    for await (const chunk of textStream) {
      generatedText += chunk
    }

    const text = generatedText.trim()
    // Parse the response safely
    let parsed: {
      strengths?: string
      weaknesses?: string
      secretPowers?: string
      notes?: string
    } = {}

    try {
      // Clean markdown if the model wrapped it anyway
      let cleanText = text
      if (cleanText.startsWith('```')) {
        const lines = cleanText.split('\n')
        if (lines[0].startsWith('```')) {
          lines.shift()
        }
        if (lines[lines.length - 1].startsWith('```')) {
          lines.pop()
        }
        cleanText = lines.join('\n').trim()
      }
      parsed = JSON.parse(cleanText)
    } catch (e) {
      console.warn('[PersonalityAnalyzer] Failed to parse JSON response:', text, e)
      return
    }

    if (parsed.strengths || parsed.weaknesses || parsed.secretPowers || parsed.notes) {
      await upsertPersonalityProfile({
        userId,
        strengths: parsed.strengths || currentPersonality?.strengths || '',
        weaknesses: parsed.weaknesses || currentPersonality?.weaknesses || '',
        secretPowers: parsed.secretPowers || currentPersonality?.secretPowers || '',
        notes: parsed.notes || currentPersonality?.notes || ''
      })
      console.log('[PersonalityAnalyzer] Personality profile updated successfully for user:', userId)
    }
  } catch (error) {
    console.error('[PersonalityAnalyzer] Error in background analysis:', error)
  }
}

import { stepCountIs, tool, ToolLoopAgent } from 'ai'

import type { ResearcherTools } from '@/lib/types/agent'
import { type Model } from '@/lib/types/models'

import { crawlTool } from '../tools/crawl'
import { fetchTool } from '../tools/fetch'
import { mapTool } from '../tools/map'
import { createQuestionTool } from '../tools/question'
import { scrapeTool } from '../tools/scrape'
import { createSearchTool } from '../tools/search'
import { createTodoTools } from '../tools/todo'
import { pharmacologyTool } from '../tools/pharmacology'
import { nutritionSearchTool } from '../tools/nutrition-search'
import { environmentalSensorTool } from '../tools/environmental-sensor'
import { mentalHealthAnalyzerTool } from '../tools/mental-health-analyzer'
import { SearchMode } from '../types/search'
import { getModel } from '../utils/registry'
import { isTracingEnabled } from '../utils/telemetry'

import {
  CASE_INSTRUCTIONS,
  COACHING_ALGORITHM,
  CRISIS_DATABASE,
  CULTURAL_PERSONALIZATION
} from './prompts/coaching-core'
import {
  getAdaptiveModePrompt,
  QUICK_MODE_PROMPT
} from './prompts/search-mode-prompts'

// Enhanced wrapper function with better type safety and streaming support
function wrapSearchToolForQuickMode<
  T extends ReturnType<typeof createSearchTool>
>(originalTool: T): T {
  return tool({
    description: originalTool.description,
    inputSchema: originalTool.inputSchema,
    async *execute(params, context) {
      const executeFunc = originalTool.execute
      if (!executeFunc) {
        throw new Error('Search tool execute function is not defined')
      }

      // Force optimized type for quick mode
      const modifiedParams = {
        ...params,
        type: 'optimized' as const
      }

      // Execute the original tool and pass through all yielded values
      const result = executeFunc(modifiedParams, context)

      // Handle AsyncIterable (streaming) case
      if (
        result &&
        typeof result === 'object' &&
        Symbol.asyncIterator in result
      ) {
        for await (const chunk of result) {
          yield chunk
        }
      } else {
        // Fallback for non-streaming (shouldn't happen with new implementation)
        const finalResult = await result
        yield finalResult || {
          state: 'complete' as const,
          results: [],
          images: [],
          query: params.query,
          number_of_results: 0
        }
      }
    }
  }) as T
}

// Enhanced researcher function with improved type safety using ToolLoopAgent
// Note: abortSignal should be passed to agent.stream() or agent.generate() calls, not to the agent constructor
export function createResearcher({
  model,
  modelConfig,
  parentTraceId,
  searchMode = 'adaptive',
  userProfile,
  personalityProfile
}: {
  model: string
  modelConfig?: Model
  parentTraceId?: string
  searchMode?: SearchMode
  userProfile?: any
  personalityProfile?: any
}) {
  try {
    const currentDate = new Date().toLocaleString()

    // Create model-specific tools with proper typing
    const originalSearchTool = createSearchTool(model)
    const askQuestionTool = createQuestionTool(model)
    const todoTools = createTodoTools()

    let systemPrompt: string
    let activeToolsList: (keyof ResearcherTools)[] = []
    let maxSteps: number
    let searchTool = originalSearchTool

    // Configure based on search mode
    switch (searchMode) {
      case 'quick':
        console.log(
          '[Researcher] Quick mode: maxSteps=20, tools=[search, fetch]'
        )
        systemPrompt = QUICK_MODE_PROMPT
        activeToolsList = ['search', 'fetch']
        maxSteps = 20
        searchTool = wrapSearchToolForQuickMode(originalSearchTool)
        break

      case 'adaptive':
      default:
        systemPrompt = getAdaptiveModePrompt()
        activeToolsList = [
          'search',
          'fetch',
          'scrape',
          'crawl',
          'map',
          'todoWrite',
          'pharmacologyCheck',
          'nutritionSearch',
          'environmentalSensor',
          'mentalHealthAnalysis'
        ]
        console.log(
          `[Researcher] Adaptive mode: maxSteps=50, tools=[${activeToolsList.join(', ')}]`
        )
        maxSteps = 50
        searchTool = originalSearchTool
        break
    }

    // Build tools object with proper typing
    const tools: ResearcherTools = {
      search: searchTool,
      fetch: fetchTool,
      scrape: scrapeTool,
      crawl: crawlTool,
      map: mapTool,
      askQuestion: askQuestionTool,
      pharmacologyCheck: pharmacologyTool,
      nutritionSearch: nutritionSearchTool,
      environmentalSensor: environmentalSensorTool,
      mentalHealthAnalysis: mentalHealthAnalyzerTool,
      ...todoTools
    } as ResearcherTools

    let userProfileContext = ''
    if (userProfile || personalityProfile) {
      userProfileContext = `\n=== USER PROFILE & PERSONALITY CONTEXT ===
You are acting as a supportive life coach and positive psychology guide for this user. Under no circumstances should you provide clinical psychiatric diagnoses or claims of clinical therapy, but you should personalize your responses based on their background:
`
      if (userProfile) {
        userProfileContext += `- Age Group: ${userProfile.ageGroup || 'Unknown'}
- Location: ${userProfile.city || 'Unknown'}, ${userProfile.country || 'Unknown'}
- Interests: ${userProfile.interests ? JSON.stringify(userProfile.interests) : '[]'}
- Focus Areas: ${userProfile.focusAreas ? JSON.stringify(userProfile.focusAreas) : '[]'}
- Hobbies: ${userProfile.hobbies ? JSON.stringify(userProfile.hobbies) : '[]'}
- Location Permission: ${userProfile.locationPermission ? 'Granted' : 'Denied'}
`

      }
      if (personalityProfile) {
        userProfileContext += `- User Strengths: ${personalityProfile.strengths || 'Not analyzed yet'}
- User Weaknesses: ${personalityProfile.weaknesses || 'Not analyzed yet'}
- User Secret Powers: ${personalityProfile.secretPowers || 'Not analyzed yet'}
- Active Coaching Notes: ${personalityProfile.notes || 'No notes yet'}
`
      }
      userProfileContext += `==========================================\n`
    }

    // Create ToolLoopAgent with all configuration
    const agent = new ToolLoopAgent({
      model: getModel(model),
      instructions: `${systemPrompt}\n${COACHING_ALGORITHM}\n${CASE_INSTRUCTIONS}\n${CRISIS_DATABASE}\n${CULTURAL_PERSONALIZATION}\n${userProfileContext}\nCurrent date and time: ${currentDate}`,
      tools,
      activeTools: activeToolsList,
      stopWhen: stepCountIs(maxSteps),
      ...(modelConfig?.providerOptions && {
        providerOptions: modelConfig.providerOptions
      }),
      experimental_telemetry: {
        isEnabled: isTracingEnabled(),
        functionId: 'research-agent',
        metadata: {
          modelId: model,
          agentType: 'researcher',
          searchMode,
          ...(parentTraceId && {
            langfuseTraceId: parentTraceId,
            langfuseUpdateParent: false
          })
        }
      }
    })

    return agent
  } catch (error) {
    console.error('Error in createResearcher:', error)
    throw error
  }
}

// Helper function to access agent tools
export function getResearcherTools(
  agent: ToolLoopAgent<never, ResearcherTools, never>
): ResearcherTools {
  return agent.tools
}

// Export the legacy function name for backward compatibility
export const researcher = createResearcher

import type {
  InferAgentUIMessage,
  InferUITools,
  ToolLoopAgent,
  UIMessage,
  UIToolInvocation
} from 'ai'

import type { crawlTool } from '../tools/crawl'
import type { fetchTool } from '../tools/fetch'
import type { mapTool } from '../tools/map'
import type { createQuestionTool } from '../tools/question'
import type { scrapeTool } from '../tools/scrape'
import type { createSearchTool } from '../tools/search'
import type { createTodoTools } from '../tools/todo'
import type { pharmacologyTool } from '../tools/pharmacology'
import type { nutritionSearchTool } from '../tools/nutrition-search'
import type { environmentalSensorTool } from '../tools/environmental-sensor'
import type { mentalHealthAnalyzerTool } from '../tools/mental-health-analyzer'

export type ResearcherTools = {
  search: ReturnType<typeof createSearchTool>
  fetch: typeof fetchTool
  scrape: typeof scrapeTool
  crawl: typeof crawlTool
  map: typeof mapTool
  askQuestion: ReturnType<typeof createQuestionTool>
  pharmacologyCheck: typeof pharmacologyTool
  nutritionSearch: typeof nutritionSearchTool
  environmentalSensor: typeof environmentalSensorTool
  mentalHealthAnalysis: typeof mentalHealthAnalyzerTool
} & ReturnType<typeof createTodoTools>

// Type alias for the researcher agent using ToolLoopAgent
// ToolLoopAgent generic signature is <CALL_OPTIONS, TOOLS, OUTPUT>
export type ResearcherAgent = ToolLoopAgent<never, ResearcherTools, never>

// Infer UI message type for researcher agent
export type ResearcherUIMessage = InferAgentUIMessage<ResearcherAgent>

// Infer UI tools type for researcher agent
export type ResearcherUITools = InferUITools<ResearcherTools>

// Tool invocation types for each tool
export type SearchToolInvocation = UIToolInvocation<ResearcherTools['search']>
export type FetchToolInvocation = UIToolInvocation<ResearcherTools['fetch']>
export type ScrapeToolInvocation = UIToolInvocation<ResearcherTools['scrape']>
export type CrawlToolInvocation = UIToolInvocation<ResearcherTools['crawl']>
export type MapToolInvocation = UIToolInvocation<ResearcherTools['map']>
export type QuestionToolInvocation = UIToolInvocation<
  ResearcherTools['askQuestion']
>
export type TodoWriteToolInvocation = UIToolInvocation<
  ResearcherTools['todoWrite']
>


// Union type for all tool invocations
export type ResearcherToolInvocation =
  | SearchToolInvocation
  | FetchToolInvocation
  | ScrapeToolInvocation
  | CrawlToolInvocation
  | MapToolInvocation
  | QuestionToolInvocation
  | TodoWriteToolInvocation

// Helper type to extract tool names
export type ResearcherToolName = keyof ResearcherTools

// Type guard functions
export function isSearchToolInvocation(
  invocation: ResearcherToolInvocation
): invocation is SearchToolInvocation {
  return 'query' in (invocation as any).input
}

export function isFetchToolInvocation(
  invocation: ResearcherToolInvocation
): invocation is FetchToolInvocation {
  return 'url' in (invocation as any).input
}

// Response type for agent.respond()
export type ResearcherResponse = Response

// Options type for agent.respond()
export type ResearcherRespondOptions = {
  messages: UIMessage<never, never, ResearcherUITools>[]
}

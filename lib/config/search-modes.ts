import { MessageCircleHeart, Search } from 'lucide-react'

import { SearchMode } from '@/lib/types/search'

import { IconLogoOutline } from '@/components/ui/icons'

export interface SearchModeConfig {
  value: SearchMode
  label: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  color: string
}

// Centralized search mode configuration
export const SEARCH_MODE_CONFIGS: SearchModeConfig[] = [
  {
    value: 'quick',
    label: 'Quick',
    description: 'Streamlined search for fast, concise responses',
    icon: Search,
    color: 'text-amber-500'
  },
  {
    value: 'adaptive',
    label: 'Adaptive',
    description: 'Adaptive agentic search with intelligent query understanding',
    icon: IconLogoOutline,
    color: 'text-emerald-500'
  },
  {
    value: 'chat',
    label: 'Chat',
    description: 'Persistent coaching conversations with long-term memory',
    icon: MessageCircleHeart,
    color: 'text-sky-500'
  }
]

// Helper function to get a specific mode config
export function getSearchModeConfig(
  mode: SearchMode
): SearchModeConfig | undefined {
  return SEARCH_MODE_CONFIGS.find(config => config.value === mode)
}

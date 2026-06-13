import { Model } from '@/lib/types/models'
import { SearchMode } from '@/lib/types/search'

import { getModelsConfig, isCloudDeployment } from './load-models-config'

// Retrieve the cloud model assigned to a specific search mode.
export function getModelForMode(mode: SearchMode): Model | undefined {
  if (mode === 'chat') {
    return undefined
  }

  if (!isCloudDeployment()) {
    return undefined
  }

  const cfg = getModelsConfig()
  const models = cfg.models as Record<string, Model>
  return models?.[mode]
}

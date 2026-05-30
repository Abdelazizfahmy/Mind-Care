'use client'

import { useState } from 'react'

import {
  Code,
  Database,
  GitCompareArrows,
  Globe,
  GraduationCap,
  Map,
  Newspaper,
  Search,
  Target,
  TrendingUp
} from 'lucide-react'

import {
  fillTemplate,
  type PromptTemplate,
  promptTemplates
} from '@/lib/templates/research-prompts'
import { useLanguage } from '@/lib/contexts/language-context'
import type { TranslationKey } from '@/lib/i18n/translations'

const iconMap: Record<string, React.ReactNode> = {
  Globe: <Globe className="h-4 w-4" />,
  Newspaper: <Newspaper className="h-4 w-4" />,
  GraduationCap: <GraduationCap className="h-4 w-4" />,
  Search: <Search className="h-4 w-4" />,
  GitCompareArrows: <GitCompareArrows className="h-4 w-4" />,
  Target: <Target className="h-4 w-4" />,
  TrendingUp: <TrendingUp className="h-4 w-4" />,
  Database: <Database className="h-4 w-4" />,
  Map: <Map className="h-4 w-4" />,
  Code: <Code className="h-4 w-4" />
}

interface PromptTemplateChipsProps {
  onSelectPrompt: (prompt: string) => void
}

export function PromptTemplateChips({
  onSelectPrompt
}: PromptTemplateChipsProps) {
  const { t } = useLanguage()
  const [selectedTemplate, setSelectedTemplate] =
    useState<PromptTemplate | null>(null)
  const [variables, setVariables] = useState<Record<string, string>>({})

  const handleTemplateClick = (template: PromptTemplate) => {
    if (template.variables.length === 0) {
      onSelectPrompt(template.prompt)
      return
    }
    setSelectedTemplate(template)
    setVariables(
      Object.fromEntries(template.variables.map(v => [v, '']))
    )
  }

  const handleSubmit = () => {
    if (!selectedTemplate) return
    const allFilled = selectedTemplate.variables.every(
      v => variables[v]?.trim()
    )
    if (!allFilled) return

    const prompt = fillTemplate(selectedTemplate, variables)
    onSelectPrompt(prompt)
    setSelectedTemplate(null)
    setVariables({})
  }

  const handleCancel = () => {
    setSelectedTemplate(null)
    setVariables({})
  }

  const getTemplateLabel = (template: PromptTemplate): string => {
    const key = `template${template.id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('')}Label` as TranslationKey
    return t(key) || template.label
  }

  const getTemplateDesc = (template: PromptTemplate): string => {
    const key = `template${template.id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('')}Desc` as TranslationKey
    return t(key) || template.description
  }

  const getVariablePlaceholder = (v: string): string => {
    const key = `variable_${v}` as TranslationKey
    return t(key) || v.replace(/_/g, ' ')
  }

  // Show variable input form
  if (selectedTemplate) {
    return (
      <div className="w-full max-w-xl mx-auto p-4 bg-card border border-border rounded-xl animate-in fade-in slide-in-from-bottom-2 duration-200">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            {iconMap[selectedTemplate.icon]}
          </div>
          <h3 className="text-sm font-semibold">{getTemplateLabel(selectedTemplate)}</h3>
        </div>
        <div className="space-y-2">
          {selectedTemplate.variables.map(v => (
            <input
              key={v}
              type="text"
              placeholder={getVariablePlaceholder(v)}
              value={variables[v] || ''}
              onChange={e =>
                setVariables(prev => ({ ...prev, [v]: e.target.value }))
              }
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 placeholder:capitalize"
              autoFocus={selectedTemplate.variables.indexOf(v) === 0}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 mt-3">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={selectedTemplate.variables.some(
              v => !variables[v]?.trim()
            )}
            className="px-3 py-1.5 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {t('startResearch')}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            {t('cancel')}
          </button>
        </div>
      </div>
    )
  }

  // Show template chips
  return (
    <div className="flex flex-wrap gap-2 justify-center max-w-2xl mx-auto">
      {promptTemplates.slice(0, 6).map(template => (
        <button
          key={template.id}
          type="button"
          onClick={() => handleTemplateClick(template)}
          className="group flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground bg-muted/50 border border-border/50 rounded-full hover:bg-accent hover:text-foreground hover:border-border transition-all duration-200"
          title={getTemplateDesc(template)}
        >
          <span className="opacity-60 group-hover:opacity-100 transition-opacity">
            {iconMap[template.icon]}
          </span>
          {getTemplateLabel(template)}
        </button>
      ))}
    </div>
  )
}

export default PromptTemplateChips

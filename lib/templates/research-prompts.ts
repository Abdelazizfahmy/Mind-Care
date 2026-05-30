export type PromptTemplate = {
  id: string
  label: string
  description: string
  icon: string // Lucide icon name
  prompt: string
  variables: string[] // Placeholder variable names
  category: 'research' | 'analysis' | 'extraction' | 'comparison' | 'monitoring'
}

export const promptTemplates: PromptTemplate[] = [
  // Research
  {
    id: 'summarize-site',
    label: 'Summarize Website',
    description: 'Get a comprehensive summary of a health/medical website or study URL',
    icon: 'Globe',
    prompt: 'Crawl and summarize the key clinical findings, methodology, cohort size, outcomes, and limitations of this study or website: {url}. Synthesize a structured evidence-based summary.',
    variables: ['url'],
    category: 'research'
  },
  {
    id: 'find-news',
    label: 'Latest News',
    description: 'Find the most recent news on health, medicine, treatments, or wellness',
    icon: 'Newspaper',
    prompt: 'Find and summarize the latest news, medical announcements, or clinical studies regarding: {topic}. Include verified sources, publication dates, and clinical implications.',
    variables: ['topic'],
    category: 'research'
  },
  {
    id: 'academic-search',
    label: 'Academic Research',
    description: 'Search medical databases, clinical trials, and scholarly publications',
    icon: 'GraduationCap',
    prompt: 'Search for peer-reviewed medical publications, clinical trials, or meta-analyses on: {topic}. Synthesize the consensus, major study endpoints, and cite the publications.',
    variables: ['topic'],
    category: 'research'
  },
  {
    id: 'deep-dive',
    label: 'Deep Research',
    description: 'In-depth health/psychological research using multiple clinical sources',
    icon: 'Search',
    prompt: 'Conduct a deep scientific review of: {topic}. Search medical databases, clinical guidelines, and research papers. Synthesize a comprehensive, evidence-based report outlining mechanism of action, interventions, and citations.',
    variables: ['topic'],
    category: 'research'
  },

  // Analysis
  {
    id: 'compare-topics',
    label: 'Compare X vs Y',
    description: 'Compare two health topics, medical treatments, or therapy modalities',
    icon: 'GitCompareArrows',
    prompt: 'Compare {topic_a} vs {topic_b}. Research peer-reviewed studies to compare their mechanisms, efficacy rates, side effects/adverse events, contraindications, and clinical recommendations.',
    variables: ['topic_a', 'topic_b'],
    category: 'comparison'
  },
  {
    id: 'competitor-analysis',
    label: 'Competitor Analysis',
    description: 'Compare different healthcare models, providers, networks, or medical companies',
    icon: 'Target',
    prompt: 'Research and compare different healthcare providers, wellness networks, or digital care options for: {company}. Evaluate their services, clinical care models, user feedback, and accessibility.',
    variables: ['company'],
    category: 'analysis'
  },
  {
    id: 'market-research',
    label: 'Market Research',
    description: 'Research a health market or healthcare industry',
    icon: 'TrendingUp',
    prompt: 'Conduct market research on the healthcare sector: {industry}. Find market size, leading healthcare providers, technological trends, regulatory approvals, and growth projections.',
    variables: ['industry'],
    category: 'analysis'
  },

  // Extraction
  {
    id: 'extract-data',
    label: 'Extract Data',
    description: 'Extract specific health metrics from a URL',
    icon: 'Database',
    prompt: 'Scrape this health resource URL: {url} and extract the following data/metrics: {data_type}. Present the extracted medical or health statistics in a structured table.',
    variables: ['url', 'data_type'],
    category: 'extraction'
  },
  {
    id: 'map-website',
    label: 'Map Website',
    description: 'Discover pages on a health portal or medical site',
    icon: 'Map',
    prompt: 'Map the sitemap and structure of the health/medical portal: {url}. Categorize the pages (e.g., patient education, clinical guidelines, doctor directories, research).',
    variables: ['url'],
    category: 'extraction'
  },

  // Monitoring
  {
    id: 'tech-stack',
    label: 'Tech Stack Analysis',
    description: 'Analyze the technology stack of a website',
    icon: 'Code',
    prompt: 'Analyze the technology stack of {url}. Identify frameworks, analytics, and infrastructure used.',
    variables: ['url'],
    category: 'analysis'
  }
]

export function getTemplateById(id: string): PromptTemplate | undefined {
  return promptTemplates.find(t => t.id === id)
}

export function getTemplatesByCategory(
  category: PromptTemplate['category']
): PromptTemplate[] {
  return promptTemplates.filter(t => t.category === category)
}

export function fillTemplate(
  template: PromptTemplate,
  variables: Record<string, string>
): string {
  let prompt = template.prompt
  for (const [key, value] of Object.entries(variables)) {
    prompt = prompt.replace(new RegExp(`\\{${key}\\}`, 'g'), value)
  }
  return prompt
}

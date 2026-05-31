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
  {
    id: 'mental-health-roadmap',
    label: 'Mental Health Roadmap',
    description: 'Create a tailored positive psychology roadmap for your needs',
    icon: 'HeartPulse',
    prompt: 'Create a detailed positive psychology and mental coaching roadmap for my current profile, focusing on stress relief, personal strengths, and concrete daily practices. Focus area: {focus_area}. Make the response warm, positive, encouraging, and highly actionable in Arab/Egyptian culture.',
    variables: ['focus_area'],
    category: 'research'
  },
  {
    id: 'drug-safety-effects',
    label: 'Drug Side-Effects',
    description: 'Examine drug interactions, safety alerts, and side effects',
    icon: 'Activity',
    prompt: 'Please perform an in-depth clinical search and pharmacological analysis on this medication: {medication}. Detail its primary uses, side effects, dangerous drug-drug interactions (e.g. avoiding NSAIDs with SSRIs or lithium), and safety recommendations for patients in Egypt and the Arab world. Provide a standard legal disclaimer that this is educational screening only.',
    variables: ['medication'],
    category: 'research'
  },
  {
    id: 'personality-diagnosis-check',
    label: 'Personality & Diagnosis',
    description: 'Understand diagnostic profiles, traits, and behavioral markers',
    icon: 'ClipboardList',
    prompt: 'Analyze the diagnostic criteria, common presentation, behavioral markers, and self-care strategies for the following psychological or cognitive condition: {condition}. Provide a structured, reassuring, and evidence-based clinical snapshot. Reassure the user, explain that this is for personal awareness, and avoid clinical labeling.',
    variables: ['condition'],
    category: 'research'
  },
  {
    id: 'medical-jargon-scans',
    label: 'Explain Scans & Reports',
    description: 'Translate medical jargon, lab results, or scans into plain language',
    icon: 'FileText',
    prompt: 'Decode and translate into plain patient-friendly language the standard medical abbreviations, laboratory findings, or imaging results regarding: {report_jargon}. Explain what typical ranges mean (e.g. HbA1c, TSH, CBC values) and suggest clarifying questions to ask a doctor.',
    variables: ['report_jargon'],
    category: 'research'
  },
  {
    id: 'clinical-consultation-prep',
    label: 'Consultation Prep',
    description: 'Prepare clinical symptoms logs and questions for your doctor',
    icon: 'Sparkles',
    prompt: 'Help me prepare a comprehensive list of symptoms, timelines, medical history notes, and critical questions to share with my doctor or therapist for my upcoming consultation regarding: {medical_concern}. Structured as a patient diary card.',
    variables: ['medical_concern'],
    category: 'research'
  },
  {
    id: 'academic-medical-research',
    label: 'Academic Research',
    description: 'Deep-dive peer-reviewed databases and clinical trial consensus',
    icon: 'GraduationCap',
    prompt: 'Search medical databases (like PubMed, clinical trials, and meta-analyses) to synthesize the current clinical consensus and latest scientific breakthroughs on: {medical_topic}. Include verified clinical endpoints, citations, and inline sources.',
    variables: ['medical_topic'],
    category: 'research'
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

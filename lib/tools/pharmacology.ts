import { tool } from 'ai'
import { and, eq, or } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '@/lib/db'
import { drugInteractions } from '@/lib/db/schema'

// Pre-seeded high-fidelity interactions for common psychiatric/OTC drugs
const PRE_SEEDED_INTERACTIONS: Record<string, { severityLevel: 'minor' | 'moderate' | 'major' | 'contraindicated'; mechanism: string; clinicalEffect: string; managementAdvice: string }> = {
  'fluoxetine+aspirin': {
    severityLevel: 'moderate',
    mechanism: 'Synergistic pharmacodynamic effect on platelet aggregation.',
    clinicalEffect: 'Increased risk of bleeding, especially gastrointestinal bleeding.',
    managementAdvice: 'Monitor for signs of bleeding (bruising, dark stools). Consider alternative pain relievers like acetaminophen.'
  },
  'fluoxetine+ibuprofen': {
    severityLevel: 'moderate',
    mechanism: 'Synergistic pharmacodynamic effect on platelet aggregation.',
    clinicalEffect: 'Increased risk of bleeding, especially gastrointestinal bleeding.',
    managementAdvice: 'Monitor for signs of bleeding (bruising, dark stools). Consider alternative pain relievers like acetaminophen.'
  },
  'sertraline+aspirin': {
    severityLevel: 'moderate',
    mechanism: 'Synergistic pharmacodynamic effect on platelet aggregation.',
    clinicalEffect: 'Increased risk of bleeding, especially gastrointestinal bleeding.',
    managementAdvice: 'Monitor for signs of bleeding (bruising, dark stools). Consider alternative pain relievers like acetaminophen.'
  },
  'sertraline+ibuprofen': {
    severityLevel: 'moderate',
    mechanism: 'Synergistic pharmacodynamic effect on platelet aggregation.',
    clinicalEffect: 'Increased risk of bleeding, especially gastrointestinal bleeding.',
    managementAdvice: 'Monitor for signs of bleeding (bruising, dark stools). Consider alternative pain relievers like acetaminophen.'
  },
  'lithium+ibuprofen': {
    severityLevel: 'major',
    mechanism: 'NSAIDs reduce renal lithium clearance, increasing lithium concentrations.',
    clinicalEffect: 'Lithium toxicity (nausea, tremors, ataxia, confusion, renal impairment).',
    managementAdvice: 'Avoid concurrent use. If necessary, closely monitor lithium levels and adjust dosage. Prefer acetaminophen for pain relief.'
  },
  'lithium+naproxen': {
    severityLevel: 'major',
    mechanism: 'NSAIDs reduce renal lithium clearance, increasing lithium concentrations.',
    clinicalEffect: 'Lithium toxicity (nausea, tremors, ataxia, confusion, renal impairment).',
    managementAdvice: 'Avoid concurrent use. If necessary, closely monitor lithium levels and adjust dosage. Prefer acetaminophen for pain relief.'
  },
  'sertraline+phenelzine': {
    severityLevel: 'contraindicated',
    mechanism: 'Co-administration of SSRIs and MAOIs leads to excessive serotonin accumulation in the CNS.',
    clinicalEffect: 'Serotonin Syndrome (hyperthermia, rigidity, autonomic instability, delirium, death).',
    managementAdvice: 'Do not use together. Allow at least 14 days after stopping phenelzine before starting sertraline.'
  },
  'fluoxetine+phenelzine': {
    severityLevel: 'contraindicated',
    mechanism: 'Co-administration of SSRIs and MAOIs leads to excessive serotonin accumulation in the CNS.',
    clinicalEffect: 'Serotonin Syndrome (hyperthermia, rigidity, autonomic instability, delirium, death).',
    managementAdvice: 'Do not use together. Allow at least 14 days after stopping phenelzine before starting fluoxetine, and 5 weeks after stopping fluoxetine before starting phenelzine due to long half-life.'
  },
  'escitalopram+phenelzine': {
    severityLevel: 'contraindicated',
    mechanism: 'Co-administration of SSRIs and MAOIs leads to excessive serotonin accumulation in the CNS.',
    clinicalEffect: 'Serotonin Syndrome (hyperthermia, rigidity, autonomic instability, delirium, death).',
    managementAdvice: 'Do not use together. Allow at least 14 days after stopping phenelzine before starting escitalopram.'
  },
  'citalopram+phenelzine': {
    severityLevel: 'contraindicated',
    mechanism: 'Co-administration of SSRIs and MAOIs leads to excessive serotonin accumulation in the CNS.',
    clinicalEffect: 'Serotonin Syndrome (hyperthermia, rigidity, autonomic instability, delirium, death).',
    managementAdvice: 'Do not use together. Allow at least 14 days after stopping phenelzine before starting citalopram.'
  },
  'paroxetine+phenelzine': {
    severityLevel: 'contraindicated',
    mechanism: 'Co-administration of SSRIs and MAOIs leads to excessive serotonin accumulation in the CNS.',
    clinicalEffect: 'Serotonin Syndrome (hyperthermia, rigidity, autonomic instability, delirium, death).',
    managementAdvice: 'Do not use together. Allow at least 14 days after stopping phenelzine before starting paroxetine.'
  },
  'valproate+lamotrigine': {
    severityLevel: 'major',
    mechanism: 'Valproate inhibits UDP-glucuronosyltransferase, doubling lamotrigine half-life.',
    clinicalEffect: 'Dramatically increased risk of serious, life-threatening skin rashes (Stevens-Johnson Syndrome).',
    managementAdvice: 'Reduce lamotrigine dosage by 50% when starting co-therapy. Monitor closely for skin rash or mucosal lesions.'
  },
  'sertraline+tramadol': {
    severityLevel: 'major',
    mechanism: 'Synergistic serotonergic effects on CNS receptors and inhibition of tramadol metabolism.',
    clinicalEffect: 'Increased risk of Serotonin Syndrome (shivering, seizures, hyperreflexia) and lowered seizure threshold.',
    managementAdvice: 'Avoid combination. Use alternative non-serotonergic analgesics. Monitor for CNS toxicity.'
  }
}

// Fetch summaries from NCBI PubMed Entrez API
async function fetchPubMedInteractions(medA: string, medB: string) {
  try {
    const term = encodeURIComponent(`"${medA}" "${medB}" interaction`)
    const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${term}&retmode=json&retmax=3`
    
    const res = await fetch(searchUrl, {
      headers: { 'User-Agent': 'MindCare/1.3.0 (contact@mindcare.com)' }
    })
    if (!res.ok) return null
    const data = await res.json()
    const idList = data.esearchresult?.idlist || []
    
    if (idList.length === 0) return null

    const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${idList.join(',')}&retmode=json`
    const sumRes = await fetch(summaryUrl, {
      headers: { 'User-Agent': 'MindCare/1.3.0 (contact@mindcare.com)' }
    })
    if (!sumRes.ok) return null
    const sumData = await sumRes.json()
    const results = sumData.result || {}

    return idList.map((uid: string) => {
      const art = results[uid] || {}
      return {
        name: art.title || 'Clinical Research Publication',
        url: `https://pubmed.ncbi.nlm.nih.gov/${uid}/`
      }
    })
  } catch (err) {
    console.error('PubMed Entrez API check failed:', err)
    return null
  }
}

export const pharmacologyInputSchema = z.object({
  medications: z.array(z.string()).describe('List of drug names to check for interactions'),
  checkInteraction: z.boolean().default(true).describe('Whether to check for drug-drug interactions'),
  searchDetails: z.string().optional().describe('A single drug name to query openFDA label and warning details for')
})

export async function executePharmacologyCheck({
  medications,
  checkInteraction,
  searchDetails
}: {
  medications: string[]
  checkInteraction: boolean
  searchDetails?: string
}) {
  const results: Record<string, any> = {
    disclaimer: 'This information is for screening and educational purposes only. It is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a healthcare professional before making medication decisions.'
  }

    // 1. Search OpenFDA Drug Label Details if requested
    if (searchDetails) {
      try {
        const queryTerm = encodeURIComponent(searchDetails.trim())
        // Search openFDA using both brand and generic names
        const fdaUrl = `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${queryTerm}"+OR+openfda.generic_name:"${queryTerm}"&limit=1`
        
        const response = await fetch(fdaUrl, {
          headers: { 'User-Agent': 'MindCare/1.3.0 (contact@mindcare.com)' }
        })

        if (response.ok) {
          const data = await response.json()
          if (data.results && data.results.length > 0) {
            const fdaResult = data.results[0]
            
            results.drugDetails = {
              name: searchDetails,
              brandName: fdaResult.openfda?.brand_name?.[0] || searchDetails,
              genericName: fdaResult.openfda?.generic_name?.[0] || 'Unknown',
              sideEffects: fdaResult.adverse_reactions?.[0] || 'Information not available in openFDA dataset.',
              warnings: fdaResult.warnings?.[0] || fdaResult.warnings_and_precautions?.[0] || 'Information not available.',
              contraindications: fdaResult.contraindications?.[0] || 'Information not available.',
              interactionsText: fdaResult.drug_interactions?.[0] || 'Information not available.'
            }
          } else {
            results.drugDetails = { name: searchDetails, error: 'No matching openFDA records found for this drug.' }
          }
        } else {
          results.drugDetails = { name: searchDetails, error: `openFDA API returned status ${response.status}` }
        }
      } catch (err) {
        console.error('Error fetching openFDA label:', err)
        results.drugDetails = { name: searchDetails, error: 'Network error querying openFDA API.' }
      }
    }

    // 2. Perform Drug Interaction Checking with Live PubMed Search & Database Caching
    if (checkInteraction && medications.length >= 2) {
      const interactionsFound: any[] = []
      const cleanMeds = medications.map(m => m.trim().toLowerCase())

      for (let i = 0; i < cleanMeds.length; i++) {
        for (let j = i + 1; j < cleanMeds.length; j++) {
          const medA = cleanMeds[i]
          const medB = cleanMeds[j]

          // A. First query our database cache (both directions)
          let cachedRecord = null
          try {
            const [cached] = await db
              .select()
              .from(drugInteractions)
              .where(
                or(
                  and(eq(drugInteractions.drugA, medA), eq(drugInteractions.drugB, medB)),
                  and(eq(drugInteractions.drugA, medB), eq(drugInteractions.drugB, medA))
                )
              )
              .limit(1)
            cachedRecord = cached
          } catch (dbErr) {
            console.error('Error querying cached interactions:', dbErr)
          }

          if (cachedRecord) {
            interactionsFound.push({
              medicationA: medications[i],
              medicationB: medications[j],
              severity: cachedRecord.severityLevel,
              mechanism: cachedRecord.mechanism,
              clinicalEffect: cachedRecord.clinicalEffect,
              management: cachedRecord.managementAdvice,
              sources: cachedRecord.sources,
              source: 'Mind Care Clinically Cached Database'
            })
            continue
          }

          // B. If not in DB, check local pre-seeded high-fidelity guidelines
          const seedKey1 = `${medA}+${medB}`
          const seedKey2 = `${medB}+${seedKey1}`
          const seedMatch = PRE_SEEDED_INTERACTIONS[seedKey1] || PRE_SEEDED_INTERACTIONS[seedKey2]

          if (seedMatch) {
            try {
              const sourcesList = [{ name: 'Mind Care Psychiatric Guidelines', url: 'https://mindcare.com' }]
              const [saved] = await db
                .insert(drugInteractions)
                .values({
                  drugA: medA,
                  drugB: medB,
                  severityLevel: seedMatch.severityLevel,
                  mechanism: seedMatch.mechanism,
                  clinicalEffect: seedMatch.clinicalEffect,
                  managementAdvice: seedMatch.managementAdvice,
                  sources: sourcesList,
                  lastVerifiedAt: new Date(),
                  createdAt: new Date()
                })
                .returning()

              interactionsFound.push({
                medicationA: medications[i],
                medicationB: medications[j],
                severity: saved.severityLevel,
                mechanism: saved.mechanism,
                clinicalEffect: saved.clinicalEffect,
                management: saved.managementAdvice,
                sources: sourcesList,
                source: 'Mind Care Psychiatric Guidelines (Self-Enriched)'
              })
            } catch (saveErr) {
              console.error('Failed to cache seed interaction:', saveErr)
            }
            continue
          }

          // C. If still not found, execute Live PubMed and openFDA Lookup
          let pubMedArticles: { name: string; url: string }[] | null = null
          let fdaWarningText = ''

          // Fetch PubMed citations
          pubMedArticles = await fetchPubMedInteractions(medA, medB)

          // Fetch openFDA text warnings
          try {
            const fdaUrl = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(medA)}"+OR+openfda.brand_name:"${encodeURIComponent(medA)}"&limit=1`
            const fdaRes = await fetch(fdaUrl)
            if (fdaRes.ok) {
              const fdaData = await fdaRes.ok ? await fdaRes.json() : null
              fdaWarningText = fdaData?.results?.[0]?.drug_interactions?.[0] || ''
            }
          } catch (fdaErr) {
            console.warn('Live openFDA check failed during fallback:', fdaErr)
          }

          // Determine interaction severity & metadata
          const hasPubMedPapers = pubMedArticles && pubMedArticles.length > 0
          const hasFdaWarning = fdaWarningText && new RegExp(`\\b${medB}\\b`, 'i').test(fdaWarningText)

          if (hasPubMedPapers || hasFdaWarning) {
            const mergedText = (fdaWarningText + ' ' + (pubMedArticles?.map(a => a.name).join(' ') || '')).toLowerCase()

            let severityLevel: 'minor' | 'moderate' | 'major' | 'contraindicated' = 'moderate'
            let mechanism = 'Potential metabolic, transport, or synergistic pharmacodynamic interaction.'
            let clinicalEffect = 'Alteration of therapeutic levels or increased probability of adverse secondary reactions.'
            let managementAdvice = 'Consult a prescribing physician or pharmacist. Monitor clinically for changes in efficacy.'

            if (mergedText.includes('contraindicated') || mergedText.includes('do not use together') || mergedText.includes('serotonin syndrome')) {
              severityLevel = 'contraindicated'
              mechanism = 'Severe pharmacodynamic conflict leading to high systemic toxicity risk.'
              clinicalEffect = 'High risk of acute adverse events (e.g., Serotonin Syndrome, hypertensive crisis).'
              managementAdvice = 'Do not use concurrently. Contact your doctor immediately to discuss alternative therapies.'
            } else if (mergedText.includes('major') || mergedText.includes('qt prolongation') || mergedText.includes('torsades') || mergedText.includes('bleeding') || mergedText.includes('toxicity')) {
              severityLevel = 'major'
              mechanism = 'Significant cytochrome P450 pathway competition or additive cardiac QT intervals.'
              clinicalEffect = 'Increased risk of clinical toxicity, bleeding events, or severe CNS depression.'
              managementAdvice = 'Avoid combination if possible, or seek customized dose reductions under medical supervision.'
            }

            const sourcesList = pubMedArticles || [{ name: 'openFDA Drug Label Warnings', url: 'https://open.fda.gov' }]

            try {
              // Cache dynamic result in database
              const [saved] = await db
                .insert(drugInteractions)
                .values({
                  drugA: medA,
                  drugB: medB,
                  severityLevel,
                  mechanism,
                  clinicalEffect,
                  managementAdvice,
                  sources: sourcesList,
                  lastVerifiedAt: new Date(),
                  createdAt: new Date()
                })
                .returning()

              interactionsFound.push({
                medicationA: medications[i],
                medicationB: medications[j],
                severity: saved.severityLevel,
                mechanism: saved.mechanism,
                clinicalEffect: saved.clinicalEffect,
                management: saved.managementAdvice,
                sources: sourcesList,
                source: 'PubMed Medical Literature (Self-Enriched)'
              })
            } catch (cacheErr) {
              console.error('Failed to cache PubMed/FDA interaction:', cacheErr)
              // Return uncached result as fallback
              interactionsFound.push({
                medicationA: medications[i],
                medicationB: medications[j],
                severity: severityLevel,
                mechanism,
                clinicalEffect,
                management: managementAdvice,
                sources: sourcesList,
                source: 'PubMed Live Search'
              })
            }
          }
        }
      }

      results.interactions = {
        checkedCount: (cleanMeds.length * (cleanMeds.length - 1)) / 2,
        foundCount: interactionsFound.length,
        items: interactionsFound
      }
    }

    return results
}

export const pharmacologyTool = tool({
  description: 'Search drug details (side effects, warnings) from openFDA and check drug-drug interactions with PubMed and database caching.',
  inputSchema: pharmacologyInputSchema,
  execute: async (args) => executePharmacologyCheck(args)
})

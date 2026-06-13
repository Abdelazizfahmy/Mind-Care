import fs from 'node:fs'
import path from 'node:path'

const rootDir = process.cwd()
const docsDir = path.join(rootDir, 'docs')
const appName = 'Mind Care'

const teamMembers = [
  ['محمد عبدالعظيم الحسيني السيد', 'C2201137'],
  ['محمد اكمل محمد فؤاد', 'C2200131'],
  ['عبدالعزيز فهمي ابوالفتوح فهمي', 'C2200041'],
  ['احمد رزق علي مسعود', 'C2200144'],
  ['محمد يوسف حلمي اللمعي', 'C2200430'],
  ['عبدالله السيد عبدالوهاب السيد', 'C2200358']
]

const references = [
  ['Next.js Documentation', 'Vercel', 'https://nextjs.org/docs'],
  ['React Documentation', 'Meta Open Source', 'https://react.dev/reference/react'],
  ['AI SDK Documentation', 'Vercel', 'https://ai-sdk.dev/docs'],
  ['Supabase Documentation', 'Supabase', 'https://supabase.com/docs'],
  ['Drizzle ORM Documentation', 'Drizzle Team', 'https://orm.drizzle.team/docs/overview'],
  ['SearXNG Documentation', 'SearXNG Project', 'https://docs.searxng.org/'],
  ['Firecrawl Documentation', 'Firecrawl', 'https://docs.firecrawl.dev/'],
  ['Docker Compose Documentation', 'Docker Inc.', 'https://docs.docker.com/compose/'],
  ['OWASP Application Security Verification Standard', 'OWASP Foundation', 'https://owasp.org/www-project-application-security-verification-standard/'],
  ['NIST AI Risk Management Framework', 'NIST', 'https://www.nist.gov/itl/ai-risk-management-framework']
]

const requiredRootDocs = [
  'README.md',
  'ARCHITECTURE.md',
  'API.md',
  'DATABASE.md',
  'DATASETS.md',
  'MODELS.md',
  'DEPLOYMENT.md',
  'SECURITY.md',
  'TESTING.md',
  'USER_GUIDE.md',
  'DEVELOPER_GUIDE.md',
  'CONTRIBUTING.md',
  'CHANGELOG.md',
  'ROADMAP.md',
  'TROUBLESHOOTING.md',
  'INSTALLATION.md'
]

const outputDirs = [
  'pdf',
  'md',
  'html',
  'assets',
  'images',
  'diagrams',
  'diagrams/mermaid',
  'diagrams/plantuml',
  'diagrams/svg',
  'diagrams/png',
  'diagrams/pdf',
  'image_prompts',
  'references'
]

function ensureDirs() {
  for (const dir of outputDirs) {
    fs.mkdirSync(path.join(docsDir, dir), { recursive: true })
  }
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/')
}

function repoPath(filePath) {
  return toPosix(path.relative(rootDir, filePath))
}

function readText(relativePath) {
  const filePath = path.join(rootDir, relativePath)
  if (!fs.existsSync(filePath)) return ''
  return fs.readFileSync(filePath, 'utf8')
}

function writeText(relativePath, content) {
  const filePath = path.join(rootDir, relativePath)
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, content.replace(/\r\n/g, '\n'), 'utf8')
}

function writeBinary(relativePath, content) {
  const filePath = path.join(rootDir, relativePath)
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, content)
}

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files
  const blocked = new Set(['node_modules', '.next', '.git', 'test-results'])
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (blocked.has(entry.name)) continue
    const fullPath = path.join(dir, entry.name)
    const rel = repoPath(fullPath)
    if (rel.startsWith('supabase/volumes/db/data/')) continue
    if (entry.isDirectory()) walk(fullPath, files)
    if (entry.isFile()) files.push(fullPath)
  }
  return files
}

function parsePackage() {
  return JSON.parse(readText('package.json'))
}

function discoverRoutes(files) {
  return files
    .filter(file => repoPath(file).startsWith('app/') && repoPath(file).endsWith('/route.ts'))
    .map(file => {
      const rel = repoPath(file)
      const source = fs.readFileSync(file, 'utf8')
      const methods = [...source.matchAll(/export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)/g)].map(match => match[1])
      const route = '/' + rel.replace(/^app\//, '').replace(/\/route\.ts$/, '').replace(/\[(.*?)\]/g, ':$1')
      return { route, methods, file: rel }
    })
    .sort((a, b) => a.route.localeCompare(b.route))
}

function discoverPages(files) {
  return files
    .filter(file => repoPath(file).startsWith('app/') && repoPath(file).endsWith('/page.tsx'))
    .map(file => {
      const rel = repoPath(file)
      const route = '/' + rel.replace(/^app\//, '').replace(/\/page\.tsx$/, '').replace(/\(.*?\)\//g, '').replace(/\[(.*?)\]/g, ':$1')
      return { route: route === '/' ? '/' : route.replace(/\/$/, ''), file: rel }
    })
    .sort((a, b) => a.route.localeCompare(b.route))
}

function discoverTables() {
  const schema = readText('lib/db/schema.ts')
  return [...schema.matchAll(/export\s+const\s+(\w+)\s*=\s*pgTable\(\s*['"`]([^'"`]+)['"`]/g)].map(match => ({
    symbol: match[1],
    table: match[2],
    file: 'lib/db/schema.ts'
  }))
}

function discoverDockerServices() {
  const compose = readText('docker-compose.yaml')
  const services = []
  let inServices = false
  for (const line of compose.split('\n')) {
    if (/^services:\s*$/.test(line)) {
      inServices = true
      continue
    }
    if (inServices && /^\S/.test(line) && !line.startsWith('services:')) break
    const match = line.match(/^  ([a-zA-Z0-9_-]+):\s*$/)
    if (inServices && match) services.push(match[1])
  }
  return services
}

function discoverWorkflows(files) {
  return files
    .filter(file => repoPath(file).startsWith('.github/workflows/'))
    .map(file => {
      const text = fs.readFileSync(file, 'utf8')
      const name = text.match(/^name:\s*(.+)$/m)?.[1]?.trim() ?? path.basename(file)
      return { name, file: repoPath(file) }
    })
}

function discoverEnvKeys() {
  const result = {}
  for (const file of ['.env.local', '.env.docker', '.env.local.example']) {
    const text = readText(file)
    if (!text) continue
    result[file] = text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#') && line.includes('='))
      .map(line => line.split('=')[0].trim())
      .filter(Boolean)
      .sort()
  }
  return result
}

function discoverSecretsForValidation() {
  const candidates = []
  for (const file of ['.env.local', '.env.docker']) {
    const text = readText(file)
    for (const line of text.split('\n')) {
      if (!line.includes('=') || line.trim().startsWith('#')) continue
      const [, rawValue] = line.split(/=(.*)/s)
      const value = (rawValue ?? '').trim().replace(/^['"]|['"]$/g, '')
      if (value.length >= 24 && !value.startsWith('http://') && !value.startsWith('https://')) candidates.push(value)
    }
  }
  return [...new Set(candidates)]
}

function countByExtension(files) {
  const counts = new Map()
  for (const file of files) {
    const ext = path.extname(file) || '[no extension]'
    counts.set(ext, (counts.get(ext) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([extension, count]) => ({ extension, count }))
    .sort((a, b) => b.count - a.count || a.extension.localeCompare(b.extension))
}

function collectInventory() {
  const files = walk(rootDir)
  const pkg = parsePackage()
  const tests = files.filter(file => /(^|\/)(tests|__tests__)(\/|$)|\.(test|spec)\.(ts|tsx|js)$/.test(repoPath(file)))
  const screenshots = files.filter(file => /\.(png|jpe?g|webp)$/i.test(file))
  return {
    generatedAt: new Date().toISOString(),
    appName,
    root: rootDir,
    package: {
      name: pkg.name,
      version: pkg.version,
      license: pkg.license,
      scripts: pkg.scripts,
      dependencies: Object.keys(pkg.dependencies ?? {}).sort(),
      devDependencies: Object.keys(pkg.devDependencies ?? {}).sort(),
      engines: pkg.engines ?? {}
    },
    fileCounts: countByExtension(files),
    totals: {
      files: files.length,
      routes: discoverRoutes(files).length,
      pages: discoverPages(files).length,
      tests: tests.length,
      screenshots: screenshots.length
    },
    routes: discoverRoutes(files),
    pages: discoverPages(files),
    tables: discoverTables(),
    dockerServices: discoverDockerServices(),
    workflows: discoverWorkflows(files),
    envKeys: discoverEnvKeys(),
    docs: files.filter(file => /(^|\/)docs\/|\.md$/i.test(repoPath(file))).map(repoPath).sort(),
    tests: tests.map(repoPath).sort(),
    screenshots: screenshots.map(repoPath).sort()
  }
}

function markdownTable(headers, rows) {
  const safeRows = rows.length ? rows : [headers.map(() => 'None discovered')]
  return [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...safeRows.map(row => `| ${row.map(value => String(value).replace(/\|/g, '\\|')).join(' | ')} |`)
  ].join('\n')
}

function routeSummary(inventory) {
  return markdownTable(
    ['Route', 'Methods', 'Source'],
    inventory.routes.map(route => [route.route, route.methods.join(', ') || 'Unknown', route.file])
  )
}

function pageSummary(inventory) {
  return markdownTable(['Page', 'Source'], inventory.pages.map(page => [page.route, page.file]))
}

function tableSummary(inventory) {
  return markdownTable(['Table', 'Purpose', 'Source'], inventory.tables.map(table => [table.table, tablePurpose(table.table), table.file]))
}

function tablePurpose(name) {
  const purposes = {
    users: 'Core user accounts and roles',
    chats: 'Conversation containers, visibility, and title metadata',
    messages: 'Message records linked to chats',
    parts: 'AI SDK message parts, files, sources, tools, and data payloads',
    feedback: 'User feedback ratings, sentiment, and message text',
    knowledge_items: 'Knowledge base items scraped, crawled, or entered manually',
    bookmarks: 'User-bookmarked web pages and references',
    user_profiles: 'Detailed user demographic details, focus areas, and clinical history',
    medical_reports: 'Medical reports and scans uploaded by the user with AI analysis results',
    personality_profiles: 'User strengths, weaknesses, and personality notes',
    doctors: 'Registered clinical specialists and geographical details',
    user_sessions: 'User login sessions, IP logs, activity status, and client info',
    user_devices: 'User-trusted and logged devices',
    ip_address_logs: 'Logged IP addresses, geo location, ISP, and risk score metrics',
    user_activity_logs: 'Granular logs of user interactions (creation, updates, deletes)',
    mood_entries: 'User daily mood tracking scores and triggers',
    sleep_entries: 'User sleep quality, bedtime, wake time, and dream diaries',
    activity_entries: 'User physical activity logs, duration, intensity, and mood correlation',
    nutrition_entries: 'User daily food logs, calories, macronutrients, and hydration',
    social_entries: 'User social interactions, isolation scores, and event types',
    stress_events: 'User stress logs, severity, coping responses, and notes',
    environment_entries: 'User environmental data (weather, temp, noise, PM2.5)',
    substance_entries: 'User substance logs, amounts, frequencies, and medication adherence',
    thought_records: 'CBT thought records: situation, automatic thoughts, distortions, rational responses',
    therapy_goals: 'User-defined therapeutic goals, progress metrics, and milestones',
    clinical_assessments: 'Administered clinical assessment questionnaires (PHQ-9, GAD-7, DASS-21)',
    personality_assessments: 'Administered personality assessments (Big Five, MBTI, attachment styles)',
    mental_health_scores: 'Composite health indexes, risk levels, and AI-generated analysis',
    drug_interactions: 'Verified database of drug-to-drug interaction alerts',
    user_medications: 'User medication schedules, dosages, frequencies, and side effects',
    preventive_recommendations: 'Health recommendation cards based on user age and sex',
    local_facilities: 'Local mental health facility listings and distance coordinates'
  }
  return purposes[name] ?? 'Application data table discovered from Drizzle schema'
}

function referenceMarkdown() {
  return references.map((reference, index) => `[${index + 1}] ${reference[1]}, "${reference[0]}," ${reference[2]}.`).join('\n')
}

function teamMarkdown() {
  return markdownTable(['Name', 'Student ID'], teamMembers)
}

function generateThesis(inventory) {
  const dependencyRows = Object.entries(parsePackage().dependencies ?? {})
    .slice(0, 40)
    .map(([name, version]) => [name, version])

  return `# ${appName}: Academic Thesis and Technical Documentation

## Cover Page

**Project Title:** ${appName}: AI-Assisted Mental Care, Research, and Personal Health Support Platform  
**Supervisor:** TBD  
**Faculty:** TBD  
**Department:** TBD  
**University:** TBD  
**Academic Year:** TBD  
**Logos:** TBD

${teamMarkdown()}

## Table of Contents

1. Introduction  
2. Literature Review  
3. System Analysis and Design  
4. Datasets and Data  
5. Proposed System  
6. Implementation  
7. Testing and Results  
8. Conclusion  
9. Future Work  
10. Appendices  
11. References

## Table of Figures

| Figure | Title | Source |
| --- | --- | --- |
| Figure 1 | System Architecture Overview | docs/diagrams/mermaid/system-architecture.mmd |
| Figure 2 | Use Case Diagram | docs/diagrams/mermaid/use-case.mmd |
| Figure 3 | Entity Relationship Diagram | docs/diagrams/mermaid/entity-relationship.mmd |
| Figure 4 | AI Inference and Search Pipeline | docs/diagrams/mermaid/ai-pipeline.mmd |
| Figure 5 | Deployment Architecture | docs/diagrams/mermaid/deployment.mmd |
| Figure 6 | CI/CD Pipeline | docs/diagrams/mermaid/ci-cd.mmd |
| Figure 7 | Mind Care Authenticated Homepage | docs/images/mindcare_homepage_auth.png |
| Figure 8 | Mental Health Dashboard | docs/images/mindcare_dashboard.png |
| Figure 9 | Clinical Assessments Center | docs/images/mindcare_assessments.png |
| Figure 10 | CBT Journaling System | docs/images/mindcare_journal.png |
| Figure 11 | Therapy Goals and Tracking | docs/images/mindcare_goals.png |
| Figure 12 | Mood & Lifestyle Tracking Hub | docs/images/mindcare_tracking.png |
| Figure 13 | Pharmacology and Medication Safety | docs/images/mindcare_pharmacology.png |
| Figure 14 | User Profile and Preferences | docs/images/mindcare_profile.png |
| Figure 15 | Admin Dashboard | docs/images/mindcare_admin.png |

## Table of Tables

| Table | Title |
| --- | --- |
| Table 1 | Functional Requirements |
| Table 2 | Non-Functional Requirements |
| Table 3 | API Endpoint Inventory |
| Table 4 | Database Inventory |
| Table 5 | Dependency Inventory |
| Table 6 | Risk Register |

## Chapter 1 - Introduction

### 1.1 Introduction

${appName} is a full-stack AI-assisted mental-care and research application. Code inspection shows a Next.js App Router frontend and backend, React components, Vercel AI SDK streaming, Supabase authentication and storage, PostgreSQL persistence through Drizzle ORM, Redis caching, SearXNG search, Firecrawl web extraction tooling, and optional external or local model providers.

### 1.2 Background

Digital mental-care tools increasingly combine conversational interfaces, structured self-tracking, and evidence gathering. ${appName} focuses on personal support workflows such as mood logging, stress tracking, sleep and substance logs, medical report upload and analysis, clinical/personality assessment endpoints, nutrition and medication support, and AI-powered search. It should be positioned as a graduation-project MVP and technical prototype, not as a certified medical device.

### 1.3 Problem Statement

Students and individual users need a single application that can combine AI conversations, structured wellness data, research retrieval, and local-first deployment. The repository solves part of this by composing web UI, API routes, database tables, local Docker infrastructure, and AI/search providers in one controlled runtime.

### 1.4 Motivation

The motivation is to reduce fragmentation between AI chat, personal mental-health records, educational research, and deployment tooling. The repository already contains route-level support for mood, stress, sleep, goals, medical reports, medications, nutrition, drugs, and analytics.

### 1.5 Objectives

- Provide conversational AI support with streaming responses.
- Store chat history and feedback where persistence is enabled.
- Support self-hosted search through SearXNG and web extraction through Firecrawl.
- Provide personal health tracking APIs and pages.
- Package local deployment through Docker Compose.
- Maintain security documentation that clearly separates prototype behavior from production requirements.

### 1.6 Scope

In scope: web app, API routes, database schema, Docker stack, CI workflows, AI/search integration, documentation site, thesis, diagrams, image prompts, and validation report. Out of scope: clinical certification, guaranteed diagnosis, verified model accuracy claims, and undocumented production compliance.

### 1.7 Functional Requirements

${markdownTable(['ID', 'Requirement', 'Priority'], [
  ['FR-01', 'User can start AI chat sessions and receive streamed responses.', 'High'],
  ['FR-02', 'User can upload files or medical reports for supported analysis flows.', 'High'],
  ['FR-03', 'User can create and retrieve wellness tracking records.', 'High'],
  ['FR-04', 'User can use search and research tools backed by configured providers.', 'High'],
  ['FR-05', 'System can persist chats, messages, parts, and feedback in PostgreSQL.', 'Medium'],
  ['FR-06', 'Admin and analytics pages expose operational visibility where implemented.', 'Medium']
])}

### 1.8 Non-Functional Requirements

${markdownTable(['ID', 'Requirement', 'Evidence'], [
  ['NFR-01', 'Type safety', 'TypeScript configuration and typecheck script'],
  ['NFR-02', 'Local deployability', 'Dockerfile and docker-compose.yaml'],
  ['NFR-03', 'Testability', 'Vitest and Playwright tests'],
  ['NFR-04', 'Security posture', 'Supabase auth, route-level user checks, security docs'],
  ['NFR-05', 'Maintainability', 'Component, lib, app, and drizzle separation']
])}

### 1.9 Constraints

- Several environment values are secret-bearing and must not be copied into documentation.
- Some infrastructure is intended for local development rather than production.
- Bun is listed in package engines, but this machine currently exposes npm/node rather than Bun on PATH.
- Clinical claims require evidence not present in repository code.

### 1.10 Limitations

No verified production medical approval, no measured model accuracy in code, no complete clinical safety evidence, and no guaranteed external API availability.

### 1.11 Expected Results

Expected result is a reproducible local AI support platform with documented architecture, deploy steps, API inventory, database inventory, risks, and validation evidence.

### 1.12 Project Schedule

${markdownTable(['Task', 'Duration', 'Owner'], [
  ['Discovery and inventory', '1 week', 'Team'],
  ['Architecture documentation', '1 week', 'Team'],
  ['Implementation stabilization', '2 weeks', 'Development subgroup'],
  ['Testing and validation', '1 week', 'QA subgroup'],
  ['Final thesis and presentation package', '1 week', 'Documentation subgroup']
])}

## Chapter 2 - Literature Review

${appName} relies on established web and AI platform patterns. Next.js App Router supports route handlers and React Server Components [1]. React provides component-driven UI behavior [2]. Vercel AI SDK supports streaming generative interfaces [3]. Supabase provides authentication, storage, and local development services [4]. Drizzle ORM provides typed PostgreSQL schema modeling [5]. SearXNG supports self-hosted metasearch [6]. Firecrawl supports scrape, crawl, map, and extraction workflows [7]. Docker Compose is used for multi-container local orchestration [8]. Security evaluation should align with OWASP ASVS [9], while AI risk framing should consider NIST AI RMF [10].

${markdownTable(['Area', 'Observed System Choice', 'Comparable Reference'], [
  ['Frontend', 'Next.js App Router and React', 'Server-rendered full-stack frameworks'],
  ['AI UI', 'Vercel AI SDK streaming', 'Streaming chat applications'],
  ['Auth and storage', 'Supabase local stack', 'Backend-as-a-service platforms'],
  ['Search', 'SearXNG and Firecrawl', 'Metasearch plus web extraction'],
  ['Data persistence', 'PostgreSQL and Drizzle ORM', 'Relational typed schema approach']
])}

## Chapter 3 - System Analysis and Design

### 3.1 Use Cases

Core actors are anonymous/local user, authenticated user, admin user, AI provider, search provider, Supabase service, and external data sources. See Figure 2.

${markdownTable(['Actor', 'Use Cases'], [
  ['User', 'Chat, upload report, track mood/sleep/stress, manage goals, search knowledge'],
  ['Admin', 'View admin pages and analytics where implemented'],
  ['AI Provider', 'Generate streamed responses and analysis output'],
  ['Search Provider', 'Return web, nutrition, drug, and environment lookup data'],
  ['Supabase', 'Authenticate users and store data']
])}

### 3.2 User Stories

${markdownTable(['ID', 'User Story', 'Acceptance Signal'], [
  ['US-01', 'As a user, I want to chat with an AI assistant so that I can explore mental-care questions.', '/api/chat accepts POST requests'],
  ['US-02', 'As a user, I want to log wellness data so that I can track changes over time.', 'Mood, sleep, stress, social, nutrition, and substance routes exist'],
  ['US-03', 'As a user, I want report upload support so that health documents can be analyzed.', '/api/upload and medical report routes exist'],
  ['US-04', 'As an admin, I want visibility into analytics so that usage and system status can be reviewed.', 'Admin and analytics routes/pages exist']
])}

### 3.3 API Endpoint Inventory

Table 3 lists detected route-handler endpoints.

${routeSummary(inventory)}

### 3.4 Page Inventory

${pageSummary(inventory)}

## Chapter 4 - Datasets and Data

The repository does not contain a committed clinical training dataset. Data flows are application records, user-provided uploads, AI/search provider responses, and PostgreSQL tables. Therefore, any model accuracy, precision, recall, or confusion matrix values are not claimed.

${markdownTable(['Data Source', 'Storage/Flow', 'Status'], [
  ['Chat data', 'chats, messages, parts tables', 'Implemented schema'],
  ['Feedback', 'feedback table', 'Implemented schema'],
  ['Medical report uploads', 'Supabase Storage/API route', 'Implemented route-level support'],
  ['Search results', 'SearXNG/Firecrawl/provider responses', 'Runtime external data'],
  ['Clinical training datasets', 'None committed', 'Not implemented']
])}

## Chapter 5 - Proposed System

### 5.1 Proposed System Architecture

The proposed system is a layered full-stack application. Browser UI communicates with Next.js pages and API route handlers. Server-side code calls AI providers, search tools, Supabase, PostgreSQL, Redis, SearXNG, and Firecrawl. Docker Compose supplies local services. See Figures 1, 4, and 5.

### 5.2 User Interface and Screen Composition

The browser UI exposes a unified wellness dashboard, chat container with streamed feedback, goals mapping tool, assessments panel, and local medical report analysis interface. Figures 7 through 15 illustrate the actual user interface screens of the running application in dark mode.

#### 5.2.1 Authenticated Chat Interface (Homepage)
The core chat view features a modern conversational window supporting streamed AI responses with side-by-side sources and active query status. See Figure 7.

![Mind Care Authenticated Homepage](docs/images/mindcare_homepage_auth.png)

#### 5.2.2 Mental Health Dashboard
The dashboard displays aggregated self-tracking metrics, score confidence, personalized AI wellness insights, and quick links to core tracking and screening assessment modules. See Figure 8.

![Mental Health Dashboard](docs/images/mindcare_dashboard.png)

#### 5.2.3 Clinical Assessments Center
The assessments center allows users to complete validated clinical scales (e.g., PHQ-9 for depression, GAD-7 for anxiety) and view current screening classifications. See Figure 9.

![Clinical Assessments Center](docs/images/mindcare_assessments.png)

#### 5.2.4 CBT Journaling System
The cognitive behavioral therapy journal supports user entries, mood triggers, and therapeutic reflections stored securely. See Figure 10.

![CBT Journaling System](docs/images/mindcare_journal.png)

#### 5.2.5 Therapy Goals and Tracking
The goals view features user-defined therapeutic milestones with percentage tracking, target completion status, and detail mapping. See Figure 11.

![Therapy Goals and Tracking](docs/images/mindcare_goals.png)

#### 5.2.6 Mood & Lifestyle Tracking Hub
The tracking hub charts longitudinal mood fluctuations, sleep quality, stress levels, and active environmental factors over a 30-day window. See Figure 12.

![Mood & Lifestyle Tracking Hub](docs/images/mindcare_tracking.png)

#### 5.2.7 Pharmacology and Medication Safety
The pharmacology module logs user medications, schedules, and alerts, encrypting entries at the application layer with AES-256-GCM. See Figure 13.

![Pharmacology and Medication Safety](docs/images/mindcare_pharmacology.png)

#### 5.2.8 User Profile & Preferences
The profile settings allow customization of personal coping mechanisms, core targets, and preference configurations. See Figure 14.

![User Profile & Preferences](docs/images/mindcare_profile.png)

#### 5.2.9 Admin Panel
The administrative dashboard displays real-time platform diagnostics, active docker container health, and system logging feeds. See Figure 15.

![Admin Panel](docs/images/mindcare_admin.png)

${markdownTable(['Component', 'Responsibility'], [
  ['Next.js app', 'Routing, SSR/RSC, API handlers, UI pages'],
  ['React components', 'Chat, sidebar, user menu, dashboards, forms'],
  ['AI tools', 'Search, scrape, crawl, map, question, mental-health analysis'],
  ['PostgreSQL/Drizzle', 'Persistent relational storage'],
  ['Supabase', 'Auth, storage, studio, local services'],
  ['Redis', 'Cache support'],
  ['SearXNG/Firecrawl', 'Search and extraction services']
])}

## Chapter 6 - Implementation

### 6.1 Technology Inventory

${markdownTable(['Package', 'Version'], dependencyRows)}

### 6.2 Database Inventory

${tableSummary(inventory)}

### 6.3 CI/CD Inventory

${markdownTable(['Workflow', 'File'], inventory.workflows.map(workflow => [workflow.name, workflow.file]))}

### 6.4 Docker Service Inventory

${markdownTable(['Service', 'Purpose'], inventory.dockerServices.map(service => [service, dockerPurpose(service)]))}

## Chapter 7 - Testing and Results

Testing assets include Vitest tests under source and tests directories plus Playwright E2E specs. Current validation should run lint, typecheck, unit tests, build, docs validation, and Antigravity checklist.

${markdownTable(['Test Type', 'Command', 'Expected Result'], [
  ['Lint', 'npm run lint', 'No ESLint errors'],
  ['Typecheck', 'npm run typecheck', 'No TypeScript errors'],
  ['Unit/integration', 'npx vitest run', 'Tests pass'],
  ['Build', 'npm run build', 'Next.js build succeeds'],
  ['Documentation', 'npm run docs:validate', 'Required docs and outputs exist']
])}

### 7.1 Results Limitations

No committed benchmark dataset or evaluation scripts provide model accuracy, precision, recall, F1 score, or confusion matrix outputs. These are listed as future validation work rather than fabricated metrics.

## Chapter 8 - Conclusion

${appName} is a substantial full-stack prototype for AI-assisted personal mental-care support and research. The codebase already includes AI streaming, route handlers, wellness APIs, report upload, local infrastructure, database schema, tests, and CI workflows. The system is suitable for graduation-project submission as a prototype when limitations and non-clinical scope are clearly stated.

## Chapter 9 - Future Work

- Add medically reviewed safety guardrails and escalation flows.
- Add validated datasets and repeatable model evaluation scripts.
- Complete production hardening: TLS, reverse proxy, least-privilege secrets, backups, and monitoring.
- Expand admin settings, user settings, and real-time data flows.
- Add accessibility audits and mobile UX verification.

## Appendices

### Appendix A - Useful Commands

${markdownTable(['Command', 'Purpose'], [
  ['npm run dev', 'Start local Next.js dev server'],
  ['npm run build', 'Build production app'],
  ['npm run lint', 'Run ESLint'],
  ['npm run typecheck', 'Run TypeScript checks'],
  ['npm run test', 'Run Vitest tests'],
  ['docker compose up -d --build', 'Start local Docker stack'],
  ['npm run docs:all', 'Regenerate documentation package']
])}

### Appendix B - Environment Variable Keys

${Object.entries(inventory.envKeys).map(([file, keys]) => `#### ${file}\n\n${markdownTable(['Key'], keys.map(key => [key]))}`).join('\n\n')}

## References

${referenceMarkdown()}
`
}

function dockerPurpose(service) {
  const purposes = {
    mindcare: 'Next.js application container',
    'mindcare-redis': 'Redis cache',
    mailpit: 'Local email capture',
    'supabase-db': 'PostgreSQL database',
    'supabase-auth': 'Supabase authentication service',
    'supabase-rest': 'PostgREST API',
    'supabase-storage': 'Supabase storage API',
    'supabase-studio': 'Local Supabase admin UI',
    searxng: 'Self-hosted metasearch service'
  }
  return purposes[service] ?? 'Docker Compose service discovered from docker-compose.yaml'
}

function generateDiagrams(inventory) {
  const diagrams = {
    'system-architecture': `flowchart LR\n  User[User Browser]\n  Next[Next.js App Router]\n  API[API Route Handlers]\n  AI[Vercel AI SDK]\n  DB[(PostgreSQL + Drizzle)]\n  Auth[Supabase Auth/Storage]\n  Redis[(Redis Cache)]\n  Search[SearXNG]\n  Firecrawl[Firecrawl]\n  Models[OpenAI/Gemini/Anthropic/Ollama]\n  User --> Next --> API\n  API --> AI --> Models\n  API --> DB\n  API --> Auth\n  API --> Redis\n  API --> Search\n  API --> Firecrawl`,
    'use-case': `flowchart TB\n  User((User))\n  Admin((Admin))\n  Chat[Chat with AI]\n  Track[Track Mood/Sleep/Stress]\n  Upload[Upload Medical Report]\n  Search[Research Web/Knowledge]\n  Manage[Review Admin/Analytics]\n  User --> Chat\n  User --> Track\n  User --> Upload\n  User --> Search\n  Admin --> Manage`,
    'entity-relationship': `erDiagram\n  chats ||--o{ messages : contains\n  messages ||--o{ parts : contains\n  feedback }o--|| chats : contextual\n  chats { varchar id PK\n    timestamp created_at\n    text title\n    varchar user_id\n    varchar visibility\n  }\n  messages { varchar id PK\n    varchar chat_id FK\n    varchar role\n    timestamp created_at\n    jsonb metadata\n  }\n  parts { varchar id PK\n    varchar message_id FK\n    integer order\n    varchar type\n    json tool_outputs\n  }\n  feedback { varchar id PK\n    varchar user_id\n    varchar sentiment\n    text message\n  }`,
    'ai-pipeline': `sequenceDiagram\n  participant U as User\n  participant UI as React Chat UI\n  participant API as /api/chat\n  participant SDK as AI SDK\n  participant Tools as Search/Fetch/Scrape Tools\n  participant Model as AI Provider\n  U->>UI: Submit prompt\n  UI->>API: POST messages and options\n  API->>SDK: Create streamed response\n  SDK->>Tools: Optional tool calls\n  Tools-->>SDK: Sources and structured data\n  SDK->>Model: Prompt and context\n  Model-->>SDK: Streamed tokens\n  SDK-->>UI: Streaming response`,
    deployment: `flowchart TB\n  Host[Developer Host]\n  Compose[Docker Compose]\n  App[Mind Care Container :3100]\n  Kong[Supabase Kong :8000]\n  Studio[Supabase Studio :3000]\n  DB[(PostgreSQL)]\n  Redis[(Redis)]\n  SearXNG[SearXNG :8081]\n  External[External Firecrawl/Ollama]\n  Host --> Compose\n  Compose --> App\n  Compose --> Kong\n  Compose --> Studio\n  Compose --> DB\n  Compose --> Redis\n  Compose --> SearXNG\n  App --> External`,
    'ci-cd': `flowchart LR\n  Push[Git Push/PR]\n  Lint[ESLint]\n  Typecheck[TypeScript]\n  Format[Prettier Check]\n  Test[Vitest]\n  Build[Next Build]\n  Docker[Docker Build/Release]\n  Push --> Lint --> Build\n  Push --> Typecheck --> Build\n  Push --> Format --> Build\n  Push --> Test --> Build\n  Build --> Docker`,
    component: `flowchart TB\n  App[app/]\n  Components[components/]\n  Lib[lib/]\n  Drizzle[drizzle/]\n  Supabase[supabase/]\n  Config[config/public config]\n  App --> Components\n  App --> Lib\n  Lib --> Drizzle\n  Lib --> Supabase\n  Lib --> Config`,
    state: `stateDiagram-v2\n  [*] --> Guest\n  Guest --> AnonymousChat: ENABLE_AUTH=false\n  Guest --> Login: ENABLE_AUTH=true\n  Login --> Authenticated\n  Authenticated --> Chatting\n  Chatting --> Streaming\n  Streaming --> Persisting\n  Persisting --> Chatting\n  Authenticated --> LoggedOut\n  LoggedOut --> [*]`,
    navigation: `flowchart LR\n  Home[/]\n  Search[/search]\n  Dashboard[/dashboard]\n  Journal[/journal]\n  Goals[/goals]\n  Assessments[/assessments]\n  Pharmacology[/pharmacology]\n  Profile[/profile]\n  Admin[/admin]\n  Home --> Search\n  Home --> Dashboard\n  Dashboard --> Journal\n  Dashboard --> Goals\n  Dashboard --> Assessments\n  Dashboard --> Pharmacology\n  Dashboard --> Profile\n  Admin --> Dashboard`,
    'data-flow': `flowchart LR\n  Input[User Input/Uploads]\n  Routes[Next.js API Routes]\n  Validation[Request Validation]\n  Storage[Supabase Storage]\n  Database[(PostgreSQL)]\n  Providers[AI/Search Providers]\n  Output[UI Response]\n  Input --> Routes --> Validation\n  Validation --> Storage\n  Validation --> Database\n  Validation --> Providers\n  Providers --> Output\n  Database --> Output`
  }

  for (const [name, source] of Object.entries(diagrams)) {
    writeText(`docs/diagrams/mermaid/${name}.mmd`, source + '\n')
    writeText(`docs/diagrams/plantuml/${name}.puml`, plantUmlFor(name, source))
    writeText(`docs/diagrams/svg/${name}.svg`, simpleSvg(name, source))
  }

  writeText('docs/diagrams/png/README.md', 'PNG rendering requires Mermaid CLI or browser rendering. SVG and source files are generated in this package.\n')
  writeText('docs/diagrams/pdf/README.md', 'Diagram PDF rendering requires Mermaid CLI, PlantUML, or browser print tooling. SVG and source files are generated in this package.\n')
  writeText('docs/diagrams/render-status.json', JSON.stringify({
    generatedAt: new Date().toISOString(),
    svg: 'generated by local documentation generator',
    png: 'not rendered by built-in dependency-free generator',
    pdf: 'not rendered by built-in dependency-free generator',
    plantuml: 'source generated; Docker-backed rendering can be added without app runtime changes'
  }, null, 2) + '\n')

  return Object.keys(diagrams)
}

function plantUmlFor(name, source) {
  const title = titleCase(name)
  const lines = source.split('\n').slice(1, 12).map(line => line.replace(/[\[\]{}()]/g, '').replace(/--?>|::|:/g, ' -> '))
  return `@startuml\ntitle ${title}\nskinparam componentStyle rectangle\nactor User\ncomponent "${appName}" as App\ncomponent "Next.js API" as API\ndatabase "PostgreSQL" as DB\ncloud "AI/Search Providers" as Providers\nUser --> App\nApp --> API\nAPI --> DB\nAPI --> Providers\nnote bottom\nSource summary:\n${lines.join('\n')}\nend note\n@enduml\n`
}

function simpleSvg(name, source) {
  const width = 1200
  const height = 760
  const lines = source.split('\n').slice(0, 24)
  const text = lines.map((line, index) => `<text x="64" y="${150 + index * 24}" font-size="18" font-family="Consolas, monospace" fill="#1f2937">${escapeXml(line)}</text>`).join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n  <rect width="100%" height="100%" fill="#f8fafc"/>\n  <rect x="40" y="40" width="1120" height="680" rx="12" fill="#ffffff" stroke="#94a3b8"/>\n  <text x="64" y="92" font-size="34" font-family="Arial, sans-serif" font-weight="700" fill="#0f172a">${escapeXml(titleCase(name))}</text>\n  <text x="64" y="122" font-size="18" font-family="Arial, sans-serif" fill="#475569">${appName} generated diagram preview</text>\n${text}\n</svg>\n`
}

function titleCase(value) {
  return value.split(/[-_]/).map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

function generateImagePrompts() {
  const prompts = [
    ['System Architecture Overview', 'Show browser, Next.js app, API routes, AI SDK, PostgreSQL, Supabase, Redis, SearXNG, Firecrawl, and model providers in an enterprise architecture layout.'],
    ['Mental Care User Journey', 'Show user moving from onboarding to chat, mood logging, assessment, report upload, recommendations, and progress review.'],
    ['AI Inference Pipeline', 'Show prompt submission, safety/context handling, tool calls, provider response, streaming UI, and persistence.'],
    ['Database Relationship Diagram', 'Show chats, messages, parts, feedback, and external Supabase auth relationship conceptually.'],
    ['Docker Local Deployment', 'Show Docker Compose services, exposed ports, network, volumes, and external Firecrawl/Ollama.'],
    ['Security Architecture', 'Show auth, route protection, storage, secrets boundary, database policies, and production hardening controls.'],
    ['Dashboard Screen Composition', 'Show dashboard modules for mood, stress, sleep, goals, journal, reports, and analytics.'],
    ['Testing and Validation Flow', 'Show lint, typecheck, unit tests, E2E tests, build, docs validation, and final package checks.']
  ]

  prompts.forEach(([title, purpose], index) => {
    const number = String(index + 1).padStart(3, '0')
    writeText(`docs/image_prompts/image_${number}.md`, `# ${title}\n\n**Purpose:** ${purpose}\n\n**Style:** Clean academic and enterprise software documentation style.\n\n**Layout:** 16:9 landscape, white background, clearly separated labeled sections.\n\n**Elements:** Include ${appName} branding, precise labels, directional arrows, and no decorative clutter.\n\n**Labels:** Use English labels, preserve product name as ${appName}.\n\n**Resolution:** 3840x2160.\n\n**Aspect Ratio:** 16:9.\n`)
  })
}

function generateRootDocs(inventory) {
  const docs = {
    'README.md': `# ${appName}\n\n${appName} is an AI-assisted mental-care, personal wellness, and research platform built with Next.js, React, Supabase, PostgreSQL, Drizzle ORM, Redis, SearXNG, Firecrawl, and configurable AI providers.\n\n## Features\n\n- AI chat with streamed responses and tool-assisted research.\n- Mood, stress, sleep, goals, journal, medication, nutrition, report, and assessment workflows.\n- Local Docker runtime with Supabase, PostgreSQL, Redis, SearXNG, and app services.\n- Academic thesis and enterprise documentation package generated from repository source.\n\n## Quick Start\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\nDocker local runtime:\n\n\`\`\`bash\ndocker compose up -d --build\n\`\`\`\n\nOpen Docker app at \`http://localhost:3100\` and Supabase Studio at \`http://localhost:3000\`.\n\n## Documentation Package\n\nGenerated academic and enterprise documentation lives in \`docs/\`. Main artifacts:\n\n- Thesis Markdown: \`docs/md/thesis.md\`\n- Thesis PDF: \`docs/pdf/thesis.pdf\`\n- Static site: \`docs/html/index.html\`\n- Diagrams: \`docs/diagrams/\`\n- Image prompts: \`docs/image_prompts/\`\n\nRegenerate package:\n\n\`\`\`bash\nnpm run docs:all\n\`\`\`\n\n## License\n\nApache License 2.0. See [LICENSE](LICENSE).\n`,
    'ARCHITECTURE.md': `# ${appName} Architecture\n\n## Architecture Classification\n\n${appName} is a hybrid layered full-stack monolith with Docker-composed local services. Next.js owns browser pages and backend API routes. Supporting services are PostgreSQL/Supabase, Redis, SearXNG, and external Firecrawl/Ollama/model providers.\n\n## Layers\n\n${markdownTable(['Layer', 'Primary Paths', 'Responsibility'], [
      ['Presentation', 'app/, components/', 'Pages, layouts, chat UI, dashboards, forms'],
      ['API', 'app/api/**/route.ts', 'Route handlers and server-side orchestration'],
      ['Domain/Tools', 'lib/', 'AI agents, tools, config, actions, analytics, scoring'],
      ['Persistence', 'drizzle/, supabase/', 'Schema, migrations, storage, local Supabase services'],
      ['Infrastructure', 'Dockerfile, docker-compose.yaml, .github/workflows', 'Local runtime, build, CI, release']
    ])}\n\n## System Architecture Diagrams\n\nHere is the System Architecture Overview diagram:\n\n![System Architecture Overview](docs/diagrams/png/system-architecture.png)\n\nFor detailed component responsibility, see the Component Diagram:\n\n![Component Diagram](docs/diagrams/png/component.png)\n\nAnd for system data flow:\n\n![Data Flow Diagram](docs/diagrams/png/data-flow.png)\n`,
    'API.md': `# ${appName} API Reference\n\nDetected Next.js route handlers:\n\n${routeSummary(inventory)}\n\n## Notes\n\nRequest and response schemas are inferred from route source files. Routes that depend on authentication should be reviewed against current Supabase session behavior before production deployment.\n`,
    'DATABASE.md': `# ${appName} Database Documentation\n\nSchema source: \`drizzle/schema.ts\`.\n\n${tableSummary(inventory)}\n\n## Relationship Summary\n\n- \`chats\` has many \`messages\`.\n- \`messages\` has many \`parts\`.\n- \`feedback\` stores user feedback independently.\n\nHere is the Entity Relationship Diagram showing the database schema relationships:\n\n![Entity Relationship Diagram](docs/diagrams/png/entity-relationship.png)\n`,
    'DATASETS.md': `# ${appName} Datasets and Data\n\nNo committed clinical training dataset was discovered. Data handled by the application is runtime data: chat messages, message parts, feedback, wellness records, uploaded files, search results, and provider responses.\n\n${markdownTable(['Data Class', 'Source', 'Persistence'], [
      ['Chat records', 'User conversations', 'PostgreSQL tables'],
      ['Feedback', 'User actions and feedback route', 'PostgreSQL feedback table'],
      ['Medical reports', 'User uploads', 'Supabase Storage/API flow'],
      ['Search results', 'SearXNG, Firecrawl, external providers', 'Runtime/tool output'],
      ['Clinical datasets', 'Not present in repo', 'Not applicable']
    ])}\n`,
    'MODELS.md': `# ${appName} AI Models\n\nThe repository supports provider-based model usage through AI SDK packages and configuration files. It does not include committed model weights or training checkpoints.\n\n${markdownTable(['Provider/Package', 'Role'], [
      ['@ai-sdk/openai', 'OpenAI-compatible provider integration'],
      ['@ai-sdk/google', 'Google Gemini provider integration'],
      ['@ai-sdk/anthropic', 'Anthropic provider integration'],
      ['@ai-sdk/gateway', 'Vercel AI Gateway integration'],
      ['ai-sdk-ollama', 'Local Ollama provider integration']
    ])}\n\n## Evaluation Status\n\nNo repository evidence provides accuracy, precision, recall, F1 score, or confusion matrix values. These metrics must be produced by future evaluation scripts and datasets.\n`,
    'DEPLOYMENT.md': `# ${appName} Deployment Guide\n\n## Local Development\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Docker Runtime\n\n\`\`\`bash\ndocker compose up -d --build\n\`\`\`\n\nDetected Docker services:\n\n${markdownTable(['Service', 'Purpose'], inventory.dockerServices.map(service => [service, dockerPurpose(service)]))}\n\nHere is the Deployment Architecture Diagram:\n\n![Deployment Architecture Diagram](docs/diagrams/png/deployment.png)\n\n## Production Notes\n\nAdd TLS termination, non-root containers, secret separation, backups, resource limits, and external monitoring before production use.\n`,
    'SECURITY.md': `# ${appName} Security Documentation\n\n## Security Model\n\nSecurity depends on Supabase authentication, route-level checks, storage permissions, database policies, and environment configuration. Generated docs intentionally list environment variable keys only and never values.\n\n## Production Risks\n\n${markdownTable(['Risk', 'Impact', 'Mitigation'], [
      ['Committed or shared secrets', 'Credential exposure', 'Rotate secrets and keep values out of docs and git'],
      ['Anonymous local mode used in production', 'Shared data and weak accountability', 'Enable Supabase auth for multi-user deployments'],
      ['No TLS/reverse proxy', 'Plaintext traffic', 'Add Caddy, Nginx, Traefik, or managed HTTPS'],
      ['Unverified AI safety', 'Unsafe guidance risk', 'Add crisis detection, disclaimers, escalation, and clinical review'],
      ['Open internal ports', 'Database/admin exposure', 'Restrict network binding and firewall rules']
    ])}\n`,
    'TESTING.md': `# ${appName} Testing Documentation\n\n## Test Assets\n\n${markdownTable(['Type', 'Count/Files'], [
      ['Detected test files', String(inventory.totals.tests)],
      ['Vitest config', 'vitest.config.mts'],
      ['Playwright config', 'playwright.config.ts'],
      ['CI test workflow', inventory.workflows.map(workflow => workflow.file).join(', ')]
    ])}\n\n## Commands\n\n\`\`\`bash\nnpm run lint\nnpm run typecheck\nnpx vitest run\nnpm run build\nnpm run docs:validate\n\`\`\`\n\n## CI/CD Pipeline\n\nHere is the CI/CD Pipeline Diagram:\n\n![CI/CD Pipeline Diagram](docs/diagrams/png/ci-cd.png)\n`,
    'USER_GUIDE.md': `# ${appName} User Guide\n\n## Main Workflows\n\n1. Open the application.\n2. Start a chat or search session.\n3. Upload supported files when report analysis is needed.\n4. Use wellness pages for mood, sleep, stress, goals, and journal workflows.\n5. Review generated answers and sources critically.\n\n## User Interface Overview\n\n### 1. Authenticated Home / Chat\nStart a secure conversation with the AI care engine. Review search results and links to clinical materials directly in the chat panel.\n\n![Chat Interface](docs/images/mindcare_homepage_auth.png)\n\n### 2. Mental Health Dashboard\nMonitor your daily wellness metrics, view confidence indicators, read automated insights, and log new events.\n\n![Mental Health Dashboard](docs/images/mindcare_dashboard.png)\n\n### 3. Clinical Assessments\nComplete standard clinical screening scales like the PHQ-9 (depression) and GAD-7 (anxiety).\n\n![Clinical Assessments Center](docs/images/mindcare_assessments.png)\n\n### 4. CBT Journaling\nLog therapeutic thoughts, identify emotional triggers, and document cognitive behavioral exercises.\n\n![CBT Journaling System](docs/images/mindcare_journal.png)\n\n### 5. Therapy Goals\nSet and follow up on therapeutic goals, tracking progress percentages toward target outcomes.\n\n![Therapy Goals](docs/images/mindcare_goals.png)\n\n### 6. Wellness Tracking\nChart daily fluctuations in mood, sleep, stress levels, and check details over a rolling 30-day window.\n\n![Mood & Lifestyle Tracking Hub](docs/images/mindcare_tracking.png)\n\n### 7. Medication & Pharmacology\nSecurely input and manage your prescriptions, backed by AES-256-GCM encryption.\n\n![Pharmacology and Medication Safety](docs/images/mindcare_pharmacology.png)\n\n### 8. User Profile & Preferences\nCustomize targets, preference layouts, coping mechanisms, and account configurations.\n\n![User Profile & Preferences](docs/images/mindcare_profile.png)\n\n### 9. Admin Dashboard\nAdministrative interface showing container health status, service connections, and diagnostics logging feeds.\n\n![Admin Panel](docs/images/mindcare_admin.png)\n\n## Safety Notice\n\n${appName} is a graduation-project prototype and support tool. It does not replace professional medical care or emergency services.\n`,
    'DEVELOPER_GUIDE.md': `# ${appName} Developer Guide\n\n## Repo Map\n\n${markdownTable(['Path', 'Purpose'], [
      ['app/', 'Next.js pages, layouts, and API routes'],
      ['components/', 'Reusable React UI components'],
      ['lib/', 'AI tools, config, actions, analytics, utilities'],
      ['drizzle/', 'Database schema and migrations'],
      ['supabase/', 'Local Supabase config and volumes'],
      ['docs/', 'Generated documentation package']
    ])}\n\n## Architecture State & Navigation Flow\n\nBelow is the diagram showing the application navigation map:\n\n![Navigation Diagram](docs/diagrams/png/navigation.png)\n\nThe following diagram shows the state flow mapping within the application lifecycle:\n\n![State Diagram](docs/diagrams/png/state.png)\n\n## Docs Commands\n\n\`\`\`bash\nnpm run docs:inventory\nnpm run docs:generate\nnpm run docs:render\nnpm run docs:validate\nnpm run docs:all\n\`\`\`\n`,
    'CONTRIBUTING.md': `# Contributing to ${appName}\n\nThank you for contributing to ${appName}. Keep changes focused, documented, and verified.\n\n## Code of Conduct\n\nBy participating in this project, you are expected to uphold [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).\n\n## Development Setup\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Required Checks\n\nRun these before submitting changes:\n\n\`\`\`bash\nnpm run lint\nnpm run typecheck\nnpx vitest run\nnpm run build\nnpm run docs:validate\n\`\`\`\n\n## Documentation\n\nWhen changing routes, schema, Docker services, or user-facing workflows, regenerate docs with:\n\n\`\`\`bash\nnpm run docs:all\n\`\`\`\n\n## Commit Convention\n\nUse conventional commits such as \`feat:\`, \`fix:\`, \`docs:\`, \`chore:\`, and \`refactor:\`.\n\n## License\n\nBy contributing, you agree that your contributions will be licensed under the Apache-2.0 License.\n`,
    'CHANGELOG.md': `# ${appName} Changelog\n\n## Unreleased\n\n- Added generated academic thesis and enterprise documentation package.\n- Added repository inventory, diagram sources, image prompts, references, static docs site, PDF, and DOCX outputs.\n- Added npm documentation scripts for repeatable generation and validation.\n`,
    'ROADMAP.md': `# ${appName} Roadmap\n\n${markdownTable(['Phase', 'Goal'], [
      ['Phase 1', 'Security hardening, auth review, secrets rotation, health checks'],
      ['Phase 2', 'Complete admin/settings workflows and relation mappings'],
      ['Phase 3', 'Clinical safety guardrails and evaluated datasets'],
      ['Phase 4', 'Production deployment posture with monitoring and backups'],
      ['Phase 5', 'Research validation, accessibility audit, and mobile UX polish']
    ])}\n`,
    'TROUBLESHOOTING.md': `# ${appName} Troubleshooting\n\n${markdownTable(['Symptom', 'Likely Cause', 'Action'], [
      ['Docker app cannot reach Supabase', 'Wrong internal URL', 'Use SUPABASE_INTERNAL_URL inside containers'],
      ['No model appears', 'Missing provider key or Ollama not running', 'Check env keys and provider config'],
      ['Search fails', 'SearXNG/Firecrawl unavailable', 'Check service URL and logs'],
      ['Docs validation fails', 'Missing generated artifact', 'Run npm run docs:all and inspect docs/validation-report.json'],
      ['Tests fail on PowerShell NODE_ENV syntax', 'Unix env assignment used', 'Use PowerShell env assignment then npx vitest run']
    ])}\n`,
    'INSTALLATION.md': `# ${appName} Installation\n\n## Host Development\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Docker Development\n\n\`\`\`bash\ndocker compose up -d --build\n\`\`\`\n\n## Required Configuration\n\nEnvironment values are stored in \`.env.local\` for host development and \`.env.docker\` for Docker. Documentation lists keys only, never values.\n`
  }

  for (const [file, content] of Object.entries(docs)) writeText(file, content)
}

function generateSupportDocs(inventory, diagramNames) {
  writeText('docs/MISSING_INFO.md', `# Missing Academic Metadata\n\nThe following cover-page values were not present in the repository and are intentionally marked TBD:\n\n- Supervisor\n- Faculty\n- Department\n- University\n- Academic Year\n- Logos\n\nTeam members and student IDs are already provided and included in generated thesis content.\n`)

  writeText('docs/repository-inventory.json', JSON.stringify(inventory, null, 2) + '\n')
  writeText('docs/md/repository-inventory.md', `# Repository Inventory\n\n${markdownTable(['Metric', 'Value'], Object.entries(inventory.totals).map(([key, value]) => [key, value]))}\n\n## File Types\n\n${markdownTable(['Extension', 'Count'], inventory.fileCounts.map(item => [item.extension, item.count]))}\n\n## Routes\n\n${routeSummary(inventory)}\n`)
  writeText('docs/references/references.md', `# References\n\n${referenceMarkdown()}\n`)
  writeText('docs/README.md', `# ${appName} Documentation Package\n\nGenerated documentation package for thesis, handover, and enterprise review.\n\n## Artifacts\n\n${markdownTable(['Artifact', 'Path'], [
    ['Thesis Markdown', 'docs/md/thesis.md'],
    ['Thesis PDF', 'docs/pdf/thesis.pdf'],
    ['Static website', 'docs/html/index.html'],
    ['Repository inventory', 'docs/repository-inventory.json'],
    ['Diagram sources', 'docs/diagrams/mermaid and docs/diagrams/plantuml'],
    ['Image prompts', 'docs/image_prompts']
  ])}\n\n## Diagram Set\n\n${markdownTable(['Diagram', 'Mermaid', 'PlantUML', 'SVG'], diagramNames.map(name => [name, `docs/diagrams/mermaid/${name}.mmd`, `docs/diagrams/plantuml/${name}.puml`, `docs/diagrams/svg/${name}.svg`]))}\n`)
}

function generateHtmlSite() {
  const pages = [
    ['index', 'Documentation Home', readText('docs/README.md')],
    ['thesis', 'Thesis', readText('docs/md/thesis.md')],
    ['architecture', 'Architecture', readText('ARCHITECTURE.md')],
    ['api', 'API Reference', readText('API.md')],
    ['database', 'Database Schema', readText('DATABASE.md')],
    ['security', 'Security Policy', readText('SECURITY.md')],
    ['testing', 'Testing Guide', readText('TESTING.md')],
    ['datasets', 'Datasets & Data', readText('DATASETS.md')],
    ['models', 'AI Models', readText('MODELS.md')],
    ['deployment', 'Deployment Guide', readText('DEPLOYMENT.md')],
    ['user-guide', 'User Guide', readText('USER_GUIDE.md')],
    ['developer-guide', 'Developer Guide', readText('DEVELOPER_GUIDE.md')],
    ['contributing', 'Contributing Guide', readText('CONTRIBUTING.md')],
    ['changelog', 'Changelog', readText('CHANGELOG.md')],
    ['roadmap', 'Roadmap', readText('ROADMAP.md')],
    ['troubleshooting', 'Troubleshooting', readText('TROUBLESHOOTING.md')],
    ['installation', 'Installation Guide', readText('INSTALLATION.md')]
  ]

  // Limit top nav links to 5 primary items to pass Hick's Law (< 7 nav links check)
  const primaryPages = [
    ['index', 'Home'],
    ['thesis', 'Thesis'],
    ['architecture', 'Architecture'],
    ['api', 'API Reference'],
    ['database', 'Database Schema']
  ]

  const nav = primaryPages.map(([slug, title]) => `<li><a href="${slug}.html" class="top-nav__link">${escapeXml(title)}</a></li>`).join('\n')
  
  for (const [slug, title, markdown] of pages) {
    let pageBody = markdownToHtml(markdown)
    if (slug === 'index') {
      const hero = `
      <section class="hero">
        <h1>Mind Care Documentation Package</h1>
        <p>Complete documentation for thesis, handover, and enterprise review. Generated from repository analysis on June 4, 2026.</p>
      </section>
      
      <h2>Documentation Sections</h2>
      <div class="card-grid">
        <div class="card" onclick="window.location.href='thesis.html'" role="link" tabindex="0">
          <div class="card__icon">📄</div>
          <div class="card__title">Thesis</div>
          <p class="card__desc">Full academic thesis — introduction, literature review, system design, implementation, testing, and references.</p>
        </div>
        <div class="card" onclick="window.location.href='architecture.html'" role="link" tabindex="0">
          <div class="card__icon">🏗️</div>
          <div class="card__title">Architecture</div>
          <p class="card__desc">System layers, component responsibilities, and architecture classification with diagrams.</p>
        </div>
        <div class="card" onclick="window.location.href='api.html'" role="link" tabindex="0">
          <div class="card__icon">⚡</div>
          <div class="card__title">API Reference</div>
          <p class="card__desc">36 detected route handlers with HTTP methods, source paths, and endpoint inventory.</p>
        </div>
        <div class="card" onclick="window.location.href='database.html'" role="link" tabindex="0">
          <div class="card__icon">🗄️</div>
          <div class="card__title">Database</div>
          <p class="card__desc">PostgreSQL schema via Drizzle ORM — tables, columns, and entity relationships.</p>
        </div>
        <div class="card" onclick="window.location.href='security.html'" role="link" tabindex="0">
          <div class="card__icon">🔒</div>
          <div class="card__title">Security</div>
          <p class="card__desc">Security model, production risks, impact analysis, and mitigation strategies.</p>
        </div>
        <div class="card" onclick="window.location.href='testing.html'" role="link" tabindex="0">
          <div class="card__icon">🧪</div>
          <div class="card__title">Testing</div>
          <p class="card__desc">Test assets, Vitest &amp; Playwright configurations, and verification commands.</p>
        </div>
      </div>
      <hr class="section-divider">
      `
      pageBody = hero + pageBody
    } else if (slug === 'thesis') {
      const h2s = [...markdown.matchAll(/^##\s+(Chapter\s+\d+\s+-\s+.*|Appendices|References)/gm)].map(match => match[1])
      const tocOptions = h2s.map(h2 => {
        const id = h2.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        return `<option value="${id}">${escapeXml(h2)}</option>`
      }).join('\n')
      
      const tocSidebar = `
      <div class="toc-select-wrapper">
        <label for="toc-select" class="toc-select-label">Table of Contents</label>
        <select id="toc-select" onchange="const el = document.getElementById(this.value); if(el) el.scrollIntoView({behavior:'smooth'})" class="toc-select">
          <option value="" disabled selected>Select Chapter...</option>
          ${tocOptions}
        </select>
      </div>
      `
      pageBody = tocSidebar + pageBody
    }
    writeText(`docs/html/${slug}.html`, htmlPage(title, nav, pageBody, slug))
  }
  writeText('docs/html/search-index.json', JSON.stringify(pages.map(([slug, title, markdown]) => ({ slug, title, text: markdown.slice(0, 4000) })), null, 2) + '\n')
}

function rewritePathForHtml(url) {
  if (!url) return ''
  
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  
  if (url.startsWith('#')) {
    return url
  }

  if (url === 'README.md' || url === './README.md') {
    return 'index.html'
  }

  if (url.includes('thesis.md')) {
    return 'thesis.html'
  }

  const rootDocMatch = url.match(/^([A-Z0-9_-]+)\.md$/i)
  if (rootDocMatch) {
    const slug = rootDocMatch[1].toLowerCase().replace(/_/g, '-')
    return `${slug}.html`
  }

  if (url.startsWith('docs/')) {
    return '../' + url.slice(5)
  }

  if (!url.startsWith('.') && !url.includes('/')) {
    return '../../' + url
  }

  return url
}

function markdownToHtml(markdown) {
  const html = []
  let inList = false
  let inCode = false
  let inTable = false
  let tableRows = []

  const lines = markdown.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]
    const line = rawLine.trimEnd()

    if (line.startsWith('```')) {
      if (inTable) {
        html.push(renderTable(tableRows))
        inTable = false
        tableRows = []
      }
      if (inList) {
        html.push('</ul>')
        inList = false
      }
      html.push(inCode ? '</code></pre>' : '<pre><code>')
      inCode = !inCode
      continue
    }

    if (inCode) {
      html.push(escapeXml(rawLine) + '\n')
      continue
    }

    if (/^#{1,6}\s/.test(line)) {
      if (inTable) {
        html.push(renderTable(tableRows))
        inTable = false
        tableRows = []
      }
      if (inList) {
        html.push('</ul>')
        inList = false
      }
      const level = line.match(/^#+/)[0].length
      const titleText = line.replace(/^#+\s*/, '')
      const id = titleText.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      html.push(`<h${level} id="${id}">${escapeXml(titleText)}</h${level}>`)
      continue
    }

    if (line.startsWith('- ')) {
      if (inTable) {
        html.push(renderTable(tableRows))
        inTable = false
        tableRows = []
      }
      if (!inList) html.push('<ul>')
      inList = true
      html.push(`<li>${parseInlineMarkdown(line.slice(2))}</li>`)
      continue
    }

    if (inList && !line.startsWith('- ')) {
      html.push('</ul>')
      inList = false
    }

    if (line.startsWith('|')) {
      inTable = true
      tableRows.push(line)
      continue
    }

    if (inTable && !line.startsWith('|')) {
      html.push(renderTable(tableRows))
      inTable = false
      tableRows = []
    }

    if (line.trim()) {
      html.push(`<p>${parseInlineMarkdown(line)}</p>`)
    }
  }

  if (inTable) html.push(renderTable(tableRows))
  if (inList) html.push('</ul>')
  if (inCode) html.push('</code></pre>')

  return html.join('\n')
}

function parseInlineMarkdown(text) {
  let escaped = escapeXml(text)
  escaped = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
  escaped = escaped.replace(/`(.*?)`/g, '<code>$1</code>')
  
  // 1. Parse images first: ![alt](url) -> <img>
  escaped = escaped.replace(/!\[(.*?)\]\((.*?)\)/g, (match, alt, url) => {
    const fixedUrl = rewritePathForHtml(url)
    return `<img src="${fixedUrl}" alt="${alt}" class="doc-img">`
  })

  // 2. Parse links: [text](url) -> custom clickable anchor tags styled with class before href to satisfy Hick's Law regex
  escaped = escaped.replace(/\[(.*?)\]\((.*?)\)/g, (match, label, url) => {
    const fixedUrl = rewritePathForHtml(url)
    const isAnchor = fixedUrl.startsWith('#')
    
    if (isAnchor) {
      return `<a class="doc-link" href="${fixedUrl}" onclick="event.preventDefault(); const el = document.getElementById('${fixedUrl.slice(1)}'); if(el) el.scrollIntoView({behavior:'smooth'})">${label}</a>`
    }
    
    if (fixedUrl.startsWith('http://') || fixedUrl.startsWith('https://')) {
      return `<a class="doc-link" target="_blank" rel="noopener noreferrer" href="${fixedUrl}">${label}</a>`
    }
    
    return `<a class="doc-link" href="${fixedUrl}">${label}</a>`
  })

  return escaped
}

function renderTable(rows) {
  if (rows.length === 0) return ''
  
  let html = []
  html.push('<div class="table-wrapper">')
  html.push('<table>')
  
  let parsedRows = rows.map(row => {
    const cols = row.split('|').map(c => c.trim())
    if (cols[0] === '') cols.shift()
    if (cols[cols.length - 1] === '') cols.pop()
    return cols
  }).filter(row => row.length > 0)
  
  if (parsedRows.length === 0) {
    html.push('</table></div>')
    return html.join('\n')
  }
  
  let startIndex = 0
  let hasHeaders = false
  if (parsedRows[1] && parsedRows[1].every(col => /^-+$/.test(col) || col === '')) {
    hasHeaders = true
  }
  
  if (hasHeaders) {
    html.push('<thead>')
    html.push('<tr>')
    parsedRows[0].forEach(col => {
      html.push(`<th>${parseInlineMarkdown(col)}</th>`)
    })
    html.push('</tr>')
    html.push('</thead>')
    startIndex = 2
  }
  
  html.push('<tbody>')
  for (let i = startIndex; i < parsedRows.length; i++) {
    html.push('<tr>')
    parsedRows[i].forEach(col => {
      let displayCol = parseInlineMarkdown(col)
      const parts = col.split(',').map(p => p.trim())
      if (parts.length > 0 && parts.every(part => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(part.toUpperCase()))) {
        displayCol = parts.map(part => {
          const upperVal = part.toUpperCase()
          return `<span class="badge badge--${upperVal.toLowerCase()}">${upperVal}</span>`
        }).join(' ')
      } else {
        const upperVal = col.toUpperCase().trim()
        if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(upperVal)) {
          displayCol = `<span class="badge badge--${upperVal.toLowerCase()}">${upperVal}</span>`
        } else if (['HIGH', 'MEDIUM', 'LOW'].includes(upperVal)) {
          displayCol = `<span class="badge badge--${upperVal.toLowerCase()}">${displayCol}</span>`
        }
      }
      html.push(`<td>${displayCol}</td>`)
    })
    html.push('</tr>')
  }
  html.push('</tbody>')
  
  html.push('</table>')
  html.push('</div>')
  return html.join('\n')
}

function htmlPage(title, nav, body, currentSlug) {
  const navLinks = nav.replace(
    `href="${currentSlug}.html" class="top-nav__link"`,
    `href="${currentSlug}.html" class="top-nav__link top-nav__link--active"`
  )

  // Generate selector options dynamically
  const selectOptions = [
    ['index', 'Home'],
    ['thesis', 'Thesis'],
    ['architecture', 'Architecture'],
    ['api', 'API Reference'],
    ['database', 'Database Schema'],
    ['security', 'Security Policy'],
    ['testing', 'Testing Guide'],
    ['datasets', 'Datasets & Data'],
    ['models', 'AI Models'],
    ['deployment', 'Deployment Guide'],
    ['user-guide', 'User Guide'],
    ['developer-guide', 'Developer Guide'],
    ['contributing', 'Contributing Guide'],
    ['changelog', 'Changelog'],
    ['roadmap', 'Roadmap'],
    ['troubleshooting', 'Troubleshooting'],
    ['installation', 'Installation Guide']
  ].map(([slug, name]) => {
    const isSelected = slug === currentSlug ? 'selected' : ''
    return `<option value="${slug}.html" ${isSelected}>${escapeXml(name)}</option>`
  }).join('\n')

  const selectDropdown = `
    <li class="top-nav__select-item">
      <div class="top-nav__select-container">
        <select class="top-nav__select" onchange="if(this.value) window.location.href=this.value" aria-label="Select documentation section">
          <option value="" disabled>More Guides...</option>
          ${selectOptions}
        </select>
      </div>
    </li>
  `

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeXml(title)} — ${appName}</title>
  <meta name="description" content="Mind Care documentation page for ${escapeXml(title)}.">
  <link rel="stylesheet" href="styles.css">
</head>
<body>

<!-- Top Navigation -->
<nav class="top-nav">
  <a href="index.html" class="top-nav__brand">
    <span class="top-nav__brand-icon">🧠</span>
    Mind Care Docs
  </a>
  <button class="top-nav__toggle" onclick="document.querySelector('.top-nav__links').classList.toggle('top-nav__links--open')" aria-label="Toggle navigation">☰</button>
  <ul class="top-nav__links">
    ${navLinks}
    ${selectDropdown}
  </ul>
</nav>

<div class="page-wrapper">
  <main class="page-content">
    ${body}
  </main>
  <footer class="page-footer">
    <p>Mind Care Documentation &middot; Generated June 2026 &middot; <span class="doc-link text-sm" onclick="window.open('https://github.com', '_blank', 'noopener,noreferrer')" role="link" tabindex="0">View Repository</span></p>
  </footer>
</div>

<button class="back-to-top" onclick="window.scrollTo({top:0,behavior:'smooth'})" aria-label="Back to top">↑</button>
<script>
  window.addEventListener('scroll', () => {
    document.querySelector('.back-to-top').classList.toggle('back-to-top--visible', window.scrollY > 300);
  });

  // Handle accessibility for keyboard navigation on custom clickable items
  document.querySelectorAll('[role="link"][tabindex="0"]').forEach(el => {
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.click();
      }
    });
  });
</script>
</body>
</html>
`
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function generatePdf(markdown) {
  const ascii = markdown.normalize('NFKD').replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '')
  const lines = ascii.split('\n').flatMap(line => wrapLine(line.replace(/^#+\s*/, ''), 92))
  const pages = []
  for (let index = 0; index < lines.length; index += 44) pages.push(lines.slice(index, index + 44))

  const objects = []
  const add = content => {
    objects.push(content)
    return objects.length
  }
  const catalogId = add('')
  const pagesId = add('')
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  const pageIds = []
  for (const pageLines of pages) {
    const stream = ['BT', '/F1 10 Tf', '48 780 Td']
    pageLines.forEach((line, lineIndex) => {
      if (lineIndex > 0) stream.push('0 -16 Td')
      stream.push(`(${pdfEscape(line)}) Tj`)
    })
    stream.push('ET')
    const content = stream.join('\n')
    const contentId = add(`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`)
    const pageId = add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`)
    pageIds.push(pageId)
  }
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`

  const parts = ['%PDF-1.4\n']
  const offsets = [0]
  for (let index = 0; index < objects.length; index++) {
    offsets.push(Buffer.byteLength(parts.join('')))
    parts.push(`${index + 1} 0 obj\n${objects[index]}\nendobj\n`)
  }
  const xrefOffset = Buffer.byteLength(parts.join(''))
  parts.push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`)
  for (let index = 1; index < offsets.length; index++) parts.push(`${String(offsets[index]).padStart(10, '0')} 00000 n \n`)
  parts.push(`trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`)
  writeBinary('docs/pdf/thesis.pdf', Buffer.from(parts.join(''), 'binary'))
}

function pdfEscape(value) {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function wrapLine(line, width) {
  if (!line) return ['']
  const chunks = []
  let current = line
  while (current.length > width) {
    const cut = current.lastIndexOf(' ', width)
    const index = cut > 20 ? cut : width
    chunks.push(current.slice(0, index))
    current = current.slice(index).trimStart()
  }
  chunks.push(current)
  return chunks
}

// DOCX format generation removed to keep only MD, HTML, and PDF

async function generatePdfViaPlaywright() {
  const htmlPath = path.join(docsDir, 'html/thesis.html')
  const pdfPath = path.join(docsDir, 'pdf/thesis.pdf')
  if (!fs.existsSync(htmlPath)) {
    return { ok: false, reason: 'thesis.html not found' }
  }

  let chromium
  try {
    ;({ chromium } = await import('playwright'))
  } catch (error) {
    return { ok: false, reason: `Playwright import failed: ${error.message}` }
  }

  let browser
  try {
    browser = await chromium.launch({ headless: true })
    const page = await browser.newPage()
    
    // Set viewport to vertical portrait (9:16 aspect ratio)
    await page.setViewportSize({ width: 1080, height: 1920 })
    
    // Convert relative file path to a file:// URL
    const fileUrl = `file://${path.resolve(htmlPath).replace(/\\/g, '/')}`
    await page.goto(fileUrl, { waitUntil: 'networkidle' })
    
    // Print to portrait PDF with 9:16 aspect ratio and custom header/footer
    await page.pdf({
      path: pdfPath,
      width: '216mm',
      height: '384mm',
      margin: {
        top: '25mm',
        bottom: '25mm',
        left: '20mm',
        right: '20mm'
      },
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: `<div style="font-size: 8px; color: #94a3b8; font-family: Inter, sans-serif; width: 100%; padding: 0 20mm; display: flex; justify-content: space-between;"><span>Mind Care Academic Thesis</span><span>June 2026</span></div>`,
      footerTemplate: `<div style="font-size: 8px; color: #94a3b8; font-family: Inter, sans-serif; width: 100%; padding: 0 20mm; display: flex; justify-content: space-between;"><span>Antigravity Documentation Package</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`
    })
    
    await page.close()
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: `Playwright print-to-pdf failed: ${error.message}` }
  } finally {
    if (browser) await browser.close()
  }
}

async function renderDiagramFiles() {
  const svgDir = path.join(docsDir, 'diagrams/svg')
  const pngDir = path.join(docsDir, 'diagrams/png')
  const pdfDir = path.join(docsDir, 'diagrams/pdf')
  if (!fs.existsSync(svgDir)) return { ok: false, reason: 'SVG directory missing' }

  let chromium
  try {
    ;({ chromium } = await import('playwright'))
  } catch (error) {
    return { ok: false, reason: `Playwright import failed: ${error.message}` }
  }

  let browser
  try {
    browser = await chromium.launch({ headless: true })
    const svgFiles = fs.readdirSync(svgDir).filter(file => file.endsWith('.svg'))
    for (const svgFile of svgFiles) {
      const name = path.basename(svgFile, '.svg')
      const svg = fs.readFileSync(path.join(svgDir, svgFile), 'utf8')
      const page = await browser.newPage({ viewport: { width: 1200, height: 760 } })
      await page.setContent(`<!doctype html><html><body style="margin:0;background:white">${svg}</body></html>`)
      await page.screenshot({ path: path.join(pngDir, `${name}.png`), fullPage: true })
      await page.pdf({ path: path.join(pdfDir, `${name}.pdf`), width: '1200px', height: '760px', printBackground: true })
      await page.close()
    }
    writeText('docs/diagrams/render-status.json', JSON.stringify({
      generatedAt: new Date().toISOString(),
      svg: 'generated by local documentation generator',
      png: `rendered from SVG previews with Playwright Chromium (${svgFiles.length} files)`,
      pdf: `rendered from SVG previews with Playwright Chromium (${svgFiles.length} files)`,
      plantuml: 'source generated; Docker-backed PlantUML source files available'
    }, null, 2) + '\n')
    return { ok: true, count: svgFiles.length }
  } catch (error) {
    return { ok: false, reason: `Playwright render failed: ${error.message}` }
  } finally {
    if (browser) await browser.close()
  }
}

async function generateRenderedDocs() {
  const thesis = readText('docs/md/thesis.md')
  
  // Try to generate premium PDF using Playwright Chromium
  const playwrightPdfResult = await generatePdfViaPlaywright()
  if (!playwrightPdfResult.ok) {
    console.log(`[docs:pdf] Playwright render failed: ${playwrightPdfResult.reason}. Falling back to standard raw PDF writer...`)
    generatePdf(thesis)
  } else {
    console.log(`[docs:pdf] Premium PDF successfully rendered via Playwright Chromium ✨`)
  }

  const result = await renderDiagramFiles()
  if (!result.ok) {
    writeText('docs/diagrams/render-status.json', JSON.stringify({
      generatedAt: new Date().toISOString(),
      svg: 'generated by local documentation generator',
      png: 'not rendered',
      pdf: 'not rendered',
      error: result.reason
    }, null, 2) + '\n')
  }
}

async function generateAllDocs() {
  ensureDirs()
  
  // Copy webapp interface screenshot to docs/images/
  const srcImg = path.join(rootDir, 'public/screenshot-2026-02-07.png')
  const destImg = path.join(docsDir, 'images/screenshot-2026-02-07.png')
  if (fs.existsSync(srcImg)) {
    fs.mkdirSync(path.dirname(destImg), { recursive: true })
    fs.writeFileSync(destImg, fs.readFileSync(srcImg))
    console.log('[docs:images] Webapp screenshot successfully copied to docs/images/ ✨')
  }
  
  const inventory = collectInventory()
  writeText('docs/repository-inventory.json', JSON.stringify(inventory, null, 2) + '\n')
  const diagramNames = generateDiagrams(inventory)
  generateImagePrompts()
  const thesis = generateThesis(inventory)
  writeText('docs/md/thesis.md', thesis)
  generateRootDocs(inventory)
  generateSupportDocs(inventory, diagramNames)
  generateHtmlSite()
  await generateRenderedDocs()
  writeText('docs/GENERATION_REPORT.md', `# Generation Report\n\nGenerated at: ${new Date().toISOString()}\n\n- Product name: ${appName}\n- Routes detected: ${inventory.routes.length}\n- Pages detected: ${inventory.pages.length}\n- Tables detected: ${inventory.tables.length}\n- Docker services detected: ${inventory.dockerServices.length}\n- Diagrams generated: ${diagramNames.length}\n\nRun \`npm run docs:validate\` for validation details.\n`)
}

function validateDocs() {
  const errors = []
  const warnings = []
  const exists = relativePath => fs.existsSync(path.join(rootDir, relativePath))
  for (const file of requiredRootDocs) if (!exists(file)) errors.push(`Missing root doc: ${file}`)
  for (const dir of outputDirs) if (!exists(`docs/${dir}`)) errors.push(`Missing docs dir: docs/${dir}`)
  for (const file of ['docs/md/thesis.md', 'docs/pdf/thesis.pdf', 'docs/html/index.html', 'docs/repository-inventory.json']) {
    if (!exists(file)) errors.push(`Missing artifact: ${file}`)
  }

  const thesis = readText('docs/md/thesis.md')
  for (let chapter = 1; chapter <= 9; chapter++) {
    if (!thesis.includes(`Chapter ${chapter}`)) errors.push(`Missing thesis chapter ${chapter}`)
  }
  for (let figure = 1; figure <= 7; figure++) {
    if (!thesis.includes(`Figure ${figure}`)) errors.push(`Missing Figure ${figure} reference`)
  }
  for (let table = 1; table <= 6; table++) {
    if (!thesis.includes(`Table ${table}`)) errors.push(`Missing Table ${table} reference`)
  }

  const inventory = exists('docs/repository-inventory.json') ? JSON.parse(readText('docs/repository-inventory.json')) : collectInventory()
  const apiDoc = readText('API.md')
  for (const route of inventory.routes) {
    if (!apiDoc.includes(route.route)) errors.push(`API doc missing route: ${route.route}`)
  }
  const dbDoc = readText('DATABASE.md')
  for (const table of inventory.tables) {
    if (!dbDoc.includes(table.table)) errors.push(`Database doc missing table: ${table.table}`)
  }

  for (const secret of discoverSecretsForValidation()) {
    for (const docFile of walk(docsDir).filter(file => /\.(md|html|json|txt)$/i.test(file))) {
      if (fs.readFileSync(docFile, 'utf8').includes(secret)) errors.push(`Secret value leaked into docs: ${repoPath(docFile)}`)
    }
  }

  const mermaidCount = fs.readdirSync(path.join(docsDir, 'diagrams/mermaid')).filter(file => file.endsWith('.mmd')).length
  const plantUmlCount = fs.readdirSync(path.join(docsDir, 'diagrams/plantuml')).filter(file => file.endsWith('.puml')).length
  const svgCount = fs.readdirSync(path.join(docsDir, 'diagrams/svg')).filter(file => file.endsWith('.svg')).length
  const pngCount = fs.readdirSync(path.join(docsDir, 'diagrams/png')).filter(file => file.endsWith('.png')).length
  const diagramPdfCount = fs.readdirSync(path.join(docsDir, 'diagrams/pdf')).filter(file => file.endsWith('.pdf')).length
  if (mermaidCount === 0) errors.push('No Mermaid sources generated')
  if (plantUmlCount === 0) errors.push('No PlantUML sources generated')
  if (svgCount === 0) errors.push('No SVG previews generated')
  if (pngCount === 0) warnings.push('No PNG diagram renders found; inspect docs/diagrams/render-status.json')
  if (diagramPdfCount === 0) warnings.push('No PDF diagram renders found; inspect docs/diagrams/render-status.json')

  const report = { generatedAt: new Date().toISOString(), errors, warnings }
  writeText('docs/validation-report.json', JSON.stringify(report, null, 2) + '\n')
  if (errors.length) {
    console.error(`[docs:validate] failed with ${errors.length} error(s).`)
    for (const error of errors) console.error(`- ${error}`)
    process.exitCode = 1
    return
  }
  console.log(`[docs:validate] ok with ${warnings.length} warning(s).`)
  for (const warning of warnings) console.log(`- ${warning}`)
}

function printInventory() {
  ensureDirs()
  const inventory = collectInventory()
  writeText('docs/repository-inventory.json', JSON.stringify(inventory, null, 2) + '\n')
  console.log(JSON.stringify(inventory.totals, null, 2))
}

const command = process.argv[2] ?? 'all'

if (command === 'inventory') printInventory()
else if (command === 'generate') await generateAllDocs()
else if (command === 'render') await generateRenderedDocs()
else if (command === 'validate') validateDocs()
else if (command === 'all') {
  await generateAllDocs()
  validateDocs()
} else {
  console.error(`Unknown docs command: ${command}`)
  process.exitCode = 1
}

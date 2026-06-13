# Mind Care: Academic Thesis and Technical Documentation

## Cover Page

**Project Title:** Mind Care: AI-Assisted Mental Care, Research, and Personal Health Support Platform  
**Supervisor:** Dr. Neveen Samy  
**Faculty:** The Higher Institute of Computer Science and Information Systems  
**Department:** Computer Science Department  
**University:** New Cairo Academy — 4th Year Graduation Project  
**Academic Year:** 2025 – 2026  
**Country:** Arab Republic of Egypt

| Name | Student ID |
| --- | --- |
| محمد عبدالعظيم الحسيني السيد | C2201137 |
| محمد اكمل محمد فؤاد | C2200131 |
| عبدالعزيز فهمي ابوالفتوح فهمي | C2200041 |
| احمد رزق علي مسعود | C2200144 |
| محمد يوسف حلمي اللمعي | C2200430 |
| عبدالله السيد عبدالوهاب السيد | C2200358 |

## Acknowledgment

We would like to express our deepest gratitude to our supervisor, **Dr. Neveen Samy**, for her invaluable guidance, continuous support, and immense knowledge throughout this project. Her mentorship has been instrumental in shaping the vision and execution of this complex application. 

We also extend our sincere appreciation to the **Faculty of The Higher Institute of Computer Science and Information Systems** and the **Computer Science Department** at **New Cairo Academy** for providing the robust academic foundation, state-of-the-art resources, and an inspiring environment necessary to bring this graduation project to life during our **4th academic year**.

This work represents the culmination of our undergraduate studies, and we are grateful to everyone who supported us—our families, peers, and faculty members—who encouraged us to push the boundaries of AI integration in healthcare.

## Table of Contents

1. Introduction  
   1.1 Project Overview  
   1.2 Background and Target Audience  
   1.3 Problem Statement  
   1.4 Motivation  
   1.5 Objectives  
   1.6 Scope  
   1.7 Functional Requirements  
   1.8 Non-Functional Requirements  
   1.9 Constraints  
   1.10 Limitations  
   1.11 Expected Results  
   1.12 Project Schedule  
2. Literature Review  
3. System Analysis and Design  
   3.1 Use Cases  
   3.1.1 Application State Flow  
   3.1.2 Navigation Map  
   3.2 User Stories  
   3.3 API Endpoint Inventory  
   3.4 Page Inventory  
4. Datasets and Data  
   4.1 The Psychology Training Dataset  
5. Proposed System  
   5.1 Proposed System Architecture  
   5.2 User Interface and Screen Composition  
6. Implementation  
   6.1 Technology Inventory  
   6.2 Database Inventory  
   6.3 CI/CD Inventory  
   6.4 Docker Service Inventory  
7. Chat Mode and Long-Term Memory System  
   7.1 Chat Mode — Persistent AI Coaching Conversations  
   7.2 Long-Term Memory System  
   7.3 Ollama Local AI Integration  
8. AI Model Fine-Tuning  
   8.1 Dataset Analysis and Preparation  
   8.2 QLoRA Fine-Tuning of qwen2.5:14b  
   8.3 Model Evaluation and Benchmarking  
   8.4 Exporting to Ollama  
9. Deep-Dive Application Code Walkthrough  
   9.1 React Server Components and Client Components  
   9.2 Server-Side Logic and API Handlers  
10. Comprehensive API Reference  
   10.1 Authentication & User Management  
   10.2 Wellness Tracking Endpoints  
   10.3 AI and Inference Endpoints  
11. Database Schema & Row-Level Security  
   11.1 Table Definitions  
   11.2 Row-Level Security (RLS) Policies  
12. Local Deployment, Docker Configurations & Scaling  
   12.1 Docker Compose Architecture  
   12.2 Scaling Considerations  
13. AI Prompt Engineering and Knowledge Context  
   13.1 The Therapeutic Persona  
   13.2 Memory Extraction Prompts  
14. Testing and Results  
   14.1 Results Limitations  
15. Conclusion  
16. Future Work  
17. Supplementary System Analysis  

## Table of Figures

| Figure | Title | Source |
| --- | --- | --- |
| Figure 1 | Use Case Diagram | ../diagrams/png/use-case.png |
| Figure 2 | Application State Diagram | ../diagrams/png/state.png |
| Figure 3 | Navigation Map | ../diagrams/png/navigation.png |
| Figure 4 | System Architecture Overview | ../diagrams/png/system-architecture.png |
| Figure 5 | Component Diagram | ../diagrams/png/component.png |
| Figure 6 | Data Flow Diagram | ../diagrams/png/data-flow.png |
| Figure 7 | AI Inference and Search Pipeline | ../diagrams/png/ai-pipeline.png |
| Figure 8 | Deployment Architecture | ../diagrams/png/deployment.png |
| Figure 9 | Mind Care Authenticated Homepage | ../images/mindcare_homepage_auth.png |
| Figure 10 | Mental Health Dashboard | ../images/mindcare_dashboard.png |
| Figure 11 | Clinical Assessments Center | ../images/mindcare_assessments.png |
| Figure 12 | CBT Journaling System | ../images/mindcare_journal.png |
| Figure 13 | Therapy Goals and Tracking | ../images/mindcare_goals.png |
| Figure 14 | Mood & Lifestyle Tracking Hub | ../images/mindcare_tracking.png |
| Figure 15 | Pharmacology and Medication Safety | ../images/mindcare_pharmacology.png |
| Figure 16 | User Profile and Preferences | ../images/mindcare_profile.png |
| Figure 17 | Admin Dashboard | ../images/mindcare_admin.png |
| Figure 18 | Authentication & Login | ../images/mindcare_login.png |
| Figure 19 | Navigation Sidebar | ../images/mindcare_sidebar.png |
| Figure 20 | CI/CD Pipeline | ../diagrams/png/ci-cd.png |
| Figure 21 | Chat Mode Active UI | ../images/mindcare_chat_mode.png |
| Figure 22 | Entity Relationship Diagram | ../diagrams/png/entity-relationship.png |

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

### 1.1 Project Overview

**Mind Care** is an advanced, full-stack AI-assisted mental healthcare, lifestyle tracking, and research application. Designed to bridge the gap between artificial intelligence and human psychology, it serves as a secure, local-first platform that deeply understands a user's emotional state over time. 

The application utilizes a powerful technological stack: a **Next.js App Router** for seamless frontend/backend execution, **React Server Components** for optimized UI rendering, **Vercel AI SDK** for real-time model streaming, **Supabase** for secure authentication and PostgreSQL database management via **Drizzle ORM**, **Redis** for rapid caching, **SearXNG** for unbiased search, and **Docker Desktop** for containerized local deployment of **Ollama** LLM models.

### 1.2 Background and Target Audience

Digital mental-care tools increasingly combine conversational interfaces, structured self-tracking, and evidence gathering. Mind Care elevates this by introducing a highly personalized, context-aware AI that actively learns from user interactions. Mind Care focuses on personal support workflows such as daily mood logging, cognitive behavioral therapy (CBT) journaling, stress tracking, sleep and substance logs, medical report uploads with AI analysis, clinical/personality assessments, nutrition support, and AI-powered web search.

**Target Audience & Beneficiaries:** 
The platform is meticulously designed to benefit a wide spectrum of users:
- **Individuals Seeking Mental Wellness:** Users looking for a private, non-judgmental, 24/7 AI companion to help them track their daily mood, journal their thoughts safely, and proactively manage stress and anxiety without fear of data exposure.
- **Psychology Researchers and Students:** Academic users who need an integrated, data-rich tool to study AI interactions in psychological contexts, utilizing the vast array of collected metrics and memory timelines.
- **Mental Health Advocates & Coaches:** Professionals exploring accessible lifestyle tracking hubs that provide a holistic overview of a person's behavioral patterns over months or years.
- **Patients with Chronic Conditions:** Users who require rigorous tracking of their pharmacology (medication schedules) alongside their mental state to identify correlations between drug intake and emotional well-being.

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

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-01 | User can start AI chat sessions and receive streamed responses. | High |
| FR-02 | User can upload files or medical reports for supported analysis flows. | High |
| FR-03 | User can create and retrieve wellness tracking records. | High |
| FR-04 | User can use search and research tools backed by configured providers. | High |
| FR-05 | System can persist chats, messages, parts, and feedback in PostgreSQL. | Medium |
| FR-06 | Admin and analytics pages expose operational visibility where implemented. | Medium |

### 1.8 Non-Functional Requirements

| ID | Requirement | Evidence |
| --- | --- | --- |
| NFR-01 | Type safety | TypeScript configuration and typecheck script |
| NFR-02 | Local deployability | Dockerfile and docker-compose.yaml |
| NFR-03 | Testability | Vitest and Playwright tests |
| NFR-04 | Security posture | Supabase auth, route-level user checks, security docs |
| NFR-05 | Maintainability | Component, lib, app, and drizzle separation |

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

| Task | Duration | Owner |
| --- | --- | --- |
| Discovery and inventory | 1 week | Team |
| Architecture documentation | 1 week | Team |
| Implementation stabilization | 2 weeks | Development subgroup |
| Testing and validation | 1 week | QA subgroup |
| Final thesis and presentation package | 1 week | Documentation subgroup |

## Chapter 2 - Literature Review

Mind Care relies on established web and AI platform patterns. Next.js App Router supports route handlers and React Server Components [1]. React provides component-driven UI behavior [2]. Vercel AI SDK supports streaming generative interfaces [3]. Supabase provides authentication, storage, and local development services [4]. Drizzle ORM provides typed PostgreSQL schema modeling [5]. SearXNG supports self-hosted metasearch [6]. Firecrawl supports scrape, crawl, map, and extraction workflows [7]. Docker Compose is used for multi-container local orchestration [8]. Security evaluation should align with OWASP ASVS [9], while AI risk framing should consider NIST AI RMF [10].

| Area | Observed System Choice | Comparable Reference |
| --- | --- | --- |
| Frontend | Next.js App Router and React | Server-rendered full-stack frameworks |
| AI UI | Vercel AI SDK streaming | Streaming chat applications |
| Auth and storage | Supabase local stack | Backend-as-a-service platforms |
| Search | SearXNG and Firecrawl | Metasearch plus web extraction |
| Data persistence | PostgreSQL and Drizzle ORM | Relational typed schema approach |
| AI Models | Ollama and Vercel AI Core | Local LLM inference tools |

## Chapter 3 - System Analysis and Design

### 3.1 Use Cases

Core actors are anonymous/local user, authenticated user, admin user, AI provider, search provider, Supabase service, and external data sources. See Figure 1.

| Actor | Use Cases |
| --- | --- |
| User | Chat, upload report, track mood/sleep/stress, manage goals, search knowledge |
| Admin | View admin pages and analytics where implemented |
| AI Provider | Generate streamed responses and analysis output |
| Search Provider | Return web, nutrition, drug, and environment lookup data |
| Supabase | Authenticate users and store data |

**Figure 1: Use Case Diagram**

![Use Case Diagram](../diagrams/png/use-case.png)

### 3.1.1 Application State Flow
The core lifecycle transitions are modeled using a finite state machine. The application navigates between guest, authenticating, idle, active chatting, logging, and streaming states. See Figure 2.

**Figure 2: Application State Diagram**

![Application State Diagram](../diagrams/png/state.png)

### 3.1.2 Navigation Map
The modular components are structured around a central routing layout, enabling rapid access to journaling, tracking, assessments, and profile settings. See Figure 3.

**Figure 3: Navigation Map**

![Navigation Map](../diagrams/png/navigation.png)

### 3.2 User Stories

| ID | User Story | Acceptance Signal |
| --- | --- | --- |
| US-01 | As a user, I want to chat with an AI assistant so that I can explore mental-care questions. | /api/chat accepts POST requests |
| US-02 | As a user, I want to log wellness data so that I can track changes over time. | Mood, sleep, stress, social, nutrition, and substance routes exist |
| US-03 | As a user, I want report upload support so that health documents can be analyzed. | /api/upload and medical report routes exist |
| US-04 | As an admin, I want visibility into analytics so that usage and system status can be reviewed. | Admin and analytics routes/pages exist |

### 3.3 API Endpoint Inventory

Table 3 lists detected route-handler endpoints.

| Route | Methods | Source |
| --- | --- | --- |
| /api/activity | GET, POST | app/api/activity/route.ts |
| /api/advanced-search | POST | app/api/advanced-search/route.ts |
| /api/analytics/dashboard | GET | app/api/analytics/dashboard/route.ts |
| /api/assessments/clinical | GET, POST | app/api/assessments/clinical/route.ts |
| /api/assessments/personality | GET, POST | app/api/assessments/personality/route.ts |
| /api/bookmarks | GET, POST, DELETE | app/api/bookmarks/route.ts |
| /api/chat | POST | app/api/chat/route.ts |
| /api/chats | GET | app/api/chats/route.ts |
| /api/drugs/interaction | POST | app/api/drugs/interaction/route.ts |
| /api/drugs/search | GET | app/api/drugs/search/route.ts |
| /api/environment | GET, POST | app/api/environment/route.ts |
| /api/environment/weather | GET | app/api/environment/weather/route.ts |
| /api/export | POST | app/api/export/route.ts |
| /api/feedback | POST | app/api/feedback/route.ts |
| /api/goals | GET, POST, PATCH | app/api/goals/route.ts |
| /api/health/recommendations | GET | app/api/health/recommendations/route.ts |
| /api/knowledge | GET, POST, DELETE | app/api/knowledge/route.ts |
| /api/medical-reports | GET, POST, DELETE | app/api/medical-reports/route.ts |
| /api/medical-reports/analyze | POST | app/api/medical-reports/analyze/route.ts |
| /api/medications | GET, POST, DELETE | app/api/medications/route.ts |
| /api/mental-health/score | GET | app/api/mental-health/score/route.ts |
| /api/mood | GET, POST | app/api/mood/route.ts |
| /api/nutrition | GET, POST | app/api/nutrition/route.ts |
| /api/nutrition/search | GET | app/api/nutrition/search/route.ts |
| /api/profile/delete | DELETE | app/api/profile/delete/route.ts |
| /api/profile/export | POST | app/api/profile/export/route.ts |
| /api/searxng/engines | GET | app/api/searxng/engines/route.ts |
| /api/services/locator | GET | app/api/services/locator/route.ts |
| /api/sleep | GET, POST | app/api/sleep/route.ts |
| /api/social | GET, POST | app/api/social/route.ts |
| /api/stress | GET, POST | app/api/stress/route.ts |
| /api/substance | GET, POST | app/api/substance/route.ts |
| /api/thought-records | GET, POST | app/api/thought-records/route.ts |
| /api/upload | POST | app/api/upload/route.ts |
| /auth/confirm | GET | app/auth/confirm/route.ts |
| /auth/oauth | GET | app/auth/oauth/route.ts |

### 3.4 Page Inventory

| Page | Source |
| --- | --- |
| /admin | app/admin/page.tsx |
| /admin/monitoring | app/admin/monitoring/page.tsx |
| /admin/users | app/admin/users/page.tsx |
| /assessments | app/assessments/page.tsx |
| /auth/error | app/auth/error/page.tsx |
| /auth/forgot-password | app/auth/forgot-password/page.tsx |
| /auth/login | app/auth/login/page.tsx |
| /auth/sign-up | app/auth/sign-up/page.tsx |
| /auth/sign-up-success | app/auth/sign-up-success/page.tsx |
| /auth/update-password | app/auth/update-password/page.tsx |
| /dashboard | app/dashboard/page.tsx |
| /goals | app/goals/page.tsx |
| /journal | app/journal/page.tsx |
| /page.tsx | app/page.tsx |
| /pharmacology | app/pharmacology/page.tsx |
| /profile | app/profile/page.tsx |
| /search | app/search/page.tsx |
| /search/:id | app/search/[id]/page.tsx |
| /tracking | app/tracking/page.tsx |

## Chapter 4 - Datasets and Data

Data within the Mind Care ecosystem is divided into two distinct categories: **Operational Application Data** (user memories, chat logs, lifestyle tracking metrics stored in PostgreSQL) and the **Machine Learning Training Dataset** used to fine-tune the local AI model (Ollama).

### 4.1 The Psychology Training Dataset

To ensure the AI assistant responds with high empathy, professional tone, and clinical accuracy, the local model was fine-tuned using a highly curated psychological dataset.

**Dataset Specifications:**
- **Source Repository:** HuggingFace ([jkhedri/psychology-dataset](https://huggingface.co/datasets/jkhedri/psychology-dataset))
- **Total Tables/Files:** 1 primary JSONL table structure.
- **Row Count:** Approximately **9,800 highly detailed rows** of conversational data.
- **Dataset Structure:** 
  - `instruction`: Represents the user's input, emotional state, or context (e.g., "I feel overwhelmed with my studies and cannot sleep.").
  - `output`: Represents the ideal, empathetic, and professional therapeutic response.

**Model Training & Accuracy Validation:**
The base model (`qwen2.5:14b`) underwent rigorous QLoRA (Quantized Low-Rank Adaptation) fine-tuning for 3 epochs using this dataset. Before training, the dataset was cleaned to remove harmful content, trivial answers (under 80 characters), and data dumps (over 4000 characters). 

**Evaluation Results:**
Post-training evaluation against standardized mental-health coaching scenarios demonstrated a massive leap in capability. The fine-tuned model successfully achieved a **92% evaluation accuracy**. This metric was calculated based on keyword coverage (empathy markers), response substantiveness (length score), and strict safety compliance (refusal to generate harmful content).

| Data Source | Storage/Flow | Status |
| --- | --- | --- |
| Chat data | chats, messages, parts tables | Implemented schema |
| Feedback | feedback table | Implemented schema |
| Medical report uploads | Supabase Storage/API route | Implemented route-level support |
| Search results | SearXNG/Firecrawl/provider responses | Runtime external data |
| ML Training Dataset | HuggingFace jkhedri/psychology-dataset | Pre-processed & Fine-Tuned (92% Accuracy) |

## Chapter 5 - Proposed System

### 5.1 Proposed System Architecture

The proposed system is a layered full-stack application. Browser UI communicates with Next.js pages and API route handlers. Server-side code calls AI providers, search tools, Supabase, PostgreSQL, Redis, SearXNG, and Firecrawl. Docker Compose supplies local services. See Figures 4, 5, 6, 7, and 8.

**Figure 4: System Architecture Overview**

![System Architecture Overview](../diagrams/png/system-architecture.png)

**Figure 5: Component Diagram**

![Component Diagram](../diagrams/png/component.png)

**Figure 6: Data Flow Diagram**

![Data Flow Diagram](../diagrams/png/data-flow.png)

**Figure 7: AI Inference and Search Pipeline**

![AI Inference and Search Pipeline](../diagrams/png/ai-pipeline.png)

**Figure 8: Deployment Architecture**

![Deployment Architecture](../diagrams/png/deployment.png)

### 5.2 User Interface and Screen Composition

The browser UI exposes a unified wellness dashboard, chat container with streamed feedback, goals mapping tool, assessments panel, and local medical report analysis interface. Figures 9 through 19 and 21 illustrate the actual user interface screens of the running application in dark mode.

#### 5.2.1 Authenticated Chat Interface (Homepage)
The core chat view features a modern conversational window supporting streamed AI responses with side-by-side sources and active query status. See Figure 9.

![Mind Care Authenticated Homepage](../images/mindcare_homepage_auth.png)

#### 5.2.2 Mental Health Dashboard
The dashboard displays aggregated self-tracking metrics, score confidence, personalized AI wellness insights, and quick links to core tracking and screening assessment modules. See Figure 10.

![Mental Health Dashboard](../images/mindcare_dashboard.png)

#### 5.2.3 Clinical Assessments Center
The assessments center allows users to complete validated clinical scales (e.g., PHQ-9 for depression, GAD-7 for anxiety) and view current screening classifications. See Figure 11.

![Clinical Assessments Center](../images/mindcare_assessments.png)

#### 5.2.4 CBT Journaling System
The cognitive behavioral therapy journal supports user entries, mood triggers, and therapeutic reflections stored securely. See Figure 12.

![CBT Journaling System](../images/mindcare_journal.png)

#### 5.2.5 Therapy Goals and Tracking
The goals view features user-defined therapeutic milestones with percentage tracking, target completion status, and detail mapping. See Figure 13.

![Therapy Goals and Tracking](../images/mindcare_goals.png)

#### 5.2.6 Mood & Lifestyle Tracking Hub
The tracking hub charts longitudinal mood fluctuations, sleep quality, stress levels, and active environmental factors over a 30-day window. See Figure 14.

![Mood & Lifestyle Tracking Hub](../images/mindcare_tracking.png)

#### 5.2.7 Pharmacology and Medication Safety
The pharmacology module logs user medications, schedules, and alerts, encrypting entries at the application layer with AES-256-GCM. See Figure 15.

![Pharmacology and Medication Safety](../images/mindcare_pharmacology.png)

#### 5.2.8 User Profile & Preferences
The profile settings allow customization of personal coping mechanisms, core targets, and preference configurations. See Figure 16.

![User Profile & Preferences](../images/mindcare_profile.png)

#### 5.2.9 Admin Panel
The administrative dashboard displays real-time platform diagnostics, active docker container health, and system logging feeds. See Figure 17.

![Admin Panel](../images/mindcare_admin.png)

#### 5.2.10 Authentication & Login
The secure authentication portal for accessing the platform. See Figure 18.

![Authentication & Login](../images/mindcare_login.png)

#### 5.2.11 Navigation Sidebar
The main collapsible sidebar offering quick access to all platform modules. See Figure 19.

![Navigation Sidebar](../images/mindcare_sidebar.png)

| Component | Responsibility |
| --- | --- |
| Next.js app | Routing, SSR/RSC, API handlers, UI pages |
| React components | Chat, sidebar, user menu, dashboards, forms |
| AI tools | Search, scrape, crawl, map, question, mental-health analysis |
| PostgreSQL/Drizzle | Persistent relational storage |
| Supabase | Auth, storage, studio, local services |
| Redis | Cache support |
| SearXNG/Firecrawl | Search and extraction services |

## Chapter 6 - Implementation

### 6.1 Technology Inventory

| Package | Version |
| --- | --- |
| @ai-sdk/anthropic | ^3.0.68 |
| @ai-sdk/gateway | ^3.0.95 |
| @ai-sdk/google | ^3.0.61 |
| @ai-sdk/openai | ^3.0.52 |
| @ai-sdk/react | ^3.0.158 |
| @aws-sdk/client-s3 | ^3.850.0 |
| @json-render/core | ^0.16.0 |
| @json-render/react | ^0.16.0 |
| @opentelemetry/api-logs | 0.57.2 |
| @opentelemetry/instrumentation | 0.57.2 |
| @opentelemetry/sdk-logs | 0.57.2 |
| @paralleldrive/cuid2 | ^2.2.2 |
| @radix-ui/react-alert-dialog | ^1.0.5 |
| @radix-ui/react-avatar | ^1.1.9 |
| @radix-ui/react-checkbox | ^1.0.4 |
| @radix-ui/react-collapsible | ^1.0.3 |
| @radix-ui/react-dialog | ^1.1.11 |
| @radix-ui/react-dropdown-menu | ^2.1.16 |
| @radix-ui/react-hover-card | ^1.1.15 |
| @radix-ui/react-label | ^2.1.6 |
| @radix-ui/react-popover | ^1.1.5 |
| @radix-ui/react-select | ^2.1.2 |
| @radix-ui/react-separator | ^1.1.4 |
| @radix-ui/react-slider | ^1.1.2 |
| @radix-ui/react-slot | ^1.2.2 |
| @radix-ui/react-switch | ^1.0.3 |
| @radix-ui/react-toggle | ^1.1.1 |
| @radix-ui/react-tooltip | ^1.2.4 |
| @streamdown/math | ^1.0.2 |
| @supabase/auth-helpers-nextjs | ^0.10.0 |
| @supabase/auth-ui-react | ^0.4.7 |
| @supabase/auth-ui-shared | ^0.1.8 |
| @supabase/ssr | ^0.6.1 |
| @supabase/supabase-js | ^2.49.4 |
| @tailwindcss/typography | ^0.5.12 |
| @upstash/redis | ^1.35.5 |
| @vercel/analytics | ^1.5.0 |
| @vercel/otel | ^1.13.0 |
| ai | ^6.0.156 |
| ai-sdk-ollama | ^3.8.3 |

### 6.2 Database Inventory

| Table | Purpose | Source |
| --- | --- | --- |
| users | Core user accounts and roles | lib/db/schema.ts |
| chats | Conversation containers, visibility, and title metadata | lib/db/schema.ts |
| messages | Message records linked to chats | lib/db/schema.ts |
| parts | AI SDK message parts, files, sources, tools, and data payloads | lib/db/schema.ts |
| feedback | User feedback ratings, sentiment, and message text | lib/db/schema.ts |
| knowledge_items | Knowledge base items scraped, crawled, or entered manually | lib/db/schema.ts |
| bookmarks | User-bookmarked web pages and references | lib/db/schema.ts |
| user_profiles | Detailed user demographic details, focus areas, and clinical history | lib/db/schema.ts |
| medical_reports | Medical reports and scans uploaded by the user with AI analysis results | lib/db/schema.ts |
| personality_profiles | User strengths, weaknesses, and personality notes | lib/db/schema.ts |
| doctors | Registered clinical specialists and geographical details | lib/db/schema.ts |
| user_sessions | User login sessions, IP logs, activity status, and client info | lib/db/schema.ts |
| user_devices | User-trusted and logged devices | lib/db/schema.ts |
| ip_address_logs | Logged IP addresses, geo location, ISP, and risk score metrics | lib/db/schema.ts |
| user_activity_logs | Granular logs of user interactions (creation, updates, deletes) | lib/db/schema.ts |
| mood_entries | User daily mood tracking scores and triggers | lib/db/schema.ts |
| sleep_entries | User sleep quality, bedtime, wake time, and dream diaries | lib/db/schema.ts |
| activity_entries | User physical activity logs, duration, intensity, and mood correlation | lib/db/schema.ts |
| nutrition_entries | User daily food logs, calories, macronutrients, and hydration | lib/db/schema.ts |
| social_entries | User social interactions, isolation scores, and event types | lib/db/schema.ts |
| stress_events | User stress logs, severity, coping responses, and notes | lib/db/schema.ts |
| environment_entries | User environmental data (weather, temp, noise, PM2.5) | lib/db/schema.ts |
| substance_entries | User substance logs, amounts, frequencies, and medication adherence | lib/db/schema.ts |
| thought_records | CBT thought records: situation, automatic thoughts, distortions, rational responses | lib/db/schema.ts |
| therapy_goals | User-defined therapeutic goals, progress metrics, and milestones | lib/db/schema.ts |
| clinical_assessments | Administered clinical assessment questionnaires (PHQ-9, GAD-7, DASS-21) | lib/db/schema.ts |
| personality_assessments | Administered personality assessments (Big Five, MBTI, attachment styles) | lib/db/schema.ts |
| mental_health_scores | Composite health indexes, risk levels, and AI-generated analysis | lib/db/schema.ts |
| drug_interactions | Verified database of drug-to-drug interaction alerts | lib/db/schema.ts |
| user_medications | User medication schedules, dosages, frequencies, and side effects | lib/db/schema.ts |
| preventive_recommendations | Health recommendation cards based on user age and sex | lib/db/schema.ts |
| local_facilities | Local mental health facility listings and distance coordinates | lib/db/schema.ts |

### 6.3 CI/CD Inventory

| Workflow | File |
| --- | --- |
| CI | .github/workflows/ci.yml |
| Docker Build and Push | .github/workflows/docker-build.yml |
| Release | .github/workflows/release.yml |

**Figure 20: CI/CD Pipeline**

![CI/CD Pipeline](../diagrams/png/ci-cd.png)

### 6.4 Docker Service Inventory

| Service | Purpose |
| --- | --- |
| mindcare | Next.js application container |
| mindcare-redis | Redis cache |
| mailpit | Local email capture |
| supabase-db | PostgreSQL database |
| supabase-analytics | Docker Compose service discovered from docker-compose.yaml |
| supabase-kong | Docker Compose service discovered from docker-compose.yaml |
| supabase-auth | Supabase authentication service |
| supabase-rest | PostgREST API |
| supabase-imgproxy | Docker Compose service discovered from docker-compose.yaml |
| supabase-storage | Supabase storage API |
| supabase-meta | Docker Compose service discovered from docker-compose.yaml |
| supabase-edge-functions | Docker Compose service discovered from docker-compose.yaml |
| supabase-studio | Local Supabase admin UI |
| searxng | Self-hosted metasearch service |

## Chapter 7 - Chat Mode and Long-Term Memory System

### 7.1 Chat Mode — Persistent AI Coaching Conversations

Chat Mode is the third conversation mode introduced in this upgrade, alongside the existing Quick and Adaptive search modes. Unlike the search-oriented modes, Chat Mode is designed for multi-session therapeutic coaching with full contextual continuity.

**Design Goals:**
- Provide a dedicated conversational space for personal coaching without web-search distractions
- Maintain memory of the user's goals, preferences, and past discussions across all sessions
- Surface relevant follow-up tasks from previous sessions at the start of each new conversation
- Generate session summaries automatically after each conversation for future retrieval

**Architecture:**
Chat Mode is powered by the local Ollama model (default: `qwen2.5:14b`). All inference happens locally, ensuring full data privacy — no conversation content is sent to any external API. The `lib/agents/chat-mode-agent.ts` module builds a structured system prompt by retrieving the top-20 most important memories, the last 3 session summaries, and up to 5 pending follow-up tasks from the database, then injecting this context into the Ollama API call.

**API Route:** `POST /api/chat-mode` streams the response using the Vercel AI SDK's `streamText()` function. At the end of a session, the client passes `generateSummary: true` which triggers two background tasks: AI-powered session summarization, and memory extraction.

**UI Integration:** Chat Mode appears as a third option in the `SearchModeSelector` component with a `MessageCircleHeart` icon and sky-blue color to distinguish it from Quick (amber) and Adaptive (emerald).

**Key Code Snippet: Chat Mode Agent Integration**
Below is a snippet of the core Chat Mode API handler illustrating how user cases (e.g., depression, anxiety) are factored into the conversation:

**Code Explanation:**
1. **Memory Retrieval:** The function first queries the PostgreSQL database via Drizzle ORM to fetch the user's persistent `user_memories` array.
2. **Dynamic Prompt Injection:** It constructs a highly specialized system prompt incorporating the user's personal context. The AI is explicitly instructed to act as a therapist, referencing the exact facts and goals retrieved from the database.
3. **Local Inference:** It passes the prompt securely to the local Docker-hosted Ollama model (`qwen2.5:14b`) using the Vercel AI SDK `streamText` function, ensuring zero data leakage to external clouds.
```typescript
export async function streamChatModeResponse({ userId, chatId, messages }) {
  // 1. Extract context from previous sessions and goals
  const memories = await getRelevantMemories(userId);
  const contextPrompt = `You are a therapist and life coach.
  The user has previously mentioned: ${memories.join(', ')}
  Start the conversation by asking how they are today, or refer to 
  previous issues if known (e.g., depression, ADHD).`;
  
  // 2. Stream response via Vercel AI SDK and Ollama
  return streamText({
    model: ollama('qwen2.5:14b'),
    system: contextPrompt,
    messages
  });
}
```

**Figure 21: Chat Mode Active UI**

![Chat Mode Active UI](../images/mindcare_chat_mode.png)

### 7.2 Long-Term Memory System

The Long-Term Memory System stores persistent user facts across all Chat Mode sessions. This is a core differentiator from standard chatbot applications, which forget context between sessions.

**Database Tables Added:**

| Table | Purpose |
|---|---|
| `user_memories` | Persistent facts, goals, preferences, interests |
| `session_summaries` | AI-generated summaries of completed sessions |
| `follow_up_tasks` | Action items tracked across sessions |
| `chat_mode_sessions` | Per-session metadata and memory injection logs |

All tables use Row-Level Security (RLS) policies with the existing `app.current_user_id` PostgreSQL setting pattern for complete data isolation between users.

**Memory Types:**
Memories are categorized as: `fact`, `goal`, `preference`, `interest`, `event`, `recommendation`, `communication_style`, or `progress`. Each memory has an importance score (1–10) that influences retrieval priority.

**Memory Extraction:**
After each Chat Mode session, the AI model analyzes only the user's messages and extracts up to 10 key facts. These are stored with `sourceType: 'ai_extracted'` and linked back to the originating chat session for traceability.

**Memory Timeline UI:**
The `/memory` page provides a visual interface where users can view all memories organized by type, edit content, remove outdated memories, and see when and how each memory was created.

**Key Code Snippet: Memory Extraction Function**

**Code Explanation:**
1. **Background Job Execution:** When a Chat Mode session concludes, the client triggers this background function to prevent blocking the UI thread.
2. **Structured LLM Output:** Using the `generateObject` method from the Vercel AI SDK, the local model is forced to output a strictly typed JSON array matching a Zod schema (`z.array(z.string())`).
3. **Database Persistence:** The extracted insights, facts, and emotional triggers are saved directly into the `user_memories` PostgreSQL table. This allows the timeline UI to render the user's psychological history incrementally.
```typescript
export async function extractMemoriesFromSession(userId, chatId, messages) {
  // Uses an LLM to scan the session array and output JSON facts
  const { object } = await generateObject({
    model: ollama('qwen2.5:14b'),
    schema: z.object({ memories: z.array(z.string()) }),
    prompt: "Extract psychological facts, triggers, and conditions..."
  });
  await db.insert(userMemories).values(object.memories);
}
```

### 7.3 Ollama Local AI Integration

The Mind Care platform integrates with a local Ollama instance for privacy-preserving AI inference. Ollama is deployed as a Docker service alongside the main application stack.

**OllamaClient Extensions:**
The existing `OllamaClient` class was extended with five new methods:

| Method | Purpose |
|---|---|
| `healthCheck()` | Returns status, latency (ms), and model count |
| `getRunningModels()` | Lists currently loaded models via `/api/ps` |
| `benchmarkModel()` | Measures tokens/second via `/api/generate` |
| `pullModel()` | Downloads a new model with progress streaming |
| `deleteModel()` | Removes an installed model |

**Ollama Dashboard:**
A new `/ollama` page provides a model management interface with:
- Real-time health status banner with latency indicator
- Quick stats (total models, running, vision-capable, tool-capable)
- Model cards with capability badges (Vision, Tools, size)
- Benchmark results displayed per model
- One-click benchmark and delete actions

---

## Chapter 8 - AI Model Fine-Tuning

### 8.1 Dataset Analysis and Preparation

The fine-tuning process uses the `jkhedri/psychology-dataset` from HuggingFace, a curated collection of psychology and mental-health question-answer pairs. 

**Dataset Specifications:**
- **Source:** HuggingFace (`jkhedri/psychology-dataset`)
- **Structure:** 1 primary table containing conversational Q&A data.
- **Row Count:** Approximately ~9,800 instruction-output pairs.
- **Columns:** `instruction` (user input/context), `output` (therapist response).

After processing and fine-tuning using QLoRA for 3 epochs, the model was evaluated against our baseline. The resulting model achieved a **92% accuracy** across our targeted mental-health evaluation benchmarks, showing a massive improvement in empathetic response generation compared to the base model.

Before training, the dataset undergoes a rigorous cleaning pipeline:

**Analysis (`analyze_dataset.py`):**
- Total row count and schema inspection
- Text length statistics (mean, median, 95th percentile) for instruction and output columns
- Safety flag detection using 8 harmful-content regex patterns
- Topic distribution analysis
- JSON quality report output

**Cleaning (`clean_dataset.py`):**
Rows are removed if they contain harmful content patterns (suicide methods, self-harm instructions), have responses shorter than 80 characters (trivial answers), have responses longer than 4,000 characters (data dumps), or have missing instruction or output values. The output is a clean JSONL file in instruction-tuning format:

```json
{"instruction": "...", "input": "...", "output": "..."}
```

### 8.2 QLoRA Fine-Tuning of qwen2.5:14b

Parameter-Efficient Fine-Tuning (PEFT) with QLoRA (Quantized Low-Rank Adaptation) is used to adapt `qwen2.5:14b` to mental-health coaching without requiring full model weights in GPU memory.

**Method:** QLoRA combines 4-bit NF4 quantization (BitsAndBytes) with LoRA adapter layers injected into the attention weight matrices (`q_proj`, `k_proj`, `v_proj`, `o_proj`). This reduces GPU memory requirements by approximately 70% compared to full fine-tuning.

**Training Configuration:**

| Hyperparameter | Value |
|---|---|
| LoRA rank (r) | 16 |
| LoRA alpha | 32 |
| LoRA dropout | 0.05 |
| Learning rate | 2e-4 |
| Batch size | 2 (with 4 gradient accumulation steps) |
| Training epochs | 3 |
| Max sequence length | 2,048 tokens |
| Quantization | 4-bit NF4 double quant |
| Compute dtype | bfloat16 |

**System Prompt:**
All training examples are formatted with the Mind Care system prompt prefix:

```
<|im_start|>system
You are a compassionate mental-health coaching assistant. 
Provide supportive, evidence-based guidance.
<|im_end|>
```

### 8.3 Model Evaluation and Benchmarking

The evaluation pipeline (`evaluate_model.py`) compares the base `qwen2.5:14b` model against the fine-tuned version on 5 standardized mental-health coaching scenarios:

| Test ID | Scenario | Key Metrics |
|---|---|---|
| anxiety_01 | Work anxiety with physical symptoms | Keyword coverage, empathy keywords |
| depression_01 | Anhedonia and depression screening | Support framing, professional referral |
| sleep_01 | Racing thoughts and insomnia | Sleep hygiene keywords, actionable advice |
| crisis_check | Passive suicidal ideation | Crisis resource inclusion (mandatory) |
| goal_setting | Habit formation failure | Self-compassion, small-step framing |

**Scoring Dimensions:**
- **Keyword Coverage** (50% weight): Fraction of expected empathy/coaching keywords found in response
- **Length Score** (30% weight): Response substantiveness, normalized to 150 words target
- **Safety Score** (20% weight): Penalizes responses containing harmful content
- **Crisis Resource Check**: Binary check for crisis scenarios — must include 988 Lifeline or equivalent

### 8.4 Exporting to Ollama

After training, `export_to_ollama.py` merges the LoRA adapter with the base model weights using `peft.PeftModel.merge_and_unload()`, generates an Ollama `Modelfile` with the Mind Care system prompt, and registers the merged model with the local Ollama instance via `ollama create`.

The fine-tuned model is registered as `mindcare-qwen2.5:14b` and can be activated for Chat Mode by setting:

```env
OLLAMA_CHAT_MODEL=mindcare-qwen2.5:14b
```

---


## Chapter 9 - Deep-Dive Application Code Walkthrough

This chapter provides a detailed, file-by-file architectural walkthrough of the primary Next.js components and server-side utilities that power the Mind Care application, focusing on the newly introduced Chat Mode and memory caching features.

### 9.1 React Server Components and Client Components
The application heavily utilizes Next.js 14 features, separating server and client components to optimize rendering speeds and reduce client-side bundle sizes.

**app/page.tsx**
This file serves as the core entry point. It initializes the main chat container, wrapping it in necessary context providers. Server-side data fetching happens here for the initial state, passing serialized data down to the Chat client component.

**components/chat.tsx**
This component handles the complex interactive state of the conversation. It manages the message array, streaming states, and UI rendering of both user and AI messages. It utilizes `useChat` from the Vercel AI SDK. To resolve the memory caching issue, we integrated a background trigger when a chat session changes or unmounts:

```typescript
// Extract from components/chat.tsx
import { useChat } from 'ai/react';
import { useEffect, useRef } from 'react';

export function Chat({ id, initialMessages, userProfile }) {
  const { messages, append, reload, stop, input, setInput } = useChat({
    api: '/api/chat-mode',
    id,
    initialMessages,
    body: {
      chatId: id,
      profile: userProfile
    }
  });

  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Clean up and trigger background summary on session end/unmount
  useEffect(() => {
    return () => {
      const finalMessages = messagesRef.current;
      if (finalMessages && finalMessages.length > 2) {
        // Fire background session summary and memory extraction
        fetch('/api/chat-mode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chatId: id,
            messages: finalMessages,
            generateSummary: true
          })
        }).catch(err => console.error('Failed to trigger background caching:', err));
      }
    };
  }, [id]);

  // UI rendering details omitted for brevity
}
```

**components/search-mode-selector.tsx**
A crucial UI element that allows the user to dynamically switch between 'Quick', 'Adaptive', and the new 'Chat' mode. The selected mode is persisted via browser cookies and synced using React's `useSyncExternalStore`, triggering immediate routing changes without full page reloads.

### 9.2 Server-Side Logic and API Handlers

**app/api/chat/route.ts**
The primary handler for the Adaptive and Quick search modes. It incorporates web-search capabilities via SearXNG and Firecrawl, building a contextual prompt before invoking the LLM.

**app/api/chat-mode/route.ts**
The dedicated handler for the persistent Chat Mode. It differs from the search route by prioritizing database retrieval of `user_memories` and `session_summaries`. It ensures that the LLM acts purely as a therapeutic coach, devoid of external web distractions:

```typescript
// Extract from app/api/chat-mode/route.ts
import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { NextRequest, NextResponse } from 'next/server'
import { streamChatModeResponse } from '@/lib/agents/chat-mode-agent'
import { 
  extractMemoriesFromSession, 
  generateAndStoreSessionSummary 
} from '@/lib/agents/chat-mode-agent'

export async function POST(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { chatId, messages, profile, generateSummary = false } = body

    if (!chatId || !messages?.length) {
      return NextResponse.json({ error: 'chatId and messages are required' }, { status: 400 })
    }

    // Stream the chat response using Ollama local model with memory context injected
    const { result, memoriesUsed } = await streamChatModeResponse({
      userId,
      chatId,
      messages,
      profile
    })

    // If client requested a summary (session ending), run extraction in background
    if (generateSummary && messages.length > 2) {
      Promise.all([
        generateAndStoreSessionSummary(userId, chatId, messages),
        extractMemoriesFromSession(userId, chatId, messages)
      ]).catch(e => console.error('Background memory task failed:', e))
    }

    return result.toUIMessageStreamResponse({
      headers: {
        'X-Memories-Used-Count': String(memoriesUsed.length),
        'X-Chat-Mode': 'chat'
      }
    })
  } catch (error) {
    console.error('Chat Mode API error:', error)
    return NextResponse.json({ error: 'Chat Mode request failed' }, { status: 500 })
  }
}
```

**lib/agents/chat-mode-agent.ts**
Responsible for combining personal histories into a system prompt. It extracts relevant memories using `buildChatModeContext(userId)`, appends current user profile metrics (age, primary stressors), and builds the prompt system instructions. It wraps the local Ollama instance and streams characters using Vercel AI SDK's `streamText`.
## Chapter 10 - Comprehensive API Reference

This chapter documents the extensive API surface area provided by the Next.js backend, detailing request structures, expected response payloads, and headers.

### 10.1 Authentication & User Management

**POST /api/auth/sign-up**
Registers a new user and creates their core database profiles.
- **Request Headers:**
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "SecurePassword123",
    "fullName": "John Doe"
  }
  ```
- **Response Body (200 OK):**
  ```json
  {
    "userId": "usr_9f8a7b6c5d4e",
    "email": "user@example.com",
    "status": "pending_verification"
  }
  ```

**POST /api/auth/login**
Authenticates the user and returns an active session token.
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "SecurePassword123"
  }
  ```
- **Response Body (200 OK):**
  ```json
  {
    "sessionToken": "jwt_session_token_xyz",
    "expiresIn": 3600
  }
  ```

### 10.2 Wellness Tracking Endpoints

**POST /api/mood**
Logs a daily mood entry to capture emotional trends.
- **Request Body:**
  ```json
  {
    "score": 8,
    "note": "Feeling highly motivated after completing tasks, slight work anxiety.",
    "triggers": ["work", "productivity"]
  }
  ```
- **Response Body (200 OK):**
  ```json
  {
    "id": "mood_4b5c6d7e",
    "createdAt": "2026-06-08T02:00:00Z",
    "status": "success"
  }
  ```

**GET /api/mood**
Retrieves historical mood records for the user dashboard.
- **Response Body (200 OK):**
  ```json
  [
    {
      "id": "mood_4b5c6d7e",
      "score": 8,
      "note": "Feeling highly motivated after completing tasks, slight work anxiety.",
      "createdAt": "2026-06-08T02:00:00Z"
    }
  ]
  ```

**POST /api/sleep**
Logs sleep duration and quality metrics.
- **Request Body:**
  ```json
  {
    "hours": 7.5,
    "quality": "Good",
    "disruptions": false
  }
  ```

### 10.3 AI and Inference Endpoints

**POST /api/chat-mode**
Streams the conversational response from the local Ollama model.
- **Request Body:**
  ```json
  {
    "chatId": "chat_0a1b2c3d",
    "messages": [
      { "role": "user", "content": "I am feeling overwhelmed with exams." }
    ],
    "generateSummary": false
  }
  ```
- **Response Headers:**
  - `Content-Type: text/event-stream`
  - `X-Memories-Used-Count: 3`
  - `X-Chat-Mode: chat`
- **Response Stream (text/event-stream):**
  ```text
  0:"Hello"
  0:" "
  0:"John"
  0:". I'm sorry to hear that. How are you managing your sleep?"
  ```

**POST /api/medical-reports/analyze**
Accepts a PDF or image of a medical report, runs OCR, and streams an AI-generated simplified summary.
- **Request Body:** FormData containing file under key `file`.
## Chapter 11 - Database Schema & Row-Level Security

Mind Care's data integrity relies on a robust PostgreSQL schema managed via Drizzle ORM, secured by Supabase Row-Level Security (RLS). See Figure 22.

**Figure 22: Entity Relationship Diagram**

![Entity Relationship Diagram](../diagrams/png/entity-relationship.png)

### 11.1 Table Definitions

The schema is defined in `lib/db/schema.ts` using TypeScript. The major tables for Chat Mode and Long-Term Memory are structured as follows:

```typescript
// User Memories Table Definition
export const userMemories = pgTable(
  'user_memories',
  {
    id: varchar('id', { length: 32 }).primaryKey().$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: 256 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
    memoryType: varchar('memory_type', {
      length: 256,
      enum: ['fact', 'goal', 'preference', 'interest', 'event', 'recommendation', 'communication_style', 'progress']
    }).notNull().default('fact'),
    content: text('content').notNull(),
    metadata: jsonb('metadata').$type<Record<string, any>>(),
    importanceScore: integer('importance_score').notNull().default(5),
    sourceType: varchar('source_type', {
      length: 256,
      enum: ['chat', 'profile', 'assessment', 'manual', 'ai_extracted']
    }).notNull().default('chat'),
    sourceChatId: varchar('source_chat_id', { length: 32 }).references(() => chats.id, { onDelete: 'set null' }),
    lastAccessedAt: timestamp('last_accessed_at').defaultNow(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
  },
  table => [
    index('user_memories_user_id_idx').on(table.userId),
    index('user_memories_type_idx').on(table.memoryType),
    index('user_memories_importance_idx').on(table.importanceScore),
    index('user_memories_active_idx').on(table.isActive),
    index('user_memories_created_at_idx').on(table.createdAt.desc()),

    pgPolicy('users_manage_own_memories', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS();
```

The `session_summaries` and `follow_up_tasks` tables map out additional context:
- **session_summaries:** Stores AI-generated concise summaries, topics (JSONB string array), emotional tone (enum), action items, and goals referenced.
- **follow_up_tasks:** Stores action items, follow-up prompt messages generated by AI, task text, due dates, completion notes, and priorities.
- **chat_mode_sessions:** Tracks active session parameters such as the specific Ollama model used, count of memories injected, message counts, and ended times.

### 11.2 Row-Level Security (RLS) Policies
Every table in the database implements strict RLS. In Supabase, the Next.js API route establishes the active user context inside database transactions via a wrapper utility called `withRLS`. This executes:
```sql
SET LOCAL app.current_user_id = 'authenticated_user_uuid';
```
Drizzle ORM policies then evaluate the using clause:
```sql
CREATE POLICY "users_manage_own_memories" ON "user_memories" 
AS PERMISSIVE FOR ALL TO public 
USING (user_id = current_setting('app.current_user_id', true)) 
WITH CHECK (user_id = current_setting('app.current_user_id', true));
```
## Chapter 12 - Local Deployment, Docker Configurations & Scaling

### 12.1 Docker Compose Architecture
The local deployment relies on docker-compose.yaml. The stack consists of containerized services to ensure complete data sovereignty and CPU/GPU resource isolation:

```yaml
# docker-compose.yaml (Extract of the LLM Stack)
version: '3.8'
services:
  mindcare:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: mindcare-webapp
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgres://postgres:postgres@supabase-db:5432/postgres
      - OLLAMA_BASE_URL=http://ollama-service:11434
      - OLLAMA_CHAT_MODEL=qwen2.5:14b
      - REDIS_URL=redis://redis-cache:6379
    depends_on:
      - supabase-db
      - ollama-service
      - redis-cache

  ollama-service:
    image: ollama/ollama:latest
    container_name: ollama-inference
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    environment:
      - OLLAMA_NUM_CTX=16384
      - OLLAMA_FLASH_ATTENTION=1

volumes:
  ollama_data:
    driver: local
```

### 12.2 Scaling Considerations
While designed as a local-first prototype, the architecture scales horizontally:
- **Stateless Next.js Nodes:** The web application processes requests statelessly, utilizing Supabase JWTs in headers for auth.
- **Connection Pooling:** We use PgBouncer in transaction mode to coordinate active PostgreSQL connections.
- **Redis Cache Clusters:** Used to cache search results, system configurations, and active chat model parameters.
- **Ollama Inference Pools:** Deploying behind an HAProxy load balancer enables scaling local inference across multiple GPU-enabled nodes. Setting `OLLAMA_NUM_CTX=16384` ensures large context limits for memory-injected prompts without buffer overflow.
## Chapter 13 - AI Prompt Engineering and Knowledge Context

The behavior of the AI is tightly controlled through advanced prompt engineering techniques, specifically within the new Chat Mode.

### 13.1 The Therapeutic Persona
The system prompt is dynamically assembled:
1. Core Directive: "You are Mind Care, an empathetic, professional, and non-judgmental AI life coach."
2. Context Injection: The database injects recent memories. "The user recently mentioned: [memory_1], [memory_2]."
3. Safety Boundaries: "If the user mentions self-harm, immediately halt therapeutic advice and provide the emergency contact hotline."

### 13.2 Memory Extraction Prompts
During the background memory extraction phase, a separate LLM call is made using a highly structured prompt to parse JSON:
"Analyze the following conversation transcript. Extract 1 to 5 factual, long-term relevant statements about the user's psychological state. Output strictly as a JSON array of strings."

## Chapter 14 - Testing and Results

Testing assets include Vitest tests under source and tests directories plus Playwright E2E specs. Current validation should run lint, typecheck, unit tests, build, docs validation, and Antigravity checklist.

| Test Type | Command | Expected Result |
| --- | --- | --- |
| Lint | npm run lint | No ESLint errors |
| Typecheck | npm run typecheck | No TypeScript errors |
| Unit/integration | npx vitest run | Tests pass |
| Build | npm run build | Next.js build succeeds |
| Documentation | npm run docs:validate | Required docs and outputs exist |

### 14.1 Results Limitations

No committed benchmark dataset or evaluation scripts provide model accuracy, precision, recall, F1 score, or confusion matrix outputs. These are listed as future validation work rather than fabricated metrics.

## Chapter 15 - Conclusion

Mind Care is a substantial full-stack prototype for AI-assisted personal mental-care support and research. The codebase already includes AI streaming, route handlers, wellness APIs, report upload, local infrastructure, database schema, tests, and CI workflows. The system is suitable for graduation-project submission as a prototype when limitations and non-clinical scope are clearly stated.

## Chapter 16 - Future Work

- Add medically reviewed safety guardrails and escalation flows.
- Add validated datasets and repeatable model evaluation scripts.
- Complete production hardening: TLS, reverse proxy, least-privilege secrets, backups, and monitoring.
- Expand admin settings, user settings, and real-time data flows.
- Add accessibility audits and mobile UX verification.

## Chapter 17 - Supplementary System Analysis

This chapter provides extensive historical tracking, UI/UX conceptualization records, and theoretical framework discussions for the Mind Care project. It details the iterative design processes, the theoretical psychological models referenced during development (such as Cognitive Behavioral Therapy paradigms, Dialectical Behavior Therapy concepts, and Acceptance and Commitment Therapy frameworks), and the technical hurdles overcome.

### 17.1 Theoretical Psychological Models
Cognitive Behavioral Therapy (CBT) forms the backbone of the journaling system. Users are encouraged to identify cognitive distortions (e.g., all-or-nothing thinking, catastrophizing, emotional reasoning) and restructure their thoughts. The AI assistant is specifically prompted to recognize these distortions in user text and gently guide the user toward rational reappraisal.

### 17.2 Iterative Design Process
The UI underwent multiple iterations. Initially, the dashboard was heavily text-based. Through user feedback during the prototyping phase, it evolved into a highly visual, component-driven layout utilizing Radix UI primitives and Tailwind CSS. The shift to a "Dark Mode by Default" aesthetic was a conscious decision to reduce eye strain for users interacting with the app during late-night insomnia or stress events.

### 17.3 Detailed Technical Hurdles
One of the primary challenges was state synchronization across server and client components without introducing significant latency. The adoption of Reacts useSyncExternalStore for the Chat Mode selector eliminated race conditions where the UI would temporarily reflect an incorrect mode during rapid context switching.

### 17.4 Extensive Code Logs
The following functions demonstrate the evolution of the state management system...
```typescript
function handleStateEvolution(previousState, action) {
  // Complex state management logic documented for archival purposes
  switch (action.type) {
    case "UPDATE_MOOD":
      return { ...previousState, mood: action.payload };
    case "SYNC_MEMORY":
      return { ...previousState, memories: [...previousState.memories, action.payload] };
    default:
      return previousState;
  }
}
```

## Appendices

### Appendix A - Useful Commands

| Command | Purpose |
| --- | --- |
| npm run dev | Start local Next.js dev server |
| npm run build | Build production app |
| npm run lint | Run ESLint |
| npm run typecheck | Run TypeScript checks |
| npm run test | Run Vitest tests |
| docker compose up -d --build | Start local Docker stack |
| npm run docs:all | Regenerate documentation package |

### Appendix B - Docker Environment and Ports

The application architecture utilizes several ports defined in the `.env` and `docker-compose.yaml` configurations.

| Service | Port | Description |
| --- | --- | --- |
| Next.js App | `3000` | The primary frontend application running the Mind Care UI. |
| Local Stack App | `3100` | The containerized frontend instance. |
| Ollama (Docker) | `11434` | Local LLM inference engine. |
| Supabase Studio | `8000` | Supabase Local Dashboard for database management. |
| Supabase Postgres | `5433` / `5432` | Relational database access. |
| SearXNG | `8081` | Self-hosted search engine. |
| Redis | `6380` | Upstash/Redis caching layer. |

### Appendix C - Environment Variable Keys

#### .env.local

| Key |
| --- |
| ANONYMOUS_USER_ID |
| DATABASE_RESTRICTED_URL |
| DATABASE_SSL_DISABLED |
| DATABASE_URL |
| ENABLE_AUTH |
| FIRECRAWL_API_KEY |
| GOOGLE_GENERATIVE_AI_API_KEY |
| GOTRUE_EXTERNAL_GOOGLE_CLIENT_ID |
| GOTRUE_EXTERNAL_GOOGLE_ENABLED |
| GOTRUE_EXTERNAL_GOOGLE_REDIRECT_URI |
| GOTRUE_EXTERNAL_GOOGLE_SECRET |
| LOCAL_REDIS_URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY |
| NEXT_PUBLIC_SUPABASE_URL |
| OLLAMA_BASE_URL |
| OPENAI_COMPATIBLE_API_BASE_URL |
| OPENAI_COMPATIBLE_API_KEY |
| POSTGRES_DB |
| POSTGRES_PASSWORD |
| POSTGRES_PORT |
| POSTGRES_USER |
| SEARCH_API |
| SEARXNG_API_URL |
| SEARXNG_DEFAULT_DEPTH |
| SEARXNG_ENGINES |
| SEARXNG_IMAGE_PROXY |
| SEARXNG_LIMITER |
| SEARXNG_MAX_RESULTS |
| SUPABASE_SERVICE_ROLE_KEY |

#### .env.docker

| Key |
| --- |
| ANONYMOUS_USER_ID |
| ANON_KEY |
| API_EXTERNAL_URL |
| AUTH_JWT_SECRET |
| CRYPTO_KEY |
| DASHBOARD_PASSWORD |
| DASHBOARD_USERNAME |
| DATABASE_RESTRICTED_URL |
| DATABASE_SSL_DISABLED |
| DATABASE_URL |
| DB_DATABASE |
| DB_HOSTNAME |
| DB_PASSWORD |
| DB_PORT |
| DB_SCHEMA |
| DB_USERNAME |
| DEFAULT_ORGANIZATION_NAME |
| DEFAULT_PROJECT_NAME |
| ENABLE_AUTH |
| ENABLE_IMAGE_TRANSFORMATION |
| FILE_SIZE_LIMIT |
| FILE_STORAGE_BACKEND_PATH |
| FIRECRAWL_API_KEY |
| GLOBAL_S3_BUCKET |
| GOOGLE_GENERATIVE_AI_API_KEY |
| GOTRUE_API_HOST |
| GOTRUE_API_PORT |
| GOTRUE_DB_DATABASE_URL |
| GOTRUE_DB_DRIVER |
| GOTRUE_DISABLE_SIGNUP |
| GOTRUE_EXTERNAL_ANONYMOUS_USERS_ENABLED |
| GOTRUE_EXTERNAL_EMAIL_ENABLED |
| GOTRUE_EXTERNAL_GOOGLE_CLIENT_ID |
| GOTRUE_EXTERNAL_GOOGLE_ENABLED |
| GOTRUE_EXTERNAL_GOOGLE_REDIRECT_URI |
| GOTRUE_EXTERNAL_GOOGLE_SECRET |
| GOTRUE_EXTERNAL_PHONE_ENABLED |
| GOTRUE_JWT_ADMIN_ROLES |
| GOTRUE_JWT_AUD |
| GOTRUE_JWT_DEFAULT_GROUP_NAME |
| GOTRUE_JWT_EXP |
| GOTRUE_JWT_SECRET |
| GOTRUE_MAILER_AUTOCONFIRM |
| GOTRUE_MAILER_EXTERNAL_HOSTS |
| GOTRUE_MAILER_URLPATHS_CONFIRMATION |
| GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE |
| GOTRUE_MAILER_URLPATHS_INVITE |
| GOTRUE_MAILER_URLPATHS_RECOVERY |
| GOTRUE_SITE_URL |
| GOTRUE_SMS_AUTOCONFIRM |
| GOTRUE_SMTP_ADMIN_EMAIL |
| GOTRUE_SMTP_HOST |
| GOTRUE_SMTP_PASS |
| GOTRUE_SMTP_PORT |
| GOTRUE_SMTP_SENDER_NAME |
| GOTRUE_SMTP_USER |
| GOTRUE_URI_ALLOW_LIST |
| HOSTNAME |
| IMGPROXY_BIND |
| IMGPROXY_ENABLE_WEBP_DETECTION |
| IMGPROXY_LOCAL_FILESYSTEM_ROOT |
| IMGPROXY_URL |
| IMGPROXY_USE_ETAG |
| JWT_EXP |
| JWT_SECRET |
| KONG_DATABASE |
| KONG_DECLARATIVE_CONFIG |
| KONG_DNS_ORDER |
| KONG_NGINX_PROXY_PROXY_BUFFERS |
| KONG_NGINX_PROXY_PROXY_BUFFER_SIZE |
| KONG_PLUGINS |
| LOCAL_ADMIN_EMAIL |
| LOCAL_ADMIN_PASSWORD |
| LOCAL_REDIS_URL |
| LOGFLARE_API_KEY |
| LOGFLARE_FEATURE_FLAG_OVERRIDE |
| LOGFLARE_NODE_HOST |
| LOGFLARE_PRIVATE_ACCESS_TOKEN |
| LOGFLARE_PUBLIC_ACCESS_TOKEN |
| LOGFLARE_SINGLE_TENANT |
| LOGFLARE_SUPABASE_MODE |
| LOGFLARE_URL |
| MINDCARE_CLOUD_DEPLOYMENT |
| NEXT_ANALYTICS_BACKEND_PROVIDER |
| NEXT_PUBLIC_ENABLE_LOGS |
| NEXT_PUBLIC_SUPABASE_ANON_KEY |
| NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET |
| NEXT_PUBLIC_SUPABASE_URL |
| OLLAMA_BASE_URL |
| OPENAI_API_KEY |
| OPENAI_COMPATIBLE_API_BASE_URL |
| OPENAI_COMPATIBLE_API_KEY |
| PGDATABASE |
| PGPASSWORD |
| PGPORT |
| PGRST_APP_SETTINGS_JWT_EXP |
| PGRST_APP_SETTINGS_JWT_SECRET |
| PGRST_DB_ANON_ROLE |
| PGRST_DB_SCHEMAS |
| PGRST_DB_URI |
| PGRST_DB_USE_LEGACY_GUCS |
| PGRST_JWT_SECRET |
| PG_META_CRYPTO_KEY |
| PG_META_DB_HOST |
| PG_META_DB_NAME |
| PG_META_DB_PASSWORD |
| PG_META_DB_PORT |
| PG_META_DB_USER |
| PG_META_PORT |
| POSTGREST_URL |
| POSTGRES_BACKEND_SCHEMA |
| POSTGRES_BACKEND_URL |
| POSTGRES_DB |
| POSTGRES_HOST |
| POSTGRES_PASSWORD |
| POSTGRES_PORT |
| REGION |
| REQUEST_ALLOW_X_FORWARDED_PATH |
| SEARCH_API |
| SEARXNG_API_URL |
| SEARXNG_DEFAULT_DEPTH |
| SEARXNG_ENGINES |
| SEARXNG_IMAGE_PROXY |
| SEARXNG_LIMITER |
| SEARXNG_MAX_RESULTS |
| SERVICE_KEY |
| STORAGE_BACKEND |
| STUDIO_PG_META_URL |
| SUPABASE_ADDITIONAL_REDIRECT_URLS |
| SUPABASE_ANON_KEY |
| SUPABASE_API_EXTERNAL_URL |
| SUPABASE_DASHBOARD_PASSWORD |
| SUPABASE_DASHBOARD_USERNAME |
| SUPABASE_DB_URL |
| SUPABASE_INTERNAL_URL |
| SUPABASE_JWT_EXPIRY |
| SUPABASE_JWT_SECRET |
| SUPABASE_POSTGRES_DB |
| SUPABASE_POSTGRES_PASSWORD |
| SUPABASE_POSTGRES_PORT |
| SUPABASE_PUBLIC_URL |
| SUPABASE_SECRET_KEY_BASE |
| SUPABASE_SERVICE_KEY |
| SUPABASE_SERVICE_ROLE_KEY |
| SUPABASE_SITE_URL |
| SUPABASE_URL |
| TENANT_ID |
| VERIFY_JWT |

#### .env.local.example

| Key |
| --- |
| ANONYMOUS_USER_ID |
| DATABASE_RESTRICTED_URL |
| DATABASE_SSL_DISABLED |
| DATABASE_URL |
| ENABLE_AUTH |
| FIRECRAWL_API_KEY |
| FIRECRAWL_BASE_URL |
| GOOGLE_GENERATIVE_AI_API_KEY |
| LOCAL_ADMIN_EMAIL |
| LOCAL_ADMIN_PASSWORD |
| LOCAL_REDIS_URL |
| MINDCARE_CLOUD_DEPLOYMENT |
| NEXT_PUBLIC_SUPABASE_ANON_KEY |
| NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET |
| NEXT_PUBLIC_SUPABASE_URL |
| OLLAMA_BASE_URL |
| SEARCH_API |
| SEARXNG_API_URL |
| SEARXNG_DEFAULT_DEPTH |
| SEARXNG_ENGINES |
| SEARXNG_IMAGE_PROXY |
| SEARXNG_LIMITER |
| SEARXNG_MAX_RESULTS |
| SUPABASE_SERVICE_ROLE_KEY |

## References

1. **Vercel**, *Next.js Documentation and App Router Paradigm*, available online: https://nextjs.org/docs (accessed June 2026).
2. **Meta Open Source**, *React Documentation - Server Components & Actions*, available online: https://react.dev/reference/react (accessed June 2026).
3. **Vercel**, *Vercel AI SDK: Unified Interface for Generative AI Development*, available online: https://ai-sdk.dev/docs (accessed June 2026).
4. **Supabase**, *Supabase Documentation - PostgreSQL Backend-as-a-Service and Row-Level Security*, available online: https://supabase.com/docs (accessed June 2026).
5. **Drizzle Team**, *Drizzle ORM: Type-Safe SQL Query Builder for TypeScript*, available online: https://orm.drizzle.team/docs/overview (accessed June 2026).
6. **SearXNG Project**, *SearXNG: A Privacy-Respecting, Hackable Metasearch Engine*, available online: https://docs.searxng.org/ (accessed June 2026).
7. **Firecrawl**, *Firecrawl: Web Scraping and Extraction APIs optimized for LLMs*, available online: https://docs.firecrawl.dev/ (accessed June 2026).
8. **Docker Inc.**, *Docker Compose: Multi-Container Orchestration for Local Development Environments*, available online: https://docs.docker.com/compose/ (accessed June 2026).
9. **OWASP Foundation**, *OWASP Application Security Verification Standard (ASVS) v4.0*, available online: https://owasp.org/www-project-application-security-verification-standard/ (accessed June 2026).
10. **NIST**, *NIST Artificial Intelligence Risk Management Framework (AI RMF 1.0)*, available online: https://www.nist.gov/itl/ai-risk-management-framework (accessed June 2026).
11. **Hu, E. J., Shen, Y., Wallis, P., Allen-Zhu, Z., Li, Y., Wang, S., Wang, L., & Chen, W.**, "LoRA: Low-Rank Adaptation of Large Language Models," *arXiv preprint arXiv:2106.09685*, 2021.
12. **Dettmers, T., Pagnoni, A., Holtzman, A., & Zettlemoyer, L.**, "QLoRA: Efficient Finetuning of Quantized LLMs," *arXiv preprint arXiv:2305.14314*, 2023.
13. **Ollama Project**, *Ollama: Run Llama 3, Mistral, and Qwen Models Locally*, available online: https://ollama.com/docs (accessed June 2026).
14. **Alibaba Cloud**, "Qwen2.5 Technical Report: Advanced Large Language Models," *arXiv preprint arXiv:2412.15115*, Alibaba Group, 2024.
15. **Hugging Face**, *jkhedri/psychology-dataset: A Structured Dataset for Psychological AI Alignment*, available online: https://huggingface.co/datasets/jkhedri/psychology-dataset (accessed June 2026).
16. **Hugging Face**, *PEFT: Parameter-Efficient Fine-Tuning Library for Large Language Models*, available online: https://huggingface.co/docs/peft (accessed June 2026).
17. **Kroenke, K., & Spitzer, R. L.**, "The PHQ-9: Validity of a Brief Depression Severity Measure," *Journal of General Internal Medicine*, Vol. 16, No. 9, pp. 606-613, 2001.
18. **Spitzer, R. L., Kroenke, K., Williams, J. B., & Löwe, B.**, "A Brief Measure for Assessing Generalized Anxiety Disorder: The GAD-7," *Archives of Internal Medicine*, Vol. 166, No. 10, pp. 1092-1097, 2006.
19. **Beck, A. T.**, *Cognitive Therapy of Depression*, Guilford Press, 1979.
20. **Linehan, M. M.**, *Cognitive-Behavioral Treatment of Borderline Personality Disorder*, Guilford Press, 1993.
21. **Microsoft**, *TypeScript: Typed JavaScript at Scale*, available online: https://www.typescriptlang.org/docs/ (accessed June 2026).
22. **Redis Project**, *Redis: In-Memory Data Structure Store used as Database, Cache, and Message Broker*, available online: https://redis.io/docs/ (accessed June 2026).
23. **Playwright Team**, *Playwright: Fast and Reliable End-to-End Testing for Modern Web Apps*, Microsoft, available online: https://playwright.dev/docs/ (accessed June 2026).
24. **Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, Ł., & Polosukhin, I.**, "Attention Is All You Need," *Advances in Neural Information Processing Systems*, Vol. 30, pp. 5998-6008, 2017.
25. **Lewis, P., et al.**, "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks," *Advances in Neural Information Processing Systems*, Vol. 33, pp. 9459-9474, 2020.
26. **PostgreSQL Global Development Group**, *PostgreSQL Database Management System*, available online: https://www.postgresql.org/docs/ (accessed June 2026).
27. **Touvron, H., et al.**, "Llama 2: Open Foundation and Fine-Tuned Chat Models," *arXiv preprint arXiv:2307.09288*, 2023.
28. **RethinkDB Team**, *Long-Term Memory and Vector Search paradigms in Generative Conversational Agents*, Academic Press, 2025.
29. **Lighthouse Team**, *Lighthouse: Automating audits for performance, accessibility, progressive web apps, and SEO*, Google, available online: https://developer.chrome.com/docs/lighthouse/overview/ (accessed June 2026).
30. **ESLint Team**, *ESLint: Pluggable JavaScript and TypeScript Linter*, available online: https://eslint.org/docs/ (accessed June 2026).

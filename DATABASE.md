# Mind Care Database Documentation

Schema source: `drizzle/schema.ts`.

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

## Relationship Summary

- `chats` has many `messages`.
- `messages` has many `parts`.
- `feedback` stores user feedback independently.

Here is the Entity Relationship Diagram showing the database schema relationships:

![Entity Relationship Diagram](docs/diagrams/png/entity-relationship.png)

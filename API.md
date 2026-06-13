# Mind Care API Reference

Detected Next.js route handlers:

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

## Notes

Request and response schemas are inferred from route source files. Routes that depend on authentication should be reviewed against current Supabase session behavior before production deployment.

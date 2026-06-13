# Mind Care Datasets and Data

No committed clinical training dataset was discovered. Data handled by the application is runtime data: chat messages, message parts, feedback, wellness records, uploaded files, search results, and provider responses.

| Data Class | Source | Persistence |
| --- | --- | --- |
| Chat records | User conversations | PostgreSQL tables |
| Feedback | User actions and feedback route | PostgreSQL feedback table |
| Medical reports | User uploads | Supabase Storage/API flow |
| Search results | SearXNG, Firecrawl, external providers | Runtime/tool output |
| Clinical datasets | Not present in repo | Not applicable |

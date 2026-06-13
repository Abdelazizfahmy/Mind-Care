import { createId } from '@paralleldrive/cuid2'
import { InferSelectModel, sql } from 'drizzle-orm'
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  json,
  jsonb,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  varchar
} from 'drizzle-orm/pg-core'

// Constants
const ID_LENGTH = 191
const USER_ID_LENGTH = 255
const VARCHAR_LENGTH = 256
const FILENAME_LENGTH = 1024

// ID generation function
export const generateId = () => createId()

// Users table (public.users)
export const users = pgTable(
  'users',
  {
    id: varchar('id', { length: USER_ID_LENGTH }).primaryKey(),
    email: varchar('email', { length: VARCHAR_LENGTH }).notNull().unique(),
    role: varchar('role', { length: VARCHAR_LENGTH }).notNull().default('user'),
    isDeleted: boolean('is_deleted').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
  },
  table => [
    index('users_email_idx').on(table.email),
    
    // RLS Policies
    pgPolicy('users_manage_own', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`id = current_setting('app.current_user_id', true) OR (SELECT role FROM users WHERE id = current_setting('app.current_user_id', true)) = 'admin'`,
      withCheck: sql`id = current_setting('app.current_user_id', true) OR (SELECT role FROM users WHERE id = current_setting('app.current_user_id', true)) = 'admin'`
    })
  ]
).enableRLS()

export type User = InferSelectModel<typeof users>

// Chats table
export const chats = pgTable(
  'chats',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    title: text('title').notNull(),
    userId: varchar('user_id', { length: USER_ID_LENGTH }).notNull(),
    visibility: varchar('visibility', {
      length: VARCHAR_LENGTH,
      enum: ['public', 'private']
    })
      .notNull()
      .default('private'),
    isDeleted: boolean('is_deleted').notNull().default(false)
  },
  table => [
    // Indexes
    index('chats_user_id_idx').on(table.userId),
    index('chats_user_id_created_at_idx').on(
      table.userId,
      table.createdAt.desc()
    ),
    index('chats_created_at_idx').on(table.createdAt.desc()),
    // Composite index for RLS subqueries in messages and parts tables
    index('chats_id_user_id_idx').on(table.id, table.userId),

    // RLS Policies
    pgPolicy('users_manage_own_chats', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    }),
    pgPolicy('public_chats_readable', {
      as: 'permissive',
      for: 'select',
      to: 'public',
      using: sql`visibility = 'public'`
    })
  ]
).enableRLS()

export type Chat = InferSelectModel<typeof chats>

// Messages table (simplified)
export const messages = pgTable(
  'messages',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    chatId: varchar('chat_id', { length: ID_LENGTH })
      .notNull()
      .references(() => chats.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: VARCHAR_LENGTH }).notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    metadata: jsonb('metadata').$type<Record<string, any>>()
  },
  table => [
    index('messages_chat_id_idx').on(table.chatId),
    index('messages_chat_id_created_at_idx').on(table.chatId, table.createdAt),

    // RLS Policies - allow access to messages if user owns the chat
    pgPolicy('users_manage_chat_messages', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`EXISTS (
        SELECT 1 FROM ${chats}
        WHERE ${chats}.id = chat_id
        AND ${chats}.user_id = current_setting('app.current_user_id', true)
      )`,
      withCheck: sql`EXISTS (
        SELECT 1 FROM ${chats}
        WHERE ${chats}.id = chat_id
        AND ${chats}.user_id = current_setting('app.current_user_id', true)
      )`
    }),
    pgPolicy('public_chat_messages_readable', {
      as: 'permissive',
      for: 'select',
      to: 'public',
      using: sql`EXISTS (
        SELECT 1 FROM ${chats}
        WHERE ${chats}.id = chat_id
        AND ${chats}.visibility = 'public'
      )`
    })
  ]
).enableRLS()

export type Message = InferSelectModel<typeof messages>

// Parts table
export const parts = pgTable(
  'parts',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    messageId: varchar('message_id', { length: ID_LENGTH })
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    order: integer('order').notNull(),
    type: varchar('type', { length: VARCHAR_LENGTH }).notNull(),

    // Text parts
    text_text: text('text_text'),

    // Reasoning parts
    reasoning_text: text('reasoning_text'),

    // File parts
    file_mediaType: varchar('file_media_type', { length: VARCHAR_LENGTH }),
    file_filename: varchar('file_filename', { length: FILENAME_LENGTH }),
    file_url: text('file_url'),

    // Source URL parts
    source_url_sourceId: varchar('source_url_source_id', {
      length: VARCHAR_LENGTH
    }),
    source_url_url: text('source_url_url'),
    source_url_title: text('source_url_title'),

    // Source document parts
    source_document_sourceId: varchar('source_document_source_id', {
      length: VARCHAR_LENGTH
    }),
    source_document_mediaType: varchar('source_document_media_type', {
      length: VARCHAR_LENGTH
    }),
    source_document_title: text('source_document_title'),
    source_document_filename: varchar('source_document_filename', {
      length: FILENAME_LENGTH
    }),
    source_document_url: text('source_document_url'),
    source_document_snippet: text('source_document_snippet'),

    // Tool parts (generic)
    tool_toolCallId: varchar('tool_tool_call_id', { length: VARCHAR_LENGTH }),
    tool_state: varchar('tool_state', { length: VARCHAR_LENGTH }),
    tool_errorText: text('tool_error_text'),

    // Tool-specific columns (all Mind Care tools)
    tool_search_input: json('tool_search_input').$type<any>(),
    tool_search_output: json('tool_search_output').$type<any>(),
    tool_fetch_input: json('tool_fetch_input').$type<any>(),
    tool_fetch_output: json('tool_fetch_output').$type<any>(),
    tool_question_input: json('tool_question_input').$type<any>(),
    tool_question_output: json('tool_question_output').$type<any>(),

    // Todo tool columns
    tool_todoWrite_input: json('tool_todoWrite_input').$type<any>(),
    tool_todoWrite_output: json('tool_todoWrite_output').$type<any>(),
    tool_todoRead_input: json('tool_todoRead_input').$type<any>(),
    tool_todoRead_output: json('tool_todoRead_output').$type<any>(),

    // Scrape tool columns
    tool_scrape_input: json('tool_scrape_input').$type<any>(),
    tool_scrape_output: json('tool_scrape_output').$type<any>(),

    // Crawl tool columns
    tool_crawl_input: json('tool_crawl_input').$type<any>(),
    tool_crawl_output: json('tool_crawl_output').$type<any>(),

    // Map tool columns
    tool_map_input: json('tool_map_input').$type<any>(),
    tool_map_output: json('tool_map_output').$type<any>(),

    // Dynamic tools (includes MCP and other runtime-defined tools)
    tool_dynamic_input: json('tool_dynamic_input').$type<any>(),
    tool_dynamic_output: json('tool_dynamic_output').$type<any>(),
    tool_dynamic_name: varchar('tool_dynamic_name', { length: VARCHAR_LENGTH }),
    tool_dynamic_type: varchar('tool_dynamic_type', { length: VARCHAR_LENGTH }),

    // Data parts (generic support)
    data_prefix: varchar('data_prefix', { length: VARCHAR_LENGTH }),
    data_content: json('data_content').$type<any>(),
    data_id: varchar('data_id', { length: VARCHAR_LENGTH }),

    // Provider metadata
    providerMetadata: json('provider_metadata').$type<Record<string, any>>(),

    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    // Indexes
    index('parts_message_id_idx').on(table.messageId),
    index('parts_message_id_order_idx').on(table.messageId, table.order),

    // Constraints
    check('text_text_required', sql`(type != 'text' OR text_text IS NOT NULL)`),
    check(
      'reasoning_text_required',
      sql`(type != 'reasoning' OR reasoning_text IS NOT NULL)`
    ),
    check(
      'file_fields_required',
      sql`(type != 'file' OR (file_media_type IS NOT NULL AND file_filename IS NOT NULL AND file_url IS NOT NULL))`
    ),
    check(
      'tool_state_valid',
      sql`(tool_state IS NULL OR tool_state IN ('input-streaming', 'input-available', 'output-available', 'output-error'))`
    ),
    check(
      'tool_fields_required',
      sql`(type NOT LIKE 'tool-%' OR (tool_tool_call_id IS NOT NULL AND tool_state IS NOT NULL))`
    ),

    // RLS Policies - allow access to parts if user owns the related chat
    pgPolicy('users_manage_message_parts', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`EXISTS (
        SELECT 1 FROM ${messages}
        INNER JOIN ${chats} ON ${chats}.id = ${messages}.chat_id
        WHERE ${messages}.id = message_id
        AND ${chats}.user_id = current_setting('app.current_user_id', true)
      )`,
      withCheck: sql`EXISTS (
        SELECT 1 FROM ${messages}
        INNER JOIN ${chats} ON ${chats}.id = ${messages}.chat_id
        WHERE ${messages}.id = message_id
        AND ${chats}.user_id = current_setting('app.current_user_id', true)
      )`
    }),
    pgPolicy('public_chat_parts_readable', {
      as: 'permissive',
      for: 'select',
      to: 'public',
      using: sql`EXISTS (
        SELECT 1 FROM ${messages}
        INNER JOIN ${chats} ON ${chats}.id = ${messages}.chat_id
        WHERE ${messages}.id = message_id
        AND ${chats}.visibility = 'public'
      )`
    })
  ]
).enableRLS()

export type Part = InferSelectModel<typeof parts>
export type NewPart = typeof parts.$inferInsert

// Feedback table
export const feedback = pgTable(
  'feedback',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH }),
    sentiment: varchar('sentiment', {
      length: VARCHAR_LENGTH,
      enum: ['positive', 'neutral', 'negative']
    }).notNull(),
    message: text('message').notNull(),
    pageUrl: text('page_url').notNull(),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    // Indexes
    index('feedback_user_id_idx').on(table.userId),
    index('feedback_created_at_idx').on(table.createdAt),

    // RLS Policies - Allow reads (for INSERT ... RETURNING and app visibility)
    pgPolicy('feedback_select_policy', {
      as: 'permissive',
      for: 'select',
      to: 'public',
      using: sql`true`
    }),

    // RLS Policy - Allow anyone to insert feedback
    pgPolicy('anyone_can_insert_feedback', {
      for: 'insert',
      to: 'public',
      withCheck: sql`true`
    })
  ]
).enableRLS()

export type Feedback = InferSelectModel<typeof feedback>

// Knowledge Items table (Phase 4.1 — Knowledge Base)
export const knowledgeItems = pgTable(
  'knowledge_items',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH }).notNull(),
    url: text('url').notNull(),
    title: text('title').notNull(),
    contentMarkdown: text('content_markdown').notNull(),
    contentSummary: text('content_summary'),
    tags: json('tags').$type<string[]>().default([]),
    sourceType: varchar('source_type', {
      length: VARCHAR_LENGTH,
      enum: ['scrape', 'crawl', 'search', 'manual']
    })
      .notNull()
      .default('manual'),
    crawlJobId: varchar('crawl_job_id', { length: ID_LENGTH }),
    chatId: varchar('chat_id', { length: ID_LENGTH }).references(
      () => chats.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
  },
  table => [
    index('knowledge_items_user_id_idx').on(table.userId),
    index('knowledge_items_url_idx').on(table.url),
    index('knowledge_items_source_type_idx').on(table.sourceType),
    index('knowledge_items_created_at_idx').on(table.createdAt.desc()),

    pgPolicy('users_manage_own_knowledge', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type KnowledgeItem = InferSelectModel<typeof knowledgeItems>

// Bookmarks table (Phase 4.7)
export const bookmarks = pgTable(
  'bookmarks',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH }).notNull(),
    url: text('url').notNull(),
    title: text('title').notNull(),
    snippet: text('snippet'),
    favicon: text('favicon'),
    tags: json('tags').$type<string[]>().default([]),
    chatId: varchar('chat_id', { length: ID_LENGTH }).references(
      () => chats.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('bookmarks_user_id_idx').on(table.userId),
    index('bookmarks_url_idx').on(table.url),
    index('bookmarks_created_at_idx').on(table.createdAt.desc()),

    pgPolicy('users_manage_own_bookmarks', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type Bookmark = InferSelectModel<typeof bookmarks>

// User Profiles table
export const userProfiles = pgTable(
  'user_profiles',
  {
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    avatarUrl: text('avatar_url'),
    ageGroup: varchar('age_group', { length: VARCHAR_LENGTH }),
    gender: varchar('gender', { length: VARCHAR_LENGTH }),
    country: varchar('country', { length: VARCHAR_LENGTH }),
    city: varchar('city', { length: VARCHAR_LENGTH }),
    demographicGroup: varchar('demographic_group', { length: VARCHAR_LENGTH }),
    onboarded: boolean('onboarded').notNull().default(false),
    interests: jsonb('interests').$type<string[]>().default(sql`'[]'::jsonb`),
    focusAreas: jsonb('focus_areas').$type<string[]>().default(sql`'[]'::jsonb`),
    hobbies: jsonb('hobbies').$type<string[]>().default(sql`'[]'::jsonb`),
    locationPermission: boolean('location_permission').notNull().default(false),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    
    // Detailed Intake & Clinical History Columns
    hasPreviousDiagnosis: varchar('has_previous_diagnosis', { length: VARCHAR_LENGTH }),
    previousDiagnoses: jsonb('previous_diagnoses').$type<string[]>().default(sql`'[]'::jsonb`),
    currentTherapy: boolean('current_therapy').notNull().default(false),
    relationshipStatus: varchar('relationship_status', { length: VARCHAR_LENGTH }),
    primaryStressors: jsonb('primary_stressors').$type<string[]>().default(sql`'[]'::jsonb`),
    sleepHabits: varchar('sleep_habits', { length: VARCHAR_LENGTH }),
    dietaryPreferences: varchar('dietary_preferences', { length: VARCHAR_LENGTH }),
    isDeleted: boolean('is_deleted').notNull().default(false),
    language: varchar('language', { length: 10 }).notNull().default('en'),

    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
  },
  table => [
    pgPolicy('users_manage_own_profile', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type UserProfile = InferSelectModel<typeof userProfiles>
export type NewUserProfile = typeof userProfiles.$inferInsert

// Medical Reports & Scans table
export const medicalReports = pgTable(
  'medical_reports',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    reportType: varchar('report_type', { length: VARCHAR_LENGTH }).notNull(),
    fileUrl: text('file_url').notNull(),
    fileType: varchar('file_type', { length: VARCHAR_LENGTH }).notNull(),
    notes: text('notes'),
    analysisResult: text('analysis_result'),
    isDeleted: boolean('is_deleted').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
  },
  table => [
    index('medical_reports_user_id_idx').on(table.userId),
    
    pgPolicy('users_manage_own_medical_reports', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type MedicalReport = InferSelectModel<typeof medicalReports>
export type NewMedicalReport = typeof medicalReports.$inferInsert

// Personality Profiles table
export const personalityProfiles = pgTable(
  'personality_profiles',
  {
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    strengths: text('strengths'),
    weaknesses: text('weaknesses'),
    secretPowers: text('secret_powers'),
    notes: text('notes'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
  },
  table => [
    pgPolicy('users_manage_own_personality', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type PersonalityProfile = InferSelectModel<typeof personalityProfiles>
export type NewPersonalityProfile = typeof personalityProfiles.$inferInsert

// Doctors table
export const doctors = pgTable(
  'doctors',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    name: varchar('name', { length: VARCHAR_LENGTH }).notNull(),
    specialty: varchar('specialty', { length: VARCHAR_LENGTH }).notNull(),
    clinicName: varchar('clinic_name', { length: VARCHAR_LENGTH }),
    city: varchar('city', { length: VARCHAR_LENGTH }).notNull(),
    country: varchar('country', { length: VARCHAR_LENGTH }).notNull(),
    address: text('address'),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    contactNumber: varchar('contact_number', { length: VARCHAR_LENGTH }),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('doctors_location_idx').on(table.latitude, table.longitude),
    index('doctors_city_country_idx').on(table.city, table.country),

    pgPolicy('anyone_can_read_doctors', {
      as: 'permissive',
      for: 'select',
      to: 'public',
      using: sql`true`
    })
  ]
).enableRLS()

export type Doctor = InferSelectModel<typeof doctors>
export type NewDoctor = typeof doctors.$inferInsert

// User Sessions table - Track user login sessions
export const userSessions = pgTable(
  'user_sessions',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ipAddress: varchar('ip_address', { length: 45 }), // IPv6 max length
    userAgent: text('user_agent'),
    deviceType: varchar('device_type', { length: 50 }), // mobile, desktop, tablet
    browser: varchar('browser', { length: 100 }),
    os: varchar('os', { length: 100 }),
    country: varchar('country', { length: 100 }),
    city: varchar('city', { length: 100 }),
    loginAt: timestamp('login_at').notNull().defaultNow(),
    logoutAt: timestamp('logout_at'),
    isActive: boolean('is_active').notNull().default(true),
    lastActivityAt: timestamp('last_activity_at').notNull().defaultNow()
  },
  table => [
    index('user_sessions_user_id_idx').on(table.userId),
    index('user_sessions_login_at_idx').on(table.loginAt.desc()),
    index('user_sessions_is_active_idx').on(table.isActive),
    
    pgPolicy('users_manage_own_sessions', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type UserSession = InferSelectModel<typeof userSessions>

// User Devices table - Track unique devices
export const userDevices = pgTable(
  'user_devices',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    deviceFingerprint: varchar('device_fingerprint', { length: 255 }).notNull(),
    deviceName: varchar('device_name', { length: 255 }),
    deviceType: varchar('device_type', { length: 50 }),
    browser: varchar('browser', { length: 100 }),
    os: varchar('os', { length: 100 }),
    lastIpAddress: varchar('last_ip_address', { length: 45 }),
    isTrusted: boolean('is_trusted').notNull().default(false),
    firstSeenAt: timestamp('first_seen_at').notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at').notNull().defaultNow()
  },
  table => [
    index('user_devices_user_id_idx').on(table.userId),
    index('user_devices_fingerprint_idx').on(table.deviceFingerprint),
    
    pgPolicy('users_manage_own_devices', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type UserDevice = InferSelectModel<typeof userDevices>

// IP Address Log table - Track all IP addresses used
export const ipAddressLogs = pgTable(
  'ip_address_logs',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ipAddress: varchar('ip_address', { length: 45 }).notNull(),
    country: varchar('country', { length: 100 }),
    city: varchar('city', { length: 100 }),
    region: varchar('region', { length: 100 }),
    timezone: varchar('timezone', { length: 100 }),
    isp: varchar('isp', { length: 255 }),
    isVpn: boolean('is_vpn').default(false),
    isProxy: boolean('is_proxy').default(false),
    isTor: boolean('is_tor').default(false),
    riskScore: integer('risk_score').default(0), // 0-100
    firstSeenAt: timestamp('first_seen_at').notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at').notNull().defaultNow(),
    accessCount: integer('access_count').notNull().default(1)
  },
  table => [
    index('ip_address_logs_user_id_idx').on(table.userId),
    index('ip_address_logs_ip_address_idx').on(table.ipAddress),
    index('ip_address_logs_risk_score_idx').on(table.riskScore),
    
    pgPolicy('users_view_own_ip_logs', {
      as: 'permissive',
      for: 'select',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type IpAddressLog = InferSelectModel<typeof ipAddressLogs>

// User Activity Log table - Track user actions
export const userActivityLogs = pgTable(
  'user_activity_logs',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sessionId: varchar('session_id', { length: ID_LENGTH })
      .references(() => userSessions.id, { onDelete: 'set null' }),
    action: varchar('action', { length: 100 }).notNull(), // login, logout, chat_created, etc
    resource: varchar('resource', { length: 100 }), // chat, message, profile, etc
    resourceId: varchar('resource_id', { length: ID_LENGTH }),
    metadata: jsonb('metadata').$type<Record<string, any>>(),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('user_activity_logs_user_id_idx').on(table.userId),
    index('user_activity_logs_session_id_idx').on(table.sessionId),
    index('user_activity_logs_action_idx').on(table.action),
    index('user_activity_logs_created_at_idx').on(table.createdAt.desc()),
    
    pgPolicy('users_view_own_activity', {
      as: 'permissive',
      for: 'select',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type UserActivityLog = InferSelectModel<typeof userActivityLogs>

// Mood Entries table
export const moodEntries = pgTable(
  'mood_entries',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    moodScore: integer('mood_score').notNull(),
    emotionTags: jsonb('emotion_tags').$type<string[]>().default(sql`'[]'::jsonb`),
    energyLevel: integer('energy_level').notNull(),
    notes: text('notes'),
    triggers: jsonb('triggers').$type<string[]>().default(sql`'[]'::jsonb`),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('mood_entries_user_id_idx').on(table.userId),
    index('mood_entries_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_mood_entries', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type MoodEntry = InferSelectModel<typeof moodEntries>

// Sleep Entries table
export const sleepEntries = pgTable(
  'sleep_entries',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    durationHours: doublePrecision('duration_hours').notNull(),
    qualityRating: integer('quality_rating').notNull(),
    disturbances: jsonb('disturbances').$type<string[]>().default(sql`'[]'::jsonb`),
    bedtime: timestamp('bedtime'),
    wakeTime: timestamp('wake_time'),
    dreams: text('dreams'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('sleep_entries_user_id_idx').on(table.userId),
    index('sleep_entries_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_sleep_entries', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type SleepEntry = InferSelectModel<typeof sleepEntries>

// Activity Entries table
export const activityEntries = pgTable(
  'activity_entries',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    activityType: varchar('activity_type', { length: VARCHAR_LENGTH }).notNull(),
    durationMinutes: integer('duration_minutes').notNull(),
    intensityLevel: integer('intensity_level').notNull(),
    moodBefore: integer('mood_before'),
    moodAfter: integer('mood_after'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('activity_entries_user_id_idx').on(table.userId),
    index('activity_entries_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_activity_entries', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type ActivityEntry = InferSelectModel<typeof activityEntries>

// Nutrition Entries table
export const nutritionEntries = pgTable(
  'nutrition_entries',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    foodName: text('food_name').notNull(),
    caloriesKcal: doublePrecision('calories_kcal').notNull(),
    proteinGrams: doublePrecision('protein_grams').default(0),
    carbsGrams: doublePrecision('carbs_grams').default(0),
    fatsGrams: doublePrecision('fats_grams').default(0),
    sugarGrams: doublePrecision('sugar_grams').default(0),
    sodiumMg: doublePrecision('sodium_mg').default(0),
    barcode: varchar('barcode', { length: VARCHAR_LENGTH }),
    fdcId: varchar('fdc_id', { length: VARCHAR_LENGTH }),
    mealQuality: integer('meal_quality'),
    hydrationLiters: doublePrecision('hydration_liters').default(0),
    caffeineIntakeMg: integer('caffeine_intake_mg').default(0),
    alcoholIntakeUnits: doublePrecision('alcohol_intake_units').default(0),
    source: varchar('source', { length: VARCHAR_LENGTH }).default('manual'),
    notes: text('notes'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('nutrition_entries_user_id_idx').on(table.userId),
    index('nutrition_entries_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_nutrition_entries', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type NutritionEntry = InferSelectModel<typeof nutritionEntries>

// Social Entries table
export const socialEntries = pgTable(
  'social_entries',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    interactionCount: integer('interaction_count').notNull(),
    isolationScore: integer('isolation_score').notNull(),
    relationshipQuality: integer('relationship_quality').notNull(),
    eventType: varchar('event_type', { length: VARCHAR_LENGTH }),
    notes: text('notes'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('social_entries_user_id_idx').on(table.userId),
    index('social_entries_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_social_entries', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type SocialEntry = InferSelectModel<typeof socialEntries>

// Stress Events table
export const stressEvents = pgTable(
  'stress_events',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    stressorType: varchar('stressor_type', { length: VARCHAR_LENGTH }).notNull(),
    severity: integer('severity').notNull(),
    copingResponse: text('coping_response'),
    outcome: varchar('outcome', { length: VARCHAR_LENGTH }),
    notes: text('notes'),
    durationMinutes: integer('duration_minutes'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('stress_events_user_id_idx').on(table.userId),
    index('stress_events_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_stress_events', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type StressEvent = InferSelectModel<typeof stressEvents>

// Environment Entries table
export const environmentEntries = pgTable(
  'environment_entries',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    weatherCondition: varchar('weather_condition', { length: VARCHAR_LENGTH }),
    tempCelsius: doublePrecision('temp_celsius'),
    humidityPercent: doublePrecision('humidity_percent'),
    uvIndex: doublePrecision('uv_index'),
    airQualityPm25: doublePrecision('air_quality_pm25'),
    noiseLevel: integer('noise_level'),
    locationCity: varchar('location_city', { length: VARCHAR_LENGTH }),
    lightExposureHours: doublePrecision('light_exposure_hours'),
    seasonalNotes: text('seasonal_notes'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('environment_entries_user_id_idx').on(table.userId),
    index('environment_entries_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_environment_entries', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type EnvironmentEntry = InferSelectModel<typeof environmentEntries>

// Substance Entries table
export const substanceEntries = pgTable(
  'substance_entries',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    substanceType: varchar('substance_type', { length: VARCHAR_LENGTH }),
    amount: varchar('amount', { length: VARCHAR_LENGTH }),
    frequency: varchar('frequency', { length: VARCHAR_LENGTH }),
    medicationAdherence: boolean('medication_adherence').default(true),
    withdrawalSymptoms: jsonb('withdrawal_symptoms').$type<string[]>().default(sql`'[]'::jsonb`),
    notes: text('notes'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('substance_entries_user_id_idx').on(table.userId),
    index('substance_entries_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_substance_entries', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type SubstanceEntry = InferSelectModel<typeof substanceEntries>

// Thought Records table
export const thoughtRecords = pgTable(
  'thought_records',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    situation: text('situation').notNull(),
    automaticThought: text('automatic_thought').notNull(),
    emotion: text('emotion').notNull(),
    emotionIntensity: integer('emotion_intensity').notNull(),
    cognitiveDistortion: varchar('cognitive_distortion', { length: VARCHAR_LENGTH }),
    rationalResponse: text('rational_response').notNull(),
    newEmotionIntensity: integer('new_emotion_intensity').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('thought_records_user_id_idx').on(table.userId),
    index('thought_records_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_thought_records', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type ThoughtRecord = InferSelectModel<typeof thoughtRecords>

// Therapy Goals table
export const therapyGoals = pgTable(
  'therapy_goals',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: VARCHAR_LENGTH }).notNull(),
    description: text('description'),
    category: varchar('category', { length: VARCHAR_LENGTH }),
    targetDate: timestamp('target_date'),
    status: varchar('status', { length: VARCHAR_LENGTH, enum: ['pending', 'in-progress', 'completed', 'failed'] }).default('pending'),
    progressPercent: integer('progress_percent').default(0),
    milestones: jsonb('milestones').$type<{ id: string; text: string; completed: boolean }[]>().default(sql`'[]'::jsonb`),
    streakDays: integer('streak_days').default(0),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
  },
  table => [
    index('therapy_goals_user_id_idx').on(table.userId),
    
    pgPolicy('users_manage_own_goals', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type TherapyGoal = InferSelectModel<typeof therapyGoals>

// Clinical Assessments table
export const clinicalAssessments = pgTable(
  'clinical_assessments',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    assessmentType: varchar('assessment_type', { length: VARCHAR_LENGTH, enum: ['PHQ9', 'GAD7', 'DASS21'] }).notNull(),
    responses: jsonb('responses').$type<{ questionId: string; score: number }[]>().notNull(),
    totalScore: integer('total_score').notNull(),
    severityLevel: varchar('severity_level', { length: VARCHAR_LENGTH }).notNull(),
    subscaleScores: jsonb('subscale_scores').$type<Record<string, number>>(),
    administeredAt: timestamp('administered_at').notNull().defaultNow(),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('clinical_assessments_user_id_idx').on(table.userId),
    index('clinical_assessments_type_idx').on(table.assessmentType),
    
    pgPolicy('users_manage_own_clinical_assessments', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type ClinicalAssessment = InferSelectModel<typeof clinicalAssessments>

// Personality Assessments table
export const personalityAssessments = pgTable(
  'personality_assessments',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    assessmentType: varchar('assessment_type', { length: VARCHAR_LENGTH, enum: ['BIG_FIVE', 'MBTI', 'ATTACHMENT', 'DARK_TRIAD', 'EQ', 'COPING_STYLE', 'PERSONALITY_DISORDER'] }).notNull(),
    responses: jsonb('responses').$type<Record<string, any>>().notNull(),
    dimensionScores: jsonb('dimension_scores').$type<Record<string, number>>().notNull(),
    resultSummary: text('result_summary'),
    administeredAt: timestamp('administered_at').notNull().defaultNow(),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('personality_assessments_user_id_idx').on(table.userId),
    index('personality_assessments_type_idx').on(table.assessmentType),
    
    pgPolicy('users_manage_own_personality_assessments', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type PersonalityAssessment = InferSelectModel<typeof personalityAssessments>

// Composite Mental Health Scores table
export const mentalHealthScores = pgTable(
  'mental_health_scores',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull().defaultNow(),
    compositeScore: integer('composite_score').notNull(),
    depressionScore: integer('depression_score'),
    anxietyScore: integer('anxiety_score'),
    stressScore: integer('stress_score'),
    moodTrendScore: integer('mood_trend_score'),
    sleepScore: integer('sleep_score'),
    socialScore: integer('social_score'),
    activityScore: integer('activity_score'),
    copingScore: integer('coping_score'),
    riskLevel: varchar('risk_level', { length: VARCHAR_LENGTH, enum: ['low', 'moderate', 'high', 'critical'] }).notNull(),
    contributingFactors: jsonb('contributing_factors').$type<string[]>().default(sql`'[]'::jsonb`),
    aiAnalysis: text('ai_analysis'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('mental_health_scores_user_id_idx').on(table.userId),
    index('mental_health_scores_date_idx').on(table.date),
    
    pgPolicy('users_manage_own_mhs', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type MentalHealthScore = InferSelectModel<typeof mentalHealthScores>

// Drug Interactions table
export const drugInteractions = pgTable(
  'drug_interactions',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    drugA: varchar('drug_a', { length: VARCHAR_LENGTH }).notNull(),
    drugB: varchar('drug_b', { length: VARCHAR_LENGTH }).notNull(),
    severityLevel: varchar('severity_level', { length: VARCHAR_LENGTH, enum: ['minor', 'moderate', 'major', 'contraindicated'] }).notNull(),
    mechanism: text('mechanism'),
    clinicalEffect: text('clinical_effect'),
    managementAdvice: text('management_advice'),
    sources: jsonb('sources').$type<{ name: string; url: string }[]>().default(sql`'[]'::jsonb`),
    lastVerifiedAt: timestamp('last_verified_at').notNull().defaultNow(),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('drug_interactions_pair_idx').on(table.drugA, table.drugB),
    
    pgPolicy('anyone_can_read_interactions', {
      as: 'permissive',
      for: 'select',
      to: 'public',
      using: sql`true`
    })
  ]
).enableRLS()

export type DrugInteraction = InferSelectModel<typeof drugInteractions>

// User Medications table
export const userMedications = pgTable(
  'user_medications',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    medicationName: varchar('medication_name', { length: VARCHAR_LENGTH }).notNull(),
    rxcui: varchar('rxcui', { length: VARCHAR_LENGTH }),
    fdaNdc: varchar('fda_ndc', { length: VARCHAR_LENGTH }),
    dosage: varchar('dosage', { length: VARCHAR_LENGTH }),
    frequency: varchar('frequency', { length: VARCHAR_LENGTH }),
    prescribedFor: varchar('prescribed_for', { length: VARCHAR_LENGTH }),
    startDate: timestamp('start_date'),
    endDate: timestamp('end_date'),
    isActive: boolean('is_active').notNull().default(true),
    sideEffects: jsonb('side_effects').$type<string[]>().default(sql`'[]'::jsonb`),
    notes: text('notes'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
  },
  table => [
    index('user_medications_user_id_idx').on(table.userId),
    
    pgPolicy('users_manage_own_medications', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type UserMedication = InferSelectModel<typeof userMedications>

// Preventive Recommendations table
export const preventiveRecommendations = pgTable(
  'preventive_recommendations',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    age: integer('age').notNull(),
    sex: varchar('sex', { length: VARCHAR_LENGTH }).notNull(),
    recommendationId: varchar('recommendation_id', { length: VARCHAR_LENGTH }).notNull(),
    title: text('title').notNull(),
    shortDescription: text('short_description'),
    url: text('url'),
    category: varchar('category', { length: VARCHAR_LENGTH }),
    lastUpdated: timestamp('last_updated'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('preventive_recommendations_user_id_idx').on(table.userId),
    
    pgPolicy('users_manage_own_recommendations', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type PreventiveRecommendation = InferSelectModel<typeof preventiveRecommendations>

// Local Facilities table
export const localFacilities = pgTable(
  'local_facilities',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    zipCode: varchar('zip_code', { length: 20 }).notNull(),
    facilityName: varchar('facility_name', { length: VARCHAR_LENGTH }).notNull(),
    serviceType: varchar('service_type', { length: VARCHAR_LENGTH }),
    address: text('address'),
    phone: varchar('phone', { length: 50 }),
    distanceMiles: doublePrecision('distance_miles'),
    locationCoordinates: jsonb('location_coordinates').$type<{ lat: number; lng: number }>(),
    lastCheckedAt: timestamp('last_checked_at').notNull().defaultNow()
  },
  table => [
    index('local_facilities_user_id_idx').on(table.userId),
    
    pgPolicy('users_manage_own_facilities', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type LocalFacility = InferSelectModel<typeof localFacilities>

// ─────────────────────────────────────────────────────────────────────────────
// Long-Term Memory System (Chat Mode — Phase 3 & 4)
// ─────────────────────────────────────────────────────────────────────────────

// User Memories table — persistent facts the AI recalls across sessions
export const userMemories = pgTable(
  'user_memories',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    // Memory type for categorization and retrieval
    memoryType: varchar('memory_type', {
      length: VARCHAR_LENGTH,
      enum: ['fact', 'goal', 'preference', 'interest', 'event', 'recommendation', 'communication_style', 'progress']
    })
      .notNull()
      .default('fact'),
    // The actual memory content
    content: text('content').notNull(),
    // Optional structured data for complex memories
    metadata: jsonb('metadata').$type<Record<string, any>>(),
    // Importance score for retrieval ranking (0-10)
    importanceScore: integer('importance_score').notNull().default(5),
    // Source of this memory
    sourceType: varchar('source_type', {
      length: VARCHAR_LENGTH,
      enum: ['chat', 'profile', 'assessment', 'manual', 'ai_extracted']
    })
      .notNull()
      .default('chat'),
    // Which chat created this memory
    sourceChatId: varchar('source_chat_id', { length: ID_LENGTH }).references(
      () => chats.id,
      { onDelete: 'set null' }
    ),
    // Last time this memory was used/retrieved
    lastAccessedAt: timestamp('last_accessed_at').defaultNow(),
    // Whether this memory is still valid/active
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
).enableRLS()

export type UserMemory = InferSelectModel<typeof userMemories>
export type NewUserMemory = typeof userMemories.$inferInsert

// Session Summaries table — AI-generated summaries of completed chat sessions
export const sessionSummaries = pgTable(
  'session_summaries',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    chatId: varchar('chat_id', { length: ID_LENGTH })
      .notNull()
      .references(() => chats.id, { onDelete: 'cascade' }),
    // AI-generated concise summary of the session
    summary: text('summary').notNull(),
    // Key topics discussed
    topics: jsonb('topics').$type<string[]>().default(sql`'[]'::jsonb`),
    // Emotional tone of the session
    emotionalTone: varchar('emotional_tone', {
      length: VARCHAR_LENGTH,
      enum: ['positive', 'neutral', 'negative', 'mixed', 'crisis']
    }),
    // Action items or recommendations from this session
    actionItems: jsonb('action_items').$type<{ text: string; completed: boolean }[]>().default(sql`'[]'::jsonb`),
    // Goals mentioned or updated
    goalsReferenced: jsonb('goals_referenced').$type<string[]>().default(sql`'[]'::jsonb`),
    // Memories extracted from this session
    memoriesExtracted: integer('memories_extracted').default(0),
    // Chat mode used
    chatMode: varchar('chat_mode', {
      length: VARCHAR_LENGTH,
      enum: ['quick', 'adaptive', 'chat']
    }).default('chat'),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('session_summaries_user_id_idx').on(table.userId),
    index('session_summaries_chat_id_idx').on(table.chatId),
    index('session_summaries_created_at_idx').on(table.createdAt.desc()),

    pgPolicy('users_manage_own_summaries', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type SessionSummary = InferSelectModel<typeof sessionSummaries>
export type NewSessionSummary = typeof sessionSummaries.$inferInsert

// Follow-Up Tasks table — action items tracked across sessions
export const followUpTasks = pgTable(
  'follow_up_tasks',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    // Which session created this task
    sourceSummaryId: varchar('source_summary_id', { length: ID_LENGTH }).references(
      () => sessionSummaries.id,
      { onDelete: 'set null' }
    ),
    // Which goal this task is linked to (optional)
    goalId: varchar('goal_id', { length: ID_LENGTH }).references(
      () => therapyGoals.id,
      { onDelete: 'set null' }
    ),
    // Task description
    taskText: text('task_text').notNull(),
    // AI follow-up prompt to ask the user in future sessions
    followUpPrompt: text('follow_up_prompt'),
    // Task category
    category: varchar('category', {
      length: VARCHAR_LENGTH,
      enum: ['action', 'reflection', 'habit', 'check_in', 'goal_progress']
    }).default('action'),
    // Current status
    status: varchar('status', {
      length: VARCHAR_LENGTH,
      enum: ['pending', 'in_progress', 'completed', 'skipped', 'overdue']
    })
      .notNull()
      .default('pending'),
    // When to follow up
    dueDate: timestamp('due_date'),
    // When user completed it
    completedAt: timestamp('completed_at'),
    // User's response/notes when they checked in
    completionNotes: text('completion_notes'),
    // Priority level
    priority: integer('priority').notNull().default(5),
    // Was the AI already asked about this in a follow-up session?
    followedUpAt: timestamp('followed_up_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
  },
  table => [
    index('follow_up_tasks_user_id_idx').on(table.userId),
    index('follow_up_tasks_status_idx').on(table.status),
    index('follow_up_tasks_due_date_idx').on(table.dueDate),
    index('follow_up_tasks_priority_idx').on(table.priority),

    pgPolicy('users_manage_own_follow_up_tasks', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type FollowUpTask = InferSelectModel<typeof followUpTasks>
export type NewFollowUpTask = typeof followUpTasks.$inferInsert

// Chat Mode Sessions table — Chat Mode specific session configuration
export const chatModeSessions = pgTable(
  'chat_mode_sessions',
  {
    id: varchar('id', { length: ID_LENGTH })
      .primaryKey()
      .$defaultFn(() => generateId()),
    userId: varchar('user_id', { length: USER_ID_LENGTH })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    chatId: varchar('chat_id', { length: ID_LENGTH })
      .notNull()
      .references(() => chats.id, { onDelete: 'cascade' }),
    // Which Ollama model was used for this session
    modelUsed: varchar('model_used', { length: VARCHAR_LENGTH }),
    // Memories that were injected into the system prompt for this session
    injectedMemoryIds: jsonb('injected_memory_ids').$type<string[]>().default(sql`'[]'::jsonb`),
    // Number of memories injected
    memoriesInjectedCount: integer('memories_injected_count').default(0),
    // Pending follow-up tasks that were surfaced to AI
    pendingFollowUpsCount: integer('pending_follow_ups_count').default(0),
    // Session metadata
    sessionStartedAt: timestamp('session_started_at').notNull().defaultNow(),
    sessionEndedAt: timestamp('session_ended_at'),
    // Total messages in session
    messageCount: integer('message_count').default(0),
    // Was a summary generated?
    summaryGenerated: boolean('summary_generated').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow()
  },
  table => [
    index('chat_mode_sessions_user_id_idx').on(table.userId),
    index('chat_mode_sessions_chat_id_idx').on(table.chatId),
    index('chat_mode_sessions_started_at_idx').on(table.sessionStartedAt.desc()),

    pgPolicy('users_manage_own_chat_mode_sessions', {
      as: 'permissive',
      for: 'all',
      to: 'public',
      using: sql`user_id = current_setting('app.current_user_id', true)`,
      withCheck: sql`user_id = current_setting('app.current_user_id', true)`
    })
  ]
).enableRLS()

export type ChatModeSession = InferSelectModel<typeof chatModeSessions>
export type NewChatModeSession = typeof chatModeSessions.$inferInsert

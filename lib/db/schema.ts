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
      .default('private')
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

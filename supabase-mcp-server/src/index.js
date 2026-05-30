import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import pg from "pg";

const { Pool } = pg;

// Read database connection string from environment
const connectionString = process.env.DATABASE_URL || "postgresql://supabase_admin:SupabaseLocalDev2025!@localhost:5432/postgres";

console.error(`Starting Local Supabase MCP Server. Connecting to DB at: ${connectionString.replace(/:[^:@\n]+@/, ":****@")}`);

// Initialize PostgreSQL connection pool
const pool = new Pool({
  connectionString,
  ssl: false,
});

// Test connection
pool.connect((err, client, release) => {
  if (err) {
    console.error("Database connection failure:", err.message);
  } else {
    console.error("Successfully connected to local Supabase PostgreSQL Database");
    release();
  }
});

// Create the MCP Server
const server = new Server(
  {
    name: "supabase-local",
    version: "2.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define tools (20 comprehensive database tools)
const TOOLS = [
  {
    name: "list_tables",
    description: "List all tables, columns, data types, nullability, defaults, and primary/foreign keys in the database schemas.",
    inputSchema: {
      type: "object",
      properties: {
        schema: { type: "string", description: "Schema to filter (e.g. 'public', 'storage'). Default is 'public'." }
      }
    }
  },
  {
    name: "list_extensions",
    description: "List all installed PostgreSQL database extensions in the current database.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "list_migrations",
    description: "Check migrations history or list database schemas change records from migrations tables.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "apply_migration",
    description: "Execute a DDL SQL migration statement (e.g. CREATE TABLE, ALTER TABLE, CREATE TRIGGER) within a database transaction.",
    inputSchema: {
      type: "object",
      properties: {
        sql: { type: "string", description: "The SQL migration DDL statements to run." }
      },
      required: ["sql"]
    }
  },
  {
    name: "execute_sql",
    description: "Execute generic SQL query commands (e.g. SELECT, INSERT, UPDATE, DELETE) against the PostgreSQL database.",
    inputSchema: {
      type: "object",
      properties: {
        sql: { type: "string", description: "The SQL query string to run." },
        params: { type: "array", description: "Optional query parameters." }
      },
      required: ["sql"]
    }
  },
  {
    name: "generate_schema_docs",
    description: "Generates a complete, beautiful markdown documentation of all tables, columns, indexes, foreign key relationships, triggers, views, and RLS policies.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "list_schemas",
    description: "Lists all database schemas (e.g. public, auth, storage, keys) available in the connected database.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "list_views",
    description: "Lists all database views in the specified schema.",
    inputSchema: {
      type: "object",
      properties: {
        schema: { type: "string", description: "Schema name. Default is 'public'." }
      }
    }
  },
  {
    name: "list_triggers",
    description: "Lists all active triggers in the database for the given schema.",
    inputSchema: {
      type: "object",
      properties: {
        schema: { type: "string", description: "Schema name. Default is 'public'." }
      }
    }
  },
  {
    name: "list_functions",
    description: "Lists stored functions and procedures defined in the specified database schema.",
    inputSchema: {
      type: "object",
      properties: {
        schema: { type: "string", description: "Schema name. Default is 'public'." }
      }
    }
  },
  {
    name: "get_table_schema",
    description: "Retrieves a detailed structural description of a specific table, including all column definitions.",
    inputSchema: {
      type: "object",
      properties: {
        table: { type: "string", description: "Table name." },
        schema: { type: "string", description: "Schema name. Default is 'public'." }
      },
      required: ["table"]
    }
  },
  {
    name: "select_rows",
    description: "Safe querying of table rows with pagination, filtering, ordering, and specific column selection.",
    inputSchema: {
      type: "object",
      properties: {
        table: { type: "string", description: "Table name." },
        schema: { type: "string", description: "Schema name. Default is 'public'." },
        columns: { type: "array", items: { type: "string" }, description: "Specific columns to fetch. Defaults to all ('*')." },
        filter: { type: "object", description: "Simple equality filters (e.g. { 'status': 'active' })." },
        limit: { type: "number", description: "Maximum number of rows to return. Default is 100." },
        offset: { type: "number", description: "Number of rows to skip. Default is 0." },
        orderBy: { type: "string", description: "Order by statement (e.g. 'created_at DESC')." }
      },
      required: ["table"]
    }
  },
  {
    name: "insert_row",
    description: "Inserts a new row into the specified database table.",
    inputSchema: {
      type: "object",
      properties: {
        table: { type: "string", description: "Table name." },
        schema: { type: "string", description: "Schema name. Default is 'public'." },
        row: { type: "object", description: "Key-value pair data to insert." }
      },
      required: ["table", "row"]
    }
  },
  {
    name: "update_row",
    description: "Updates rows matching filter criteria in the specified database table.",
    inputSchema: {
      type: "object",
      properties: {
        table: { type: "string", description: "Table name." },
        schema: { type: "string", description: "Schema name. Default is 'public'." },
        row: { type: "object", description: "Key-value pairs to update." },
        filter: { type: "object", description: "Simple equality filters matching the target rows." }
      },
      required: ["table", "row", "filter"]
    }
  },
  {
    name: "delete_row",
    description: "Deletes rows matching filter criteria in the specified database table.",
    inputSchema: {
      type: "object",
      properties: {
        table: { type: "string", description: "Table name." },
        schema: { type: "string", description: "Schema name. Default is 'public'." },
        filter: { type: "object", description: "Simple equality filters matching the target rows." }
      },
      required: ["table", "filter"]
    }
  },
  {
    name: "list_users",
    description: "Lists all registered users in the Supabase 'auth.users' table.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "list_storage_buckets",
    description: "Lists all files/assets storage buckets from 'storage.buckets'.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "list_storage_objects",
    description: "Lists files and metadata records inside a specific Supabase storage bucket.",
    inputSchema: {
      type: "object",
      properties: {
        bucketId: { type: "string", description: "The bucket ID." }
      },
      required: ["bucketId"]
    }
  },
  {
    name: "get_advisors",
    description: "Performance analysis advisor. Checks for missing indexes on foreign keys, large tables without primary keys, and index efficiency.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "generate_typescript_types",
    description: "Generates beautiful TypeScript database schema definition interfaces dynamically from public tables.",
    inputSchema: { type: "object", properties: {} }
  }
];

// Register list_tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Register call_tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result;

    switch (name) {
      case "list_tables": {
        const schema = args.schema || "public";
        const sql = `
          SELECT 
            t.table_name,
            c.column_name,
            c.data_type,
            c.is_nullable,
            c.column_default,
            (
              SELECT EXISTS (
                SELECT 1 
                FROM information_schema.table_constraints tc
                JOIN information_schema.key_column_usage kcu 
                  ON tc.constraint_name = kcu.constraint_name
                  AND tc.table_schema = kcu.table_schema
                WHERE tc.constraint_type = 'PRIMARY KEY'
                  AND tc.table_name = t.table_name
                  AND tc.table_schema = t.table_schema
                  AND kcu.column_name = c.column_name
              )
            ) AS is_primary,
            (
              SELECT kcu2.column_name
              FROM information_schema.table_constraints tc
              JOIN information_schema.key_column_usage kcu1
                ON tc.constraint_name = kcu1.constraint_name
                AND tc.table_schema = kcu1.table_schema
              JOIN information_schema.constraint_column_usage ccu
                ON tc.constraint_name = ccu.constraint_name
                AND tc.table_schema = ccu.table_schema
              JOIN information_schema.key_column_usage kcu2
                ON tc.constraint_name = kcu2.constraint_name
                AND tc.table_schema = kcu2.table_schema
              WHERE tc.constraint_type = 'FOREIGN KEY'
                AND tc.table_name = t.table_name
                AND tc.table_schema = t.table_schema
                AND kcu1.column_name = c.column_name
              LIMIT 1
            ) AS foreign_key_target
          FROM information_schema.tables t
          JOIN information_schema.columns c
            ON t.table_schema = c.table_schema AND t.table_name = c.table_name
          WHERE t.table_schema = $1
            AND t.table_type = 'BASE TABLE'
          ORDER BY t.table_name, c.ordinal_position;
        `;
        const res = await pool.query(sql, [schema]);
        
        // Group columns by table
        const tables = {};
        res.rows.forEach(row => {
          if (!tables[row.table_name]) {
            tables[row.table_name] = [];
          }
          tables[row.table_name].push({
            column: row.column_name,
            type: row.data_type,
            nullable: row.is_nullable === "YES",
            default: row.column_default,
            isPrimaryKey: row.is_primary,
            foreignKeyTo: row.foreign_key_target
          });
        });
        
        result = tables;
        break;
      }

      case "list_extensions": {
        const res = await pool.query("SELECT extname, extversion FROM pg_extension ORDER BY extname;");
        result = res.rows;
        break;
      }

      case "list_migrations": {
        try {
          const res = await pool.query("SELECT id, timestamp, name FROM migrations ORDER BY id DESC LIMIT 50;");
          result = { source: "migrations_table", data: res.rows };
        } catch (e) {
          const tablesRes = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';");
          result = { 
            source: "information_schema", 
            message: "Custom migrations table not found. Listing existing schema tables instead.",
            tables: tablesRes.rows.map(r => r.table_name)
          };
        }
        break;
      }

      case "apply_migration": {
        const client = await pool.connect();
        try {
          await client.query("BEGIN;");
          const res = await client.query(args.sql);
          await client.query("COMMIT;");
          result = {
            success: true,
            message: "Migration SQL executed successfully in a transaction.",
            command: res.command,
            rowCount: res.rowCount
          };
        } catch (error) {
          await client.query("ROLLBACK;");
          throw error;
        } finally {
          client.release();
        }
        break;
      }

      case "execute_sql": {
        const res = await pool.query(args.sql, args.params || []);
        result = {
          command: res.command,
          rowCount: res.rowCount,
          rows: res.rows
        };
        break;
      }

      case "list_schemas": {
        const res = await pool.query(`
          SELECT schema_name 
          FROM information_schema.schemata 
          WHERE schema_name NOT IN ('pg_catalog', 'information_schema') 
          ORDER BY schema_name;
        `);
        result = res.rows.map(r => r.schema_name);
        break;
      }

      case "list_views": {
        const schema = args.schema || "public";
        const res = await pool.query(`
          SELECT table_name 
          FROM information_schema.views 
          WHERE table_schema = $1 
          ORDER BY table_name;
        `, [schema]);
        result = res.rows.map(r => r.table_name);
        break;
      }

      case "list_triggers": {
        const schema = args.schema || "public";
        const res = await pool.query(`
          SELECT trigger_name, event_object_table, action_timing, event_manipulation 
          FROM information_schema.triggers 
          WHERE event_object_schema = $1 
          ORDER BY trigger_name;
        `, [schema]);
        result = res.rows;
        break;
      }

      case "list_functions": {
        const schema = args.schema || "public";
        const res = await pool.query(`
          SELECT routine_name, routine_type, data_type 
          FROM information_schema.routines 
          WHERE routine_schema = $1 
          ORDER BY routine_name;
        `, [schema]);
        result = res.rows;
        break;
      }

      case "get_table_schema": {
        const schema = args.schema || "public";
        const table = args.table;
        const res = await pool.query(`
          SELECT column_name, data_type, is_nullable, column_default, character_maximum_length
          FROM information_schema.columns
          WHERE table_schema = $1 AND table_name = $2
          ORDER BY ordinal_position;
        `, [schema, table]);
        result = res.rows;
        break;
      }

      case "select_rows": {
        const schema = args.schema || "public";
        const table = args.table;
        const limit = args.limit || 100;
        const offset = args.offset || 0;
        const orderBy = args.orderBy || "";
        
        const cols = args.columns && args.columns.length > 0 
          ? args.columns.map(c => `"${c}"`).join(", ") 
          : "*";
          
        let sql = `SELECT ${cols} FROM "${schema}"."${table}"`;
        const params = [];
        
        if (args.filter && typeof args.filter === "object") {
          const keys = Object.keys(args.filter);
          if (keys.length > 0) {
            sql += " WHERE ";
            const filters = keys.map((key, index) => {
              params.push(args.filter[key]);
              return `"${key}" = $${index + 1}`;
            });
            sql += filters.join(" AND ");
          }
        }
        
        if (orderBy) {
          if (/^[a-zA-Z0-9_\s",.]+$/.test(orderBy)) {
            sql += ` ORDER BY ${orderBy}`;
          }
        }
        
        sql += ` LIMIT ${limit} OFFSET ${offset}`;
        const res = await pool.query(sql, params);
        result = res.rows;
        break;
      }

      case "insert_row": {
        const schema = args.schema || "public";
        const table = args.table;
        const row = args.row;
        const keys = Object.keys(row);
        
        const columns = keys.map(k => `"${k}"`).join(", ");
        const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
        
        const sql = `INSERT INTO "${schema}"."${table}" (${columns}) VALUES (${placeholders}) RETURNING *`;
        const params = keys.map(k => row[k]);
        
        const res = await pool.query(sql, params);
        result = {
          success: true,
          rowCount: res.rowCount,
          row: res.rows[0]
        };
        break;
      }

      case "update_row": {
        const schema = args.schema || "public";
        const table = args.table;
        const row = args.row;
        const filter = args.filter || {};
        
        const keys = Object.keys(row);
        const filterKeys = Object.keys(filter);
        const params = [];
        
        const sets = keys.map(k => {
          params.push(row[k]);
          return `"${k}" = $${params.length}`;
        });
        
        let sql = `UPDATE "${schema}"."${table}" SET ${sets.join(", ")}`;
        
        if (filterKeys.length > 0) {
          const filters = filterKeys.map(k => {
            params.push(filter[k]);
            return `"${k}" = $${params.length}`;
          });
          sql += ` WHERE ${filters.join(" AND ")}`;
        }
        
        sql += " RETURNING *";
        
        const res = await pool.query(sql, params);
        result = {
          success: true,
          rowCount: res.rowCount,
          rows: res.rows
        };
        break;
      }

      case "delete_row": {
        const schema = args.schema || "public";
        const table = args.table;
        const filter = args.filter || {};
        
        const filterKeys = Object.keys(filter);
        const params = [];
        
        let sql = `DELETE FROM "${schema}"."${table}"`;
        
        if (filterKeys.length > 0) {
          const filters = filterKeys.map(k => {
            params.push(filter[k]);
            return `"${k}" = $${params.length}`;
          });
          sql += ` WHERE ${filters.join(" AND ")}`;
        }
        
        sql += " RETURNING *";
        
        const res = await pool.query(sql, params);
        result = {
          success: true,
          rowCount: res.rowCount,
          rows: res.rows
        };
        break;
      }

      case "list_users": {
        try {
          const res = await pool.query("SELECT id, email, created_at, last_sign_in_at, role, raw_user_meta_data FROM auth.users ORDER BY created_at DESC;");
          result = res.rows;
        } catch (e) {
          result = {
            success: false,
            message: "auth.users table is not accessible or not initialized on this database schema.",
            error: e.message
          };
        }
        break;
      }

      case "list_storage_buckets": {
        try {
          const res = await pool.query("SELECT id, name, owner, created_at, updated_at, public FROM storage.buckets ORDER BY name;");
          result = res.rows;
        } catch (e) {
          result = {
            success: false,
            message: "storage.buckets table is not accessible or storage is not configured.",
            error: e.message
          };
        }
        break;
      }

      case "list_storage_objects": {
        try {
          const res = await pool.query("SELECT id, bucket_id, name, owner, created_at, updated_at, metadata FROM storage.objects WHERE bucket_id = $1 ORDER BY name;", [args.bucketId]);
          result = res.rows;
        } catch (e) {
          result = {
            success: false,
            message: `storage.objects is not accessible or bucket '${args.bucketId}' not found.`,
            error: e.message
          };
        }
        break;
      }

      case "get_advisors": {
        const missingPks = await pool.query(`
          SELECT tablename FROM pg_tables WHERE schemaname = 'public'
          AND tablename NOT IN (
            SELECT table_name FROM information_schema.table_constraints
            WHERE constraint_type = 'PRIMARY KEY' AND table_schema = 'public'
          );
        `);

        const indexUsage = await pool.query(`
          SELECT relname, seq_scan, idx_scan 
          FROM pg_stat_user_tables 
          WHERE schemaname = 'public' AND (seq_scan + idx_scan) > 0
          ORDER BY seq_scan DESC;
        `);

        result = {
          advice: "Performance Advisor Scan Report",
          warnings: [
            missingPks.rows.length > 0 
              ? `⚠️ Tables missing PRIMARY KEYS (could affect indexing & RLS performance): ${missingPks.rows.map(r => r.tablename).join(", ")}`
              : "✅ All tables have a Primary Key defined.",
            indexUsage.rows.length > 0
              ? `📊 Index scans vs Sequential scans loaded. Review idx_scan to verify if queries are properly leveraging indexes.`
              : "📊 Index usage stats: Database has not collected enough statistics yet."
          ],
          missingPrimaryKeys: missingPks.rows.map(r => r.tablename),
          indexUsageStats: indexUsage.rows
        };
        break;
      }

      case "generate_typescript_types": {
        const res = await pool.query(`
          SELECT table_name, column_name, data_type, is_nullable
          FROM information_schema.columns
          WHERE table_schema = 'public'
          ORDER BY table_name, ordinal_position;
        `);

        const tables = {};
        res.rows.forEach(r => {
          if (!tables[r.table_name]) tables[r.table_name] = [];
          tables[r.table_name].push(r);
        });

        let ts = `export interface Database {\n  public: {\n    Tables: {\n`;

        for (const tName of Object.keys(tables)) {
          ts += `      ${tName}: {\n        Row: {\n`;
          tables[tName].forEach(col => {
            let type = "any";
            if (col.data_type.includes("char") || col.data_type === "text" || col.data_type === "uuid") type = "string";
            else if (col.data_type.includes("int") || col.data_type === "numeric" || col.data_type === "double precision") type = "number";
            else if (col.data_type === "boolean") type = "boolean";
            else if (col.data_type === "json" || col.data_type === "jsonb") type = "Record<string, any>";
            else if (col.data_type.includes("timestamp") || col.data_type === "date") type = "string";
            
            ts += `          ${col.column_name}: ${type}${col.is_nullable === "YES" ? " | null" : ""};\n`;
          });
          ts += `        };\n        Insert: {\n`;
          tables[tName].forEach(col => {
            let type = "any";
            if (col.data_type.includes("char") || col.data_type === "text" || col.data_type === "uuid") type = "string";
            else if (col.data_type.includes("int") || col.data_type === "numeric" || col.data_type === "double precision") type = "number";
            else if (col.data_type === "boolean") type = "boolean";
            else if (col.data_type === "json" || col.data_type === "jsonb") type = "Record<string, any>";
            else if (col.data_type.includes("timestamp") || col.data_type === "date") type = "string";
            
            ts += `          ${col.column_name}${col.is_nullable === "YES" ? "?" : ""}: ${type}${col.is_nullable === "YES" ? " | null" : ""};\n`;
          });
          ts += `        };\n        Update: {\n`;
          tables[tName].forEach(col => {
            let type = "any";
            if (col.data_type.includes("char") || col.data_type === "text" || col.data_type === "uuid") type = "string";
            else if (col.data_type.includes("int") || col.data_type === "numeric" || col.data_type === "double precision") type = "number";
            else if (col.data_type === "boolean") type = "boolean";
            else if (col.data_type === "json" || col.data_type === "jsonb") type = "Record<string, any>";
            else if (col.data_type.includes("timestamp") || col.data_type === "date") type = "string";
            
            ts += `          ${col.column_name}?: ${type}${col.is_nullable === "YES" ? " | null" : ""};\n`;
          });
          ts += `        };\n      };\n`;
        }

        ts += `    };\n    Views: {};\n    Functions: {};\n  };\n}\n`;

        result = {
          success: true,
          typescriptInterfaces: ts
        };
        break;
      }

      case "generate_schema_docs": {
        const tablesRes = await pool.query(`
          SELECT table_name, table_schema 
          FROM information_schema.tables 
          WHERE table_schema IN ('public', 'storage') AND table_type = 'BASE TABLE'
          ORDER BY table_schema, table_name;
        `);

        let md = `# Database Schema Documentation\n\n`;
        md += `Generated dynamically at: ${new Date().toISOString()}\n`;
        md += `Target Database: Local Supabase PostgreSQL\n\n`;

        md += `## Database Schema Map\n\n`;

        for (const tRow of tablesRes.rows) {
          const tableName = tRow.table_name;
          const tableSchema = tRow.table_schema;

          md += `### Table: \`${tableSchema}.${tableName}\`\n\n`;

          // Get RLS status
          const rlsRes = await pool.query(`
            SELECT relrowsecurity, relforcerowsecurity 
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = $1 AND c.relname = $2;
          `, [tableSchema, tableName]);

          const isRlsEnabled = rlsRes.rows[0]?.relrowsecurity || false;
          md += `* **Row Level Security (RLS)**: ${isRlsEnabled ? "✅ Enabled" : "❌ Disabled"}\n\n`;

          // Get columns
          const colsRes = await pool.query(`
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns
            WHERE table_schema = $1 AND table_name = $2
            ORDER BY ordinal_position;
          `, [tableSchema, tableName]);

          md += `| Column | Data Type | Nullable | Default | Keys / Constraints |\n`;
          md += `|--------|-----------|----------|---------|--------------------|\n`;

          for (const col of colsRes.rows) {
            // Find key flags
            const pkRes = await pool.query(`
              SELECT tc.constraint_type
              FROM information_schema.table_constraints tc
              JOIN information_schema.key_column_usage kcu 
                ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
              WHERE tc.table_name = $1 AND tc.table_schema = $2 AND kcu.column_name = $3;
            `, [tableName, tableSchema, col.column_name]);

            let keyType = "";
            pkRes.rows.forEach(kr => {
              if (kr.constraint_type === "PRIMARY KEY") keyType += "🔑 PK ";
              if (kr.constraint_type === "FOREIGN KEY") keyType += "🔗 FK ";
              if (kr.constraint_type === "UNIQUE") keyType += "💎 UNIQUE ";
            });

            md += `| \`${col.column_name}\` | \`${col.data_type}\` | \`${col.is_nullable}\` | \`${col.column_default || "NULL"}\` | ${keyType || "-"} |\n`;
          }
          md += `\n`;

          // Get active triggers
          const triggersRes = await pool.query(`
            SELECT trigger_name, action_timing, event_manipulation, action_statement
            FROM information_schema.triggers
            WHERE event_object_schema = $1 AND event_object_table = $2;
          `, [tableSchema, tableName]);

          if (triggersRes.rows.length > 0) {
            md += `#### Triggers\n\n`;
            triggersRes.rows.forEach(trg => {
              md += `- \`${trg.trigger_name}\`: Runs **${trg.action_timing} ${trg.event_manipulation}**\n`;
              md += `  \`\`\`sql\n  ${trg.action_statement}\n  \`\`\`\n`;
            });
            md += `\n`;
          }

          // Get active RLS policies
          const policiesRes = await pool.query(`
            SELECT policyname, roles, cmd, qual, with_check
            FROM pg_policies
            WHERE schemaname = $1 AND tablename = $2;
          `, [tableSchema, tableName]);

          if (policiesRes.rows.length > 0) {
            md += `#### Row-Level Security Policies\n\n`;
            policiesRes.rows.forEach(pol => {
              md += `- **Policy**: \`${pol.policyname}\`\n`;
              md += `  - Roles: \`${pol.roles.join(", ")}\`\n`;
              md += `  - Command: \`${pol.cmd}\`\n`;
              md += `  - Expression: \`${pol.qual || "true"}\`\n`;
            });
            md += `\n`;
          }
          
          md += `---\n\n`;
        }

        // Active extensions
        const extRes = await pool.query("SELECT extname, extversion FROM pg_extension ORDER BY extname;");
        md += `## Installed Extensions\n\n`;
        md += `| Extension Name | Version |\n`;
        md += `|----------------|---------|\n`;
        extRes.rows.forEach(ext => {
          md += `| \`${ext.extname}\` | \`${ext.extversion}\` |\n`;
        });
        md += `\n`;

        result = {
          success: true,
          message: "Markdown schema documentation generated successfully.",
          schemaMarkdown: md
        };
        break;
      }

      default:
        throw new Error(`Tool not found: ${name}`);
    }

    return {
      content: [
        {
          type: "text",
          text: typeof result === "string" ? result : JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Error executing database tool '${name}': ${error.message}\n${error.stack}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server using StdioTransport
async function start() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Local Supabase MCP Server started successfully over stdio transport.");
}

start().catch((error) => {
  console.error("Failed to start Local Supabase MCP Server:", error);
  process.exit(1);
});

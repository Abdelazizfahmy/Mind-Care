import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import { existsSync } from "node:fs";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env.docker" });

const isDockerRuntime = existsSync("/.dockerenv");

const supabaseUrl =
  isDockerRuntime
    ? process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!
    : process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_INTERNAL_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

const server = new Server(
  {
    name: "mindcare-db-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_all_users",
        description: "Retrieve all users from the public.users table",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "update_user_role",
        description: "Update the role of a user",
        inputSchema: {
          type: "object",
          properties: {
            email: { type: "string" },
            role: { type: "string" },
          },
          required: ["email", "role"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "get_all_users") {
    const { data, error } = await supabase.from("users").select("*");
    if (error) throw new Error(error.message);
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }

  if (request.params.name === "update_user_role") {
    const { email, role } = request.params.arguments as any;
    const { data, error } = await supabase
      .from("users")
      .update({ role })
      .eq("email", email)
      .select();
    if (error) throw new Error(error.message);
    return {
      content: [{ type: "text", text: `Successfully updated user role: ${JSON.stringify(data)}` }],
    };
  }

  throw new Error("Tool not found");
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MindCare DB MCP Server running on stdio");
}

main().catch(console.error);

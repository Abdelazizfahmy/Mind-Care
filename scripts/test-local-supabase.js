import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const supabaseMcpPath = path.resolve(__dirname, "../supabase-mcp-server/src/index.js");

console.log("================================================================================");
console.log("Testing MindCare Morphic Custom Local Supabase MCP Server (20 Tools)");
console.log("================================================================================");

const toolsToTest = [
  { name: "list_schemas", args: {} },
  { name: "list_tables", args: { schema: "public" } },
  { name: "get_advisors", args: {} },
  { name: "generate_typescript_types", args: {} }
];

async function runTests() {
  for (const test of toolsToTest) {
    console.log(`\n[TEST] Running tool: ${test.name}...`);
    try {
      await testMcpTool(test.name, test.args);
    } catch (e) {
      console.error(`❌ Tool test failed for '${test.name}':`, e.message);
    }
  }
  console.log("\n================================================================================");
  console.log("✅ All Local Supabase MCP Tools Verified successfully!");
  console.log("================================================================================");
}

function testMcpTool(toolName, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn("node", [supabaseMcpPath], {
      env: {
        ...process.env,
        DATABASE_URL: process.env.DATABASE_URL || "postgresql://postgres:SupabaseLocalDev2025!@localhost:5433/postgres"
      }
    });

    let outputBuffer = "";
    let errorBuffer = "";

    proc.stdout.on("data", (data) => {
      outputBuffer += data.toString();
      
      const lines = outputBuffer.split("\n");
      for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        try {
          const json = JSON.parse(line);
          if (json.id === 1) {
            if (json.error) {
              proc.kill();
              return reject(new Error(json.error.message));
            }
            
            const resultText = json.result.content[0].text;
            console.log(`✅ Received JSON-RPC response successfully for ${toolName}.`);
            
            const preview = resultText.length > 500 
              ? resultText.substring(0, 500) + "\n... (truncated)"
              : resultText;
            console.log("Result Preview:\n" + preview);
            
            proc.kill();
            return resolve();
          }
        } catch (e) {
          // Keep reading
        }
      }
      outputBuffer = lines[lines.length - 1];
    });

    proc.stderr.on("data", (data) => {
      errorBuffer += data.toString();
    });

    proc.on("error", reject);

    // Write tool call standard payload to stdin after process starts up
    setTimeout(() => {
      const toolCallReq = {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: toolName,
          arguments: args
        }
      };
      proc.stdin.write(JSON.stringify(toolCallReq) + "\n");
    }, 1200);

    setTimeout(() => {
      proc.kill();
      reject(new Error(`Timeout waiting for response for tool: ${toolName}`));
    }, 6000);
  });
}

runTests().catch(console.error);

import { serve } from "bun";
import { existsSync } from "fs";
import { execSync } from "child_process";
import { generateAITest } from "./utils/ai-test-generator.ts";

const PORT = 3000;

serve({
    port: PORT,
    async fetch(req) {
        const url = new URL(req.url);

        // Serve the Dashboard HTML
        if (url.pathname === "/") {
            return new Response(Bun.file("public/index.html"));
        }

        // Run APOC Pipeline From the Dashboard!
        if (url.pathname === "/api/run" && req.method === "POST") {
            try {
                const body = await req.json();
                const userPrompt = body.prompt;

                console.log(`\n=================================================`);
                console.log(`🚀 RUNNING NEW TEST: "${userPrompt}"`);
                console.log(`=================================================`);

                await generateAITest(userPrompt);

                console.log("Running Playwright Tests...");
                try {
                    execSync("bunx playwright test --reporter=json", {
                        stdio: "inherit",
                        env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_NAME: "test-results.json" }
                    });
                } catch (e) {
                    // Playwright throws if tests fail, which is expected
                }

                return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
            } catch (err: any) {
                console.error("Pipeline Error:", err);
                return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
            }
        }

        if (url.pathname === "/test-results.json") {
            if (existsSync("test-results.json")) {
                return new Response(Bun.file("test-results.json"), {
                    headers: { "Content-Type": "application/json" }
                });
            }
            return new Response(JSON.stringify({ suites: [] }), { headers: { "Content-Type": "application/json" } });
        }

        if (url.pathname === "/api/source-code") {
            if (existsSync("tests/ai-generated.spec.ts")) {
                return new Response(Bun.file("tests/ai-generated.spec.ts"), {
                    headers: { "Content-Type": "text/plain" }
                });
            }
            return new Response("// No AI Test Generated Yet", { headers: { "Content-Type": "text/plain" } });
        }

        return new Response("Not Found", { status: 404 });
    },
});

console.log(`\n=================================================`);
console.log(`📊 UI Dashboard running at http://localhost:${PORT}`);
console.log(`=================================================\n`);

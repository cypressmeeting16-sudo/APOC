import * as fs from "fs";
import * as dotenv from "dotenv";
import { OpenRouter } from "@openrouter/sdk";

dotenv.config();

export async function generateAITest(userPrompt?: string) {
    if (!userPrompt) {
        throw new Error("No prompt was provided by the user.");
    }

    const graphqlEndpoint = process.env.GRAPHQL_ENDPOINT;
    if (!graphqlEndpoint) {
        throw new Error("No GRAPHQL_ENDPOINT found in environment variables.");
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
        throw new Error("No OPENROUTER_API_KEY found in environment variables.");
    }

    const model = process.env.OPENROUTER_LLM || "openai/gpt-4o-mini";

    let extraContext = "";
    if (fs.existsSync("graphql-context.txt")) {
        extraContext = `
GraphQL schema and available operations:
${fs.readFileSync("graphql-context.txt", "utf-8")}
`;
    }

    const fullPrompt = `
${userPrompt}

${extraContext}

STRICT RULES:

- Return ONLY valid Typescript.
- No markdown.
- No explanation text.
- Only return content that goes INSIDE the Playwright test.

- You MUST define:
    const query = \`...\`;

- You MUST define:
    const data = { query };

- You MUST call:
    const response = await request.post('${graphqlEndpoint}', {
        headers: {
            Authorization: \`Bearer \${process.env.TOKEN}\`,
            'api-key': process.env.PUBLIC_API_KEY!,
            'Content-Type': 'application/json'
        },
        data
    });

- You MUST include:
    console.log("Status:", response.status());

- You MUST include:
    const body = await response.json();

- You MUST include:
    console.log("Response:", JSON.stringify(body, null, 2));

ADVANCED VALIDATIONS REQUIRED:

- Validate HTTP success:
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);

- Validate response structure:
    expect(body).toBeDefined();
    expect(typeof body).toBe("object");

- Detect GraphQL resolver errors:
    if (Array.isArray(body.errors) && body.errors.length > 0) {
        console.error("GraphQL Errors:", JSON.stringify(body.errors, null, 2));
        throw new Error("GraphQL Resolver Error");
    }

- Validate data integrity:
    expect(body.data).toBeDefined();
    expect(body.data).not.toBeNull();

- Validate at least one root field:
    const rootField = Object.keys(body.data)[0];
    expect(body.data[rootField]).toBeDefined();

- Extract and validate operation name from query:
    const operationMatch = query.match(/(query|mutation)\\s+(\\w+)/);
    const operationName = operationMatch ? operationMatch[2] : null;
    if (operationName) {
        expect(body.data[operationName]).toBeDefined();
    }
`;

    console.log("🚀 Sending request to OpenRouter...");

    const openrouter = new OpenRouter({ apiKey });

    try {
        const completion = await openrouter.chat.send({
            chatGenerationParams: {
                model,
                messages: [
                    {
                        role: "user",
                        content: fullPrompt,
                    },
                ],
                temperature: 0.2,
            },
        });

        const responseText =
            completion.choices?.[0]?.message?.content ?? "";

        const cleaned = responseText
            .replace(/```[a-z]*\n?/gi, "")
            .replace(/```/g, "")
            .trim();

        const finalTestFile = `
import { test, expect } from '@playwright/test';

test('AI Generated GraphQL Test', async ({ request }) => {

  if (!process.env.TOKEN) {
    throw new Error("TOKEN not defined in environment variables.");
  }

  if (!process.env.PUBLIC_API_KEY) {
    throw new Error("PUBLIC_API_KEY not defined in environment variables.");
  }

  const startTime = Date.now();

${cleaned}

  const duration = Date.now() - startTime;
  console.log("Response Time:", duration, "ms");
  expect(duration).toBeLessThan(4000);

});
`;

        if (!fs.existsSync("tests")) {
            fs.mkdirSync("tests");
        }
        const operationMatch = cleaned.match(/(query|mutation)\s+(\w+)/);

        const fileName = `tests/${operationMatch}.spec.ts`;

        fs.writeFileSync("tests/ai-generated.spec.ts", finalTestFile);

        console.log("✅ Successfully wrote tests/ai-generated.spec.ts");

    } catch (error: any) {
        console.error("❌ Full Error:");
        console.error(error?.response?.data || error);
        throw error;
    }
}
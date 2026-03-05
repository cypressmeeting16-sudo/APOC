<div align="center">
  <h1>🚀 APOC</h1>
  <p><strong>AI-Powered API Playwright Orchestrator</strong></p>
  <p>Dynamically generate, execute, and visualize Playwright E2E tests against any GraphQL API via natural language.</p>
</div>

---

## 🎯 Overview

**APOC** is an interactive web-based testing suite that completely automates Playwright API testing using LLMs (Large Language Models). 

Instead of writing dense TypeScript API request and assertion code, you simply type what you want to test in English (e.g., *"Insert a new user into Hasura named John"*). APOC translates your prompt into executable, robust Playwright specifications using OpenRouter, runs the test locally in a completely isolated browser environment, and renders the extracted answers and raw API payloads securely in a beautiful dashboard.

## 🛠️ Tech Stack & Architecture

### Simple Architecture Flow
```mermaid
graph TD
    A[User Prompt in Web UI] -->|"fetch('/api/run')"| B(Bun/npm/pnpm Server)
    B -->|Context + Prompt| C{OpenRouter LLM}
    C -->|Generates .spec.ts| D[Tests Directory]
    B -->|Triggers| E(Playwright Runner)
    E -->|Executes Spec| F[(Your API / Hasura)]
    E -->|Saves JSON output| G[test-results.json]
    G -->|Parsed & rendered| H[Web UI Dashboard]
```

- **Backend / Execution Engine:** [Bun](https://bun.sh/) (for ultra-fast runtime serving and orchestration)
- **Testing Engine:** [Playwright](https://playwright.dev/) (executes AI-generated `.spec.ts` files headlessly)
- **AI / LLM Orchestration:** [OpenRouter SDK](https://openrouter.ai/) (generates API specs dynamically)
- **Frontend Dashboard:** Vanilla HTML/CSS/JS (Lightweight, real-time fetching via native `fetch()` API)

## 📁 Streamlined Project Structure

APOC has been completely refactored from its original CLI-tooling origins to be a focused, lightweight web orchestrator.

```text
📦 APOC
 ┣ 📂 public
 ┃ ┗ 📜 index.html                  # Interactive Dashboard UI (Polls metrics & renders answers)
 ┣ 📂 src
 ┃ ┣ 📜 ui-server.ts                # Bun Web Server (Serves the dashboard & executes tests)
 ┃ ┗ 📂 utils
 ┃   ┗ 📜 ai-test-generator.ts      # Connects to OpenRouter to write the Playwright AST
 ┣ 📂 tests                         # Dynamic output directory where the LLM writes real specs
 ┣ 📜 package.json
 ┣ 📜 .env                          # ⚠️ YOU MUST CONFIGURE THIS FILE
 ┗ 📜 graphql-context.txt           # ⚠️ (Optional) Inject your own secure API schemas here!
```

---

## 🚀 Setup & Installation

1. **Clone & Install Dependencies**:
   ```bash
   bun install
   ```

2. **Configure Environment Variables (`.env`)**:
   Create a `.env` file at the root of the project. This is where you configure what API the AI should target.
   ```env
   OPENROUTER_API_KEY="sk-or-your-api-key"
   OPENROUTER_LLM="arcee-ai/trinity-large-preview:free"
   
   # Target your own internal APIs globally!
   GRAPHQL_ENDPOINT="https://your-hasura-app.hasura.app/v1/graphql"
   HASURA_ADMIN_SECRET="your-admin-secret"
   ```

3. **Install Playwright Browsers**:
   ```bash
   bunx playwright install
   ```

---

## 💻 Usage: The Interactive Dashboard

Start the testing dashboard server:
```bash
bun start
```

1. Open **`http://localhost:3000`** in your browser.
2. Type a natural language test prompt.
3. Click **Run AI Test**. 
4. The server will freeze the UI with a specific `isRunning` lock while it generates the Playwright file locally, executes the native runner, and analyzes the `test-results.json` natively before pushing the visual output to your screen!

### 🎯 5 Sample Test Prompts
Here are 5 examples of things you can type directly into the APOC dashboard to automatically write and execute tests (assuming you have a `users` table configured via `graphql-context.txt`):
1. *"Insert a new user into Hasura named Alice with the email alice@example.com, and extract their new UUID as the answer."*
2. *"Query Hasura for the list of all users and extract the email of the first user in the array as the answer."*
3. *"Write a test that first creates a user named Bob (bob@test.com), captures his ID, and then uses that ID to execute a second GraphQL mutation updating his name to Robert. Extract the updated name 'Robert' as the answer."*
4. *"Write a test that creates a user named TempUser (temp@test.com), saves their ID, and then executes a GraphQL mutation to delete the user by that PK. Extract the ID of the deleted user as the answer."*
5. *"Fetch a specific user by ID (pick a random UUID) and verify that the API correctly returns a 'null' or empty response when the user does not exist. Extract the status code as the answer."*

### 🌟 Advanced: Injecting Custom GraphQL Schemas
By default, APOC acts as a "Zero-Trust" generator and requires you to explain exactly what mutations should look like.

However, if you are testing highly intricate private APIs (like a **Hasura DDN** or **Hasura Cloud** project), you can securely inject your raw schema context without exposing it to Git!

1. Create a `graphql-context.txt` file in the root directory.
2. Paste your raw GraphQL arrays or database structures into the file.
3. Include instructions for the AI to dynamically apply your `.env` auth headers. Example: *"Include the 'x-hasura-admin-secret' header using process.env.HASURA_ADMIN_SECRET"*.
4. The next time you fire a prompt from the Web Dashboard, `ai-test-generator.ts` will digest and inject the entire text file into the LLM context, allowing it to magically understand exactly what headers to provide and what Postgres tables exist!

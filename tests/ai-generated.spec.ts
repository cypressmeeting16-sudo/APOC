
import { test, expect } from '@playwright/test';

test('AI Generated GraphQL Test', async ({ request }) => {

  if (!process.env.TOKEN) {
    throw new Error("TOKEN not defined in environment variables.");
  }

  if (!process.env.PUBLIC_API_KEY) {
    throw new Error("PUBLIC_API_KEY not defined in environment variables.");
  }

  const startTime = Date.now();

const query = `
query GetUsers {
  users {
    id
    name
    email
    created_at
  }
}
`;

const data = { query };

const response = await request.post('https://api.test.symmedia-hub.com/', {
    headers: {
        Authorization: `Bearer ${process.env.TOKEN}`,
        'api-key': process.env.PUBLIC_API_KEY!,
        'Content-Type': 'application/json'
    },
    data
});

console.log("Status:", response.status());

const body = await response.json();

console.log("Response:", JSON.stringify(body, null, 2));

expect(response.ok()).toBeTruthy();
expect(response.status()).toBe(200);

expect(body).toBeDefined();
expect(typeof body).toBe("object");

if (Array.isArray(body.errors) && body.errors.length > 0) {
    console.error("GraphQL Errors:", JSON.stringify(body.errors, null, 2));
    throw new Error("GraphQL Resolver Error");
}

expect(body.data).toBeDefined();
expect(body.data).not.toBeNull();

const rootField = Object.keys(body.data)[0];
expect(body.data[rootField]).toBeDefined();

const operationMatch = query.match(/(query|mutation)\s+(\w+)/);
const operationName = operationMatch ? operationMatch[2] : null;
if (operationName) {
    expect(body.data[operationName]).toBeDefined();
}

  const duration = Date.now() - startTime;
  console.log("Response Time:", duration, "ms");
  expect(duration).toBeLessThan(4000);

});

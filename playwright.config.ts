import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

if (!process.env.GRAPHQL_ENDPOINT) {
    throw new Error("BASE_URL not defined in .env");
}

export default defineConfig({
    use: {
        baseURL: process.env.GRAPHQL_ENDPOINT,
    },
});
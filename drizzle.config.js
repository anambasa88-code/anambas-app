// drizzle.config.js
import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

export default defineConfig({
  schema: './src/db/schema.js',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'], 
  dbCredentials: {
    url: process.env.DIRECT_URL, 
  },
});
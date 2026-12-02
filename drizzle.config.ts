import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

// Baca .env.local dan .env sekaligus agar salah satunya pasti terbaca
dotenv.config({ path: '.env.local' });
dotenv.config();

export default defineConfig({
  schema: ['./src/db/enums.ts', './src/db/schema.ts'],
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: {
    url: process.env.DIRECT_URL!,
  },
});
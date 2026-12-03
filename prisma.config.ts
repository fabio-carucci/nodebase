import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  // Prisma commands only (migrate, generate): the app connects through the
  // adapter with DATABASE_URL. Migrations need Neon's direct host, since a
  // failed run through the pooler can leave Prisma's advisory lock held.
  datasource: {
    url: env("DIRECT_URL"),
  },
});

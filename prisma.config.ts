import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Migrações usam a conexão DIRETA; o runtime (pg Pool) usa a pooled.
    // No Neon, DATABASE_URL_UNPOOLED evita problemas do PgBouncer com DDL.
    url:
      process.env.DATABASE_URL_UNPOOLED ||
      process.env.DATABASE_URL ||
      'postgresql://postgres:postgres@localhost:5432/deliverycontrol_dev',
  },
});

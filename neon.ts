import { defineConfig } from '@neon/config/v1';

// Este app só usa Postgres (via Prisma). Todo branch Neon já possui Postgres,
// então não há outros serviços para declarar aqui.
// A branch `production` é usada pelo Render e a `dev` pelo ambiente local.
export default defineConfig({
  auth: false,
});

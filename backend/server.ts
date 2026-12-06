import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { config } from './server/config';
import { getPrismaClient } from './server/db/prisma';
import { errorHandler } from './server/middlewares/error.middleware';
import { authRoutes } from './server/modules/auth/auth.routes';
import { employeeRoutes } from './server/modules/employees/employee.routes';
import { deliveryRoutes } from './server/modules/deliveries/delivery.routes';
import { gasolineRoutes } from './server/modules/gasoline/gasoline.routes';
import { dashboardRoutes } from './server/modules/dashboard/dashboard.routes';
import { analyticsRoutes } from './server/modules/analytics/analytics.routes';
import { reportRoutes } from './server/modules/reports/reports.routes';
import { settingsRoutes } from './server/modules/settings/settings.routes';

function assertAuthConfig() {
  if (!config.betterAuth.enabled) return;

  const missing: string[] = [];
  if (!config.databaseUrl) missing.push('DATABASE_URL');
  if (!config.betterAuth.secret || config.betterAuth.secret.length < 32) {
    missing.push('BETTER_AUTH_SECRET (mínimo de 32 caracteres)');
  }

  if (missing.length > 0) {
    throw new Error(
      `Configuração do Better Auth incompleta. Defina no .env: ${missing.join(', ')}. ` +
        'Veja o README (seção "Ambientes separados: local x produção").',
    );
  }
}

async function startServer() {
  const app = express();
  const PORT = config.port;
  assertAuthConfig();
  const betterAuthHandler = config.betterAuth.enabled
    ? (await import('better-auth/node')).toNodeHandler((await import('./server/auth/better-auth')).betterAuth)
    : null;

  // Middlewares
  app.disable('x-powered-by');
  // Atrás do proxy do Render (e do proxy /api do Netlify): usar o IP/host
  // reais do X-Forwarded-* em vez do IP do proxy (rate-limit e logs).
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || config.allowedOrigins.includes(origin) || origin.includes('localhost')) {
        callback(null, true);
        return;
      }
      callback(new Error('Origem não permitida pelo CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }));

  app.use('/api/auth', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Muitas tentativas. Tente novamente mais tarde.' },
    // get-session é polling (App initialize + cada navegação) e callback é
    // o retorno do Google — limitar esses quebra o login social.
    skip: (req) => req.url.includes('/get-session') || req.url.includes('/callback'),
  }));

  if (betterAuthHandler) {
    app.all('/api/auth/*', betterAuthHandler);
  }

  app.use(express.json({ limit: config.jsonBodyLimit }));

  // API Healthcheck with Database Connectivity Check
  // Em produção exige PostgreSQL real; em dev aceita modo sem DATABASE_URL (migração).
  app.get('/api/health', async (req, res) => {
    let databaseStatus = 'not_configured';
    if (config.databaseUrl) {
      try {
        const prisma = getPrismaClient();
        await prisma.$queryRaw`SELECT 1`;
        databaseStatus = 'connected';
      } catch (err: any) {
        databaseStatus = `error: ${err.message}`;
      }
    }

    const isProduction = config.nodeEnv === 'production';
    const isHealthy = databaseStatus === 'connected' || (!isProduction && databaseStatus === 'not_configured');
    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'ok' : 'degraded',
      app: 'DeliveryControl',
      database: databaseStatus,
      authProvider: config.betterAuth.enabled ? 'better-auth' : 'jwt',
      // Diagnóstico: informa se o Google está configurado (não expõe o client id).
      googleAuth: Boolean(config.google?.clientId && config.google?.clientSecret),
      timestamp: new Date().toISOString(),
    });
  });

  // API Routes — contrato oficial sob /api (o frontend prefixa /api automaticamente).
  const apiRouter = express.Router();

  // Rotas JWT legadas só existem com Better Auth desativado (migração/dev).
  if (!betterAuthHandler) {
    apiRouter.use('/auth', authRoutes);
  }
  apiRouter.use('/employees', employeeRoutes);
  apiRouter.use('/deliveries', deliveryRoutes);
  apiRouter.use('/gasoline', gasolineRoutes);
  apiRouter.use('/dashboard', dashboardRoutes);
  apiRouter.use('/analytics', analyticsRoutes);
  apiRouter.use('/reports', reportRoutes);
  apiRouter.use('/settings', settingsRoutes);

  // Contrato único: somente /api (evita duplicar rotas e confundir CORS/auth).
  app.use('/api', apiRouter);

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Endpoint não encontrado' });
  });

  // Global Error Handler for API
  app.use(errorHandler);

  // In development, the frontend runs as a separate Vite process.
  // Production serves the compiled frontend from this same server.
  if (process.env.NODE_ENV !== 'production' && process.env.VITE_MIDDLEWARE === 'true') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[DeliveryControl] Servidor rodando na porta ${PORT}`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[DeliveryControl] A porta ${PORT} já está em uso. ` +
          'Feche a outra instância do backend (ou rode "npx kill-port ' +
          `${PORT}") e tente novamente.`,
      );
      process.exit(1);
    }

    throw err;
  });
}

startServer().catch(err => {
  console.error('Falha crítica ao iniciar servidor:', err instanceof Error ? err.message : 'erro desconhecido');
});

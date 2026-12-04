import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import authRoutes from './routes/auth.js';
import vehicleRoutes from './routes/vehicles.js';
import slotRoutes from './routes/slots.js';
import transactionRoutes from './routes/transactions.js';
import reservationRoutes from './routes/reservations.js';
import alprRoutes from './routes/alpr.js';
import monitoringRoutes from './routes/monitoring.js';
import reportRoutes from './routes/reports.js';
import dashboardRoutes from './routes/dashboard.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'parkix-api',
    mode: config.alprMode,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);

// Everything below this line requires an authenticated administrator.
app.use('/api', authenticate);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/parking-slots', slotRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/alpr', alprRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.info(`[parkix] API listening on http://localhost:${config.port}`);
  console.info(`[parkix] Allowed frontend origin: ${config.clientOrigin}`);
  console.info(`[parkix] ALPR mode: ${config.alprMode} · sensors ${config.simulateSensors ? 'simulated' : 'hardware'}`);
});

function shutdown(signal) {
  console.info(`[parkix] ${signal} received. Closing server.`);
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export default app;

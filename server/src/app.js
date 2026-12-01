import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import subjectRoutes from './routes/subject.routes.js';   
const app = express();
app.use(cors({ origin: env.clientUrls }));
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/subjects', subjectRoutes);       
app.use(notFound);
app.use(errorHandler);

export default app;
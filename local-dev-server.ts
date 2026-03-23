// local-dev-server.ts
import express from 'express';
import cors from 'cors';
import { VercelRequest, VercelResponse } from '@vercel/node';

// Import our serverless handlers mapping 
import registerHandler from './api/auth/register';
import loginHandler from './api/auth/login';
import platformsHandler from './api/platforms/index';
import platformsIdHandler from './api/platforms/[id]';
import platformsTargetsHandler from './api/platforms/targets';
import postsHandler from './api/posts/index';
import postsIdHandler from './api/posts/[id]';
import telegramWorker from './api/workers/telegram';
import discordWorker from './api/workers/discord';
import instagramWorker from './api/workers/instagram';
import { Worker, Job } from 'bullmq';
import { redisOptions } from './src/lib/queue';

// Initiate local background consumer
const worker = new Worker('crossposts', async (job: Job) => {
    const { postId, platformId, postResultId, platformType } = job.data;
    console.log(`[Queue] Processing Job ${job.id} targeting: ${platformType}`);

    let handler: any;
    if (platformType === 'telegram') handler = telegramWorker;
    else if (platformType === 'discord') handler = discordWorker;
    else if (platformType === 'instagram') handler = instagramWorker;

    if (handler) {
        // Mock req/res layouts to trigger serverless handler logic directly 
        const req = { 
            method: 'POST', 
            body: { postId, platformId, postResultId },
            headers: {} 
        };
        const res = {
            status: (code: number) => ({
                json: (data: any) => console.log(`[Queue] Handled with status ${code}`, data)
            }),
            json: (data: any) => console.log(`[Queue] Handled success`, data)
        };

        try {
            await handler(req as any, res as any);
        } catch (err) {
            console.error(`[Queue] Worker function crash for ${platformType}:`, err);
        }
    } else {
        console.warn(`[Queue] No worker found for type: ${platformType}`);
    }
}, { connection: redisOptions });

worker.on('completed', (job: Job) => console.log(`[Queue] Job ${job.id} completed.`));
worker.on('failed', (job: Job | undefined, err: Error) => console.error(`[Queue] Job ${job?.id} failed:`, err));

const app = express();

app.use(cors());

// Don't inject bodyParser for /api/posts since multer needs raw data
app.use((req, res, next) => {
    if (req.path === '/api/posts' && req.method === 'POST') {
        next();
    } else {
        express.json()(req, res, next);
    }
});
app.use(express.urlencoded({ extended: true }));

// Helper to adapt Express req/res to Vercel pattern
const adapt = (handler: any) => {
    return async (req: express.Request, res: express.Response) => {
        if (req.params && Object.keys(req.params).length > 0) {
           req.query = { ...req.query, ...req.params };
        }
        await handler(req as unknown as VercelRequest, res as unknown as VercelResponse);
    };
};

app.post('/api/auth/register', adapt(registerHandler));
app.post('/api/auth/login', adapt(loginHandler));

app.get('/api/platforms/targets', adapt(platformsTargetsHandler));
app.get('/api/platforms', adapt(platformsHandler));
app.post('/api/platforms', adapt(platformsHandler));
app.delete('/api/platforms/:id', adapt(platformsIdHandler));

app.get('/api/posts', adapt(postsHandler));
app.post('/api/posts', adapt(postsHandler));
app.get('/api/posts/:id', adapt(postsIdHandler));

app.post('/api/workers/telegram', adapt(telegramWorker));
app.post('/api/workers/discord', adapt(discordWorker));
app.post('/api/workers/instagram', adapt(instagramWorker));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Local dev server running on http://localhost:${PORT}`);
});

import { app } from '../../server/app.ts';

// Next.js hands every /api request to Express, so the screens and the API share one address and one deployment.
export const config = { api: { bodyParser: false, externalResolver: true } };

export default app;

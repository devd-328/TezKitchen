import express, { type ErrorRequestHandler } from 'express';

export const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'There is nothing at this address.' });
});

// Express finds error handlers by their four parameters, so `_next` must stay.
const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  const badRequest = error.status >= 400 && error.status < 500;
  if (!badRequest) console.error(error);
  res
    .status(badRequest ? error.status : 500)
    .json({ error: badRequest ? 'The request could not be read.' : 'Something went wrong. Try again.' });
};
app.use(onError);

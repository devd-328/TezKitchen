import { createServer } from 'node:http';
import { expect, test, type WebSocketRoute } from '@playwright/test';
import { PRETEND_SUPABASE_PORT } from '../../playwright.config.ts';
import { logIn, openCounter, place, ticket, tile } from './people.ts';

/** Passes each message from our API on to the listening screens, like Supabase does. */
test('a new order reaches the kitchen through a live message, long before its timer', async ({ browser }) => {
  const screens = new Set<{ route: WebSocketRoute; topic: string }>();
  const supabase = createServer((req, res) => {
    const [, topic, event] = decodeURIComponent(req.url ?? '').match(/broadcast\/(.+)\/events\/(.+)\?/) ?? [];
    for (const screen of screens) {
      if (screen.topic !== `realtime:${topic}`) continue;
      screen.route.send(JSON.stringify({ topic: screen.topic, event: 'broadcast', payload: { event, payload: {} }, ref: null }));
    }
    res.writeHead(202).end();
  });
  await new Promise<void>((done) => supabase.listen(PRETEND_SUPABASE_PORT, done));

  try {
    const kitchen = await logIn(browser, 'imran', async (page) => {
      await page.routeWebSocket(/\/realtime\/v1\/websocket/, (route) => {
        route.onMessage((text) => {
          const { topic, event, ref, payload } = JSON.parse(String(text));
          if (event === 'phx_join') {
            expect(payload.config.private).toBe(true);
            screens.add({ route, topic });
          }
          route.send(JSON.stringify({ topic, event: 'phx_reply', ref, payload: { status: 'ok', response: {} } }));
        });
      });
    });
    await expect.poll(() => [...screens].map(({ topic }) => topic)).toEqual(['realtime:branch:lahore']);
    // Let the reload that follows a new connection finish, so only the message can bring the order.
    await kitchen.waitForLoadState('networkidle');

    const counter = await openCounter(browser, 'A');
    await tile(counter, 'Water').click();
    const answer = counter.waitForResponse((res) => res.url().endsWith('/api/orders') && res.request().method() === 'POST');
    await place(counter);
    const { orderNumber } = await (await answer).json();
    // The timer would take up to 30 seconds.
    await expect(ticket(kitchen, orderNumber)).toBeVisible({ timeout: 2_000 });
  } finally {
    supabase.closeAllConnections();
    supabase.close();
  }
});

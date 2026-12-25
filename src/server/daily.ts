import { createHash, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { db } from './db.ts';
import { Refused } from './refused.ts';
import { SAMPLE_EMAIL, startingMenu, startingStock } from './sample-data.ts';

const digest = (text: string) => createHash('sha256').update(text).digest();

/** Vercel sends the secret with every scheduled call. Without a secret in the settings, nobody gets in. */
function isScheduler(header: string | undefined) {
  const secret = process.env.CRON_SECRET;
  // Both sides are hashed, so the comparison takes the same time whatever was sent.
  return !!secret && timingSafeEqual(digest(header ?? ''), digest(`Bearer ${secret}`));
}

/** Puts the demo back as it was on its first day. Everything happens together or not at all. */
async function resetDemo() {
  await db.$transaction(async (tx) => {
    // TRUNCATE waits for orders that are being placed right now, and holds new ones until the stock is back.
    await tx.$executeRaw`TRUNCATE "OrderItem", "Order"`;
    await tx.branchStock.deleteMany();
    await tx.branchStock.createMany({ data: startingStock });
    await tx.branchMenuItem.deleteMany();
    await tx.branchMenuItem.createMany({ data: startingMenu });
  });
}

export const daily = Router();

daily.get('/', async (req, res) => {
  if (!isScheduler(req.headers.authorization)) throw new Refused(401, 'This address is only for the daily job.');

  // These queries also keep the free database project from being paused for lack of use.
  const [orders, realStaff] = await Promise.all([
    db.order.count(),
    db.user.count({ where: { NOT: { email: { endsWith: SAMPLE_EMAIL } } } }),
  ]);

  // Exactly "on". A typing mistake must never delete anything.
  if (process.env.RESET_DEMO !== 'on') {
    res.json({ orders, reset: false });
    return;
  }
  // A real person has an account, so this is no longer a demo, whatever the switch says.
  if (realStaff > 0) throw new Refused(409, 'There are real staff accounts, so nothing was reset.');
  await resetDemo();
  res.json({ orders, reset: true });
});

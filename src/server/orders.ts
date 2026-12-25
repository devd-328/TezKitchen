import { Router, type ErrorRequestHandler } from 'express';
import { Prisma } from '../generated/prisma/client.ts';
import type { OrderStatus } from '../generated/prisma/enums.ts';
import { MAX_NOTE, MAX_QUANTITY } from '../lib/cart.ts';
import type { OpenOrders } from '../lib/open-orders.ts';
import { STATUS_NAME, STEPS } from '../lib/order-status.ts';
import { allow, currentUser } from './access.ts';
import { db } from './db.ts';
import type { SessionUser } from './session.ts';

const MAX_LINES = 50;
/** Far above any menu price, and low enough that a total always fits in the database. */
const MAX_PRICE = 100_000;
const ISO_TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A reason the person can read. Nothing was saved. */
class Refused extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type OfflineStatus = 'NEW' | 'COLLECTED' | 'CANCELLED';

type NewOrder = {
  clientOrderId: string;
  counterId: string;
  orderNumber: string;
  paymentType: 'CASH' | 'CARD';
  items: { menuItemId: string; quantity: number; note: string | null; shownPrice: number }[];
  /** Only for an order that waited in the browser: who took it, when, and how it ended if it already did. */
  offline?: { cashierId: string; placedAt: Date; status: OfflineStatus };
};

const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value !== '' && value.length <= max;

/**
 * Checks everything the browser sent and keeps only the fields we use. Prices, the cashier and the time
 * are read only from an offline order, because nobody but the browser knows them.
 */
function readOrder(body: unknown): NewOrder {
  const { clientOrderId, counterId, orderNumber, paymentType, items, isOffline, cashierId, placedAt, status = 'NEW' } =
    (body ?? {}) as Record<string, unknown>;
  const valid =
    isText(clientOrderId, 36) &&
    UUID.test(clientOrderId) &&
    isText(counterId, 50) &&
    isText(orderNumber, 20) &&
    (paymentType === 'CASH' || paymentType === 'CARD') &&
    Array.isArray(items) &&
    items.length > 0 &&
    items.length <= MAX_LINES;
  if (!valid) throw new Refused(400, 'This order is not complete.');

  let offline: NewOrder['offline'];
  if (isOffline === true) {
    const timeOk = isText(placedAt, 30) && ISO_TIME.test(placedAt) && !Number.isNaN(Date.parse(placedAt));
    const statusOk = status === 'NEW' || status === 'COLLECTED' || status === 'CANCELLED';
    if (!timeOk || !statusOk || !isText(cashierId, 50)) throw new Refused(400, 'This order is not complete.');
    offline = { cashierId, placedAt: new Date(placedAt), status };
  }

  return {
    clientOrderId,
    counterId,
    orderNumber,
    paymentType,
    offline,
    items: items.map((line) => {
      const { menuItemId, quantity, note, unitPrice } = line ?? {};
      const priceOk = !offline || (Number.isInteger(unitPrice) && unitPrice >= 0 && unitPrice <= MAX_PRICE);
      const noteOk = note === undefined || note === null || (typeof note === 'string' && note.length <= MAX_NOTE);
      const quantityOk = Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
      if (!isText(menuItemId, 50) || !quantityOk || !noteOk || !priceOk) {
        throw new Refused(400, 'One of the items is not right.');
      }
      return { menuItemId, quantity, note: note?.trim() || null, shownPrice: unitPrice };
    }),
  };
}

const receipt = { id: true, clientOrderId: true, orderNumber: true, status: true, total: true } as const;

/**
 * Finds an order that was already saved, so sending it twice returns the first one. If the cashier
 * finished it in the meantime, that is applied to the saved one.
 */
async function findSaved(user: SessionUser, { clientOrderId, offline }: NewOrder) {
  const saved = await db.order.findUnique({
    where: { clientOrderId },
    select: { ...receipt, branchId: true },
  });
  if (!saved) return null;
  const { branchId, ...order } = saved;
  if (branchId !== user.branchId) throw new Refused(409, 'This order can’t be saved. Start a new one.');
  if (offline?.status === 'CANCELLED') return changeStatus(branchId, order.id, ['NEW'], 'CANCELLED');
  // The customer already has the food, so it doesn't matter how far the kitchen got.
  if (offline?.status === 'COLLECTED') return changeStatus(branchId, order.id, ['NEW', 'PREPARING', 'READY'], 'COLLECTED');
  return order;
}

/**
 * An offline order is accepted without checking stock or availability, because the customer has already
 * paid. It keeps the price the customer saw, and is flagged if that is not today's price.
 */
export async function placeOrder(user: SessionUser, body: unknown) {
  const order = readOrder(body);
  const { offline } = order;
  const { branchId } = user;

  const saved = await findSaved(user, order);
  if (saved) return { order: saved, isNew: false };

  const [counter, cashier, menu] = await Promise.all([
    db.counter.findFirst({ where: { id: order.counterId, branchId } }),
    // Whoever is logged in now may not be the person who took the order.
    offline ? db.user.findFirst({ where: { id: offline.cashierId, branchId }, select: { id: true } }) : user,
    db.branchMenuItem.findMany({
      where: { branchId, menuItemId: { in: order.items.map((line) => line.menuItemId) } },
      select: { isAvailable: true, menuItem: { include: { recipe: true } } },
    }),
  ]);
  if (!counter || !new RegExp(`^${counter.code}-\\d{3,}$`).test(order.orderNumber)) {
    throw new Refused(400, 'This counter is not right. Choose the counter again.');
  }
  if (!cashier) throw new Refused(400, 'The cashier who took this order is not in this branch.');

  const byId = new Map(menu.map((entry) => [entry.menuItem.id, entry]));
  let total = 0;
  let priceFlagged = false;
  const items = order.items.map(({ shownPrice, ...line }) => {
    const entry = byId.get(line.menuItemId);
    if (!entry) throw new Refused(400, 'One of the items is not on the menu.');
    if (!entry.isAvailable && !offline) throw new Refused(409, `${entry.menuItem.name} is unavailable. Remove it and try again.`);
    const unitPrice = offline ? shownPrice : entry.menuItem.price;
    if (unitPrice !== entry.menuItem.price) priceFlagged = true;
    total += unitPrice * line.quantity;
    return { ...line, unitPrice };
  });
  const needs = ingredientsOf(order.items.map((line) => ({ ...line, recipe: byId.get(line.menuItemId)?.menuItem.recipe ?? [] })));

  const now = new Date();
  // A device whose clock is ahead would put the order in a sales day that hasn't happened yet.
  const placedAt = offline && offline.placedAt < now ? offline.placedAt : now;

  try {
    const placed = await db.$transaction(async (tx) => {
      // The order goes first. If the same one is being saved at this moment, the unique ID makes this
      // line wait for it and then fail, before any stock has moved.
      const created = await tx.order.create({
        data: {
          clientOrderId: order.clientOrderId,
          orderNumber: order.orderNumber,
          paymentType: order.paymentType,
          status: offline?.status,
          counterId: counter.id,
          branchId,
          cashierId: cashier.id,
          total,
          isOffline: offline !== undefined,
          priceFlagged,
          placedAt,
          items: { create: items },
        },
        select: receipt,
      });
      if (offline?.status !== 'CANCELLED') await takeStock(tx, branchId, needs, offline !== undefined);
      return created;
    });
    return { order: placed, isNew: true };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const first = await findSaved(user, order);
      if (first) return { order: first, isNew: false };
    }
    throw error;
  }
}

/** Adds up what a list of items uses, by ingredient. */
function ingredientsOf(lines: { quantity: number; recipe: { ingredientId: string; quantityNeeded: number }[] }[]) {
  const amounts = new Map<string, number>();
  for (const { quantity, recipe } of lines) {
    for (const { ingredientId, quantityNeeded } of recipe) {
      amounts.set(ingredientId, (amounts.get(ingredientId) ?? 0) + quantityNeeded * quantity);
    }
  }
  return amounts;
}

/**
 * Locks the rows in the same order every time. Without this, one order could hold the buns and wait
 * for the fillets while another holds the fillets and waits for the buns.
 */
const lockStock = (tx: Prisma.TransactionClient, branchId: string, ids: string[]) =>
  tx.$queryRaw<{ ingredientId: string; name: string; quantity: number }[]>`
    SELECT s."ingredientId", i."name", s."quantity"
    FROM "BranchStock" s JOIN "Ingredient" i ON i."id" = s."ingredientId"
    WHERE s."branchId" = ${branchId} AND s."ingredientId" = ANY(${ids})
    ORDER BY s."ingredientId"
    FOR UPDATE OF s`;

/**
 * Reduces every ingredient, or refuses the order and names what is short. An offline order may go below
 * zero instead: the food is already gone, so refusing would only hide it.
 */
async function takeStock(
  tx: Prisma.TransactionClient,
  branchId: string,
  needs: Map<string, number>,
  mayGoBelowZero: boolean,
) {
  const ids = [...needs.keys()];
  const amounts = [...needs.values()];
  const stock = await lockStock(tx, branchId, ids);

  // The check and the change are one statement, so two cashiers can't both sell the last bun.
  const changed = await tx.$executeRaw`
    UPDATE "BranchStock" s SET "quantity" = s."quantity" - n."amount"
    FROM unnest(${ids}::text[], ${amounts}::int[]) AS n("ingredientId", "amount")
    WHERE s."branchId" = ${branchId} AND s."ingredientId" = n."ingredientId"
      AND (${mayGoBelowZero} OR s."quantity" >= n."amount")`;
  if (changed === needs.size || mayGoBelowZero) return;

  // Throwing undoes the whole transaction: the order and any stock already taken.
  const short = stock.filter((row) => row.quantity < (needs.get(row.ingredientId) ?? 0));
  const details = short.map((row) => `${row.name} (need ${needs.get(row.ingredientId)}, ${Math.max(0, row.quantity)} left)`);
  throw new Refused(409, `Not enough stock: ${details.join(', ') || 'an ingredient'}. Remove something and try again.`);
}

/** Puts back what a cancelled order took. */
async function returnStock(tx: Prisma.TransactionClient, branchId: string, orderId: string) {
  // shortcut: uses today's recipe, so save the amounts with each order if recipes become editable
  const lines = await tx.orderItem.findMany({
    where: { orderId },
    select: { quantity: true, menuItem: { select: { recipe: true } } },
  });
  const used = ingredientsOf(lines.map(({ quantity, menuItem }) => ({ quantity, recipe: menuItem.recipe })));
  const ids = [...used.keys()];
  await lockStock(tx, branchId, ids);
  await tx.$executeRaw`
    UPDATE "BranchStock" s SET "quantity" = s."quantity" + n."amount"
    FROM unnest(${ids}::text[], ${[...used.values()]}::int[]) AS n("ingredientId", "amount")
    WHERE s."branchId" = ${branchId} AND s."ingredientId" = n."ingredientId"`;
}

export async function moveOrder(user: SessionUser, id: string, status: unknown) {
  const step = typeof status === 'string' && Object.hasOwn(STEPS, status) ? STEPS[status as OrderStatus] : undefined;
  if (!step) throw new Refused(400, 'An order can’t be moved to that status.');
  if (!step.roles.includes(user.role)) throw new Refused(403, 'Your role can’t do this.');
  return changeStatus(user.branchId, id, [step.from], status as OrderStatus);
}

async function changeStatus(branchId: string, id: string, from: OrderStatus[], to: OrderStatus) {
  await db.$transaction(async (tx) => {
    // The old status is part of the update itself. If Cancel and Start preparing arrive together, the
    // second one waits for the first, then finds the status has changed and updates nothing.
    const { count } = await tx.order.updateMany({ where: { id, branchId, status: { in: from } }, data: { status: to } });
    if (count === 1 && to === 'CANCELLED') await returnStock(tx, branchId, id);
  });

  const order = await db.order.findFirst({ where: { id, branchId }, select: receipt });
  if (!order) throw new Refused(404, 'This order was not found.');
  // Already there, because of a double tap or a lost reply, counts as done.
  if (order.status !== to) {
    throw new Refused(409, `${order.orderNumber} is ${STATUS_NAME[order.status]}, so it can’t change to ${STATUS_NAME[to]}.`);
  }
  return order;
}

export const orders = Router();

orders.get('/', allow('CASHIER', 'KITCHEN', 'MANAGER'), async (_req, res) => {
  const { branchId } = currentUser(res);
  const open = await db.order.findMany({
    where: { branchId, status: { in: ['NEW', 'PREPARING', 'READY'] } },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      total: true,
      placedAt: true,
      items: {
        select: { id: true, quantity: true, note: true, menuItem: { select: { name: true, contents: true } } },
        orderBy: [{ menuItem: { position: 'asc' } }, { id: 'asc' }],
      },
    },
    orderBy: [{ placedAt: 'asc' }, { id: 'asc' }],
  });
  const answer: OpenOrders = {
    now: new Date().toISOString(),
    orders: open.map(({ placedAt, items, ...order }) => ({
      ...order,
      placedAt: placedAt.toISOString(),
      items: items.map(({ menuItem, ...item }) => ({ ...item, ...menuItem })),
    })),
  };
  res.json(answer);
});

orders.post('/', allow('CASHIER', 'MANAGER'), async (req, res) => {
  const { order, isNew } = await placeOrder(currentUser(res), req.body);
  res.status(isNew ? 201 : 200).json(order);
});

orders.patch('/:id/status', allow('CASHIER', 'KITCHEN', 'MANAGER'), async (req, res) => {
  res.json(await moveOrder(currentUser(res), String(req.params.id), req.body?.status));
});

const onRefused: ErrorRequestHandler = (error, _req, res, next) => {
  if (error instanceof Refused) res.status(error.status).json({ error: error.message });
  else next(error);
};
orders.use(onRefused);

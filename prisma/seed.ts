// Sample data: invented restaurant, invented staff. Rows that already exist are left alone,
// so running this twice changes nothing and never overwrites real orders or stock.
import { hashPassword } from '../src/server/password.ts';
import { db } from '../src/server/db.ts';

const password = process.env.SEED_PASSWORD ?? '';
if (password.length < 8) throw new Error('Set SEED_PASSWORD in .env to at least 8 characters.');

const branches = [
  { id: 'lahore', name: 'Lahore', city: 'Lahore' },
  { id: 'karachi', name: 'Karachi', city: 'Karachi' },
];

const staff = [
  { name: 'Sana', role: 'CASHIER', branchId: 'lahore' },
  { name: 'Imran', role: 'KITCHEN', branchId: 'lahore' },
  { name: 'Bilal', role: 'MANAGER', branchId: 'lahore' },
  { name: 'Hira', role: 'CASHIER', branchId: 'karachi' },
  { name: 'Kamran', role: 'KITCHEN', branchId: 'karachi' },
  { name: 'Ayesha', role: 'MANAGER', branchId: 'karachi' },
] as const;

const ingredients = [
  // id, name, unit, stock in each branch, low-stock level
  ['bun', 'Burger buns', 'PIECE', 40, 15],
  ['fillet', 'Chicken fillets', 'PIECE', 22, 20],
  ['chicken-piece', 'Chicken pieces', 'PIECE', 164, 60],
  ['wing', 'Wings', 'PIECE', 210, 90],
  ['potato', 'Potatoes', 'GRAM', 5000, 1000],
  ['lettuce', 'Lettuce', 'GRAM', 1000, 300],
  ['cabbage', 'Cabbage', 'GRAM', 4000, 1000],
  ['mayo', 'Mayo', 'GRAM', 2000, 500],
  ['cola', 'Soft drink', 'MILLILITRE', 40000, 10000],
  ['cup', 'Drink cups', 'PIECE', 132, 50],
  ['water-bottle', 'Water bottles', 'PIECE', 48, 24],
] as const;

const menu = [
  { id: 'crispy', name: 'Crispy Burger', category: 'BURGERS', price: 550 },
  { id: 'double', name: 'Double Burger', category: 'BURGERS', price: 750 },
  { id: 'chicken', name: 'Fried Chicken, 2 pc', category: 'CHICKEN', price: 480 },
  { id: 'wings', name: 'Hot Wings, 6 pc', category: 'CHICKEN', price: 520 },
  { id: 'fries', name: 'Fries', category: 'SIDES', price: 250 },
  { id: 'slaw', name: 'Coleslaw', category: 'SIDES', price: 150 },
  { id: 'soft', name: 'Soft Drink', category: 'SIDES', price: 120 },
  { id: 'water', name: 'Water', category: 'SIDES', price: 80 },
  { id: 'solo', name: 'Solo Deal', category: 'DEALS', price: 850, contents: 'Crispy Burger, Fries, Soft Drink' },
  { id: 'family', name: 'Family Deal', category: 'DEALS', price: 2450, contents: '8 pc chicken, 2 Fries, 4 Soft Drinks' },
] as const;

const recipes: Record<(typeof menu)[number]['id'], Record<string, number>> = {
  crispy: { bun: 1, fillet: 1, mayo: 20, lettuce: 15 },
  double: { bun: 1, fillet: 2, mayo: 30, lettuce: 20 },
  chicken: { 'chicken-piece': 2 },
  wings: { wing: 6 },
  fries: { potato: 120 },
  slaw: { cabbage: 100, mayo: 25 },
  soft: { cup: 1, cola: 300 },
  water: { 'water-bottle': 1 },
  solo: { bun: 1, fillet: 1, mayo: 20, lettuce: 15, potato: 120, cup: 1, cola: 300 },
  family: { 'chicken-piece': 8, potato: 240, cup: 4, cola: 1200 },
};

const users = await Promise.all(
  staff.map(async (person) => ({
    ...person,
    email: `${person.name.toLowerCase()}@tezkitchen.example`,
    passwordHash: await hashPassword(password),
  })),
);

const skipDuplicates = true;
await db.$transaction([
  db.branch.createMany({ skipDuplicates, data: branches }),
  db.counter.createMany({
    skipDuplicates,
    data: branches.flatMap(({ id }) => ['A', 'B'].map((code) => ({ id: `${id}-${code}`, branchId: id, code }))),
  }),
  db.user.createMany({ skipDuplicates, data: users }),
  db.ingredient.createMany({ skipDuplicates, data: ingredients.map(([id, name, unit]) => ({ id, name, unit })) }),
  db.menuItem.createMany({ skipDuplicates, data: menu.map((item, position) => ({ ...item, position })) }),
  db.recipe.createMany({
    skipDuplicates,
    data: Object.entries(recipes).flatMap(([menuItemId, uses]) =>
      Object.entries(uses).map(([ingredientId, quantityNeeded]) => ({ menuItemId, ingredientId, quantityNeeded })),
    ),
  }),
  db.branchMenuItem.createMany({
    skipDuplicates,
    // Coleslaw starts switched off in Lahore, so the "Unavailable" state is always there to see.
    data: branches.flatMap((branch) =>
      menu.map(({ id }) => ({
        branchId: branch.id,
        menuItemId: id,
        isAvailable: !(branch.id === 'lahore' && id === 'slaw'),
      })),
    ),
  }),
  db.branchStock.createMany({
    skipDuplicates,
    data: branches.flatMap((branch) =>
      ingredients.map(([ingredientId, , , quantity, lowStockLevel]) => ({
        branchId: branch.id,
        ingredientId,
        quantity,
        lowStockLevel,
      })),
    ),
  }),
]);

await db.$disconnect();
console.log(`Sample data is ready. Log in as ${users.map((user) => user.email).join(', ')}.`);

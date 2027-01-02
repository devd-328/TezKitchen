// The invented restaurant: what the seed creates, and what the nightly reset puts back.

/** Every sample login ends in this. No real address can, because ".example" is reserved for examples. */
export const SAMPLE_EMAIL = '@tezkitchen.example';

export const branches = [
  { id: 'lahore', name: 'Lahore', city: 'Lahore' },
  { id: 'karachi', name: 'Karachi', city: 'Karachi' },
];

export const ingredients = [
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

export const menu = [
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

/** What one of each menu item takes from stock. */
export const recipes: Record<(typeof menu)[number]['id'], Record<string, number>> = {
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

export const startingStock = branches.flatMap((branch) =>
  ingredients.map(([ingredientId, , , quantity, lowStockLevel]) => ({
    branchId: branch.id,
    ingredientId,
    quantity,
    lowStockLevel,
  })),
);

// Coleslaw starts switched off in Lahore, so the "Unavailable" state is always there to see.
export const startingMenu = branches.flatMap((branch) =>
  menu.map(({ id }) => ({
    branchId: branch.id,
    menuItemId: id,
    isAvailable: !(branch.id === 'lahore' && id === 'slaw'),
  })),
);

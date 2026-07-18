import { prisma } from '../src/config/db';
import { hashPassword } from '../src/lib/password';

async function main() {
  // --- Categories ---
  const categoryNames = ['Soda', 'Juice', 'Water', 'Energy', 'Coffee', 'Tea'];
  const categories = await Promise.all(
    categoryNames.map((name) =>
      prisma.category.upsert({
        where: { slug: name.toLowerCase() },
        update: {},
        create: { name, slug: name.toLowerCase() },
      }),
    ),
  );
  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c.id]));

  // --- Users ---
  const admin = await prisma.user.upsert({
    where: { email: 'admin@drinkit.dev' },
    update: {},
    create: {
      email: 'admin@drinkit.dev',
      passwordHash: await hashPassword('admin12345'),
      fullName: 'Admin',
      role: 'admin',
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@drinkit.dev' },
    update: {},
    create: {
      email: 'manager@drinkit.dev',
      passwordHash: await hashPassword('manager12345'),
      fullName: 'Store Manager',
      role: 'store_manager',
    },
  });

  await prisma.user.upsert({
    where: { email: 'customer@drinkit.dev' },
    update: {},
    create: {
      email: 'customer@drinkit.dev',
      passwordHash: await hashPassword('customer12345'),
      fullName: 'Test Customer',
      role: 'customer',
    },
  });

  // --- Stores ---
  const store1 = await prisma.store.upsert({
    where: { slug: 'city-drinks' },
    update: {},
    create: {
      name: 'City Drinks',
      slug: 'city-drinks',
      description: 'Your neighborhood drink shop',
      address: '123 Main St',
    },
  });

  const store2 = await prisma.store.upsert({
    where: { slug: 'fresh-fizz' },
    update: {},
    create: {
      name: 'Fresh Fizz',
      slug: 'fresh-fizz',
      description: 'Cold drinks, delivered fast',
      address: '456 Market Ave',
    },
  });

  // Assign the manager to store1.
  await prisma.storeManager.upsert({
    where: { storeId_userId: { storeId: store1.id, userId: manager.id } },
    update: {},
    create: { storeId: store1.id, userId: manager.id },
  });

  // --- Products ---
  const products = [
    { store: store1.id, cat: 'soda', name: 'Coca-Cola 330ml', price: 150, stock: 100 },
    { store: store1.id, cat: 'soda', name: 'Pepsi 330ml', price: 140, stock: 80 },
    { store: store1.id, cat: 'water', name: 'Spring Water 500ml', price: 90, stock: 200 },
    { store: store1.id, cat: 'juice', name: 'Orange Juice 1L', price: 320, stock: 40 },
    { store: store1.id, cat: 'energy', name: 'Red Bull 250ml', price: 280, stock: 60 },
    { store: store1.id, cat: 'coffee', name: 'Cold Brew 300ml', price: 350, stock: 30 },
    { store: store1.id, cat: 'tea', name: 'Iced Green Tea 500ml', price: 200, stock: 50 },
    { store: store2.id, cat: 'soda', name: 'Sprite 330ml', price: 145, stock: 90 },
    { store: store2.id, cat: 'soda', name: 'Fanta Orange 330ml', price: 145, stock: 70 },
    { store: store2.id, cat: 'water', name: 'Sparkling Water 500ml', price: 110, stock: 150 },
    { store: store2.id, cat: 'juice', name: 'Apple Juice 1L', price: 310, stock: 35 },
    { store: store2.id, cat: 'energy', name: 'Monster 500ml', price: 330, stock: 45 },
    { store: store2.id, cat: 'coffee', name: 'Latte Can 250ml', price: 300, stock: 25 },
    { store: store2.id, cat: 'tea', name: 'Lemon Iced Tea 500ml', price: 190, stock: 55 },
  ];

  for (const p of products) {
    const existing = await prisma.product.findFirst({ where: { name: p.name, storeId: p.store } });
    if (existing) continue;
    await prisma.product.create({
      data: {
        storeId: p.store,
        categoryId: catBySlug[p.cat] ?? null,
        name: p.name,
        priceCents: p.price,
        stockQty: p.stock,
        currency: 'USD',
        isAvailable: true,
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log('✅ Seed complete.');
  // eslint-disable-next-line no-console
  console.log('   Admin:    admin@drinkit.dev / admin12345');
  // eslint-disable-next-line no-console
  console.log('   Manager:  manager@drinkit.dev / manager12345');
  // eslint-disable-next-line no-console
  console.log('   Customer: customer@drinkit.dev / customer12345');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

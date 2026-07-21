import { prisma } from '../src/config/db';
import { hashPassword } from '../src/lib/password';
import { recalcCatalogAggregates } from '../src/lib/catalogAggregates';
import { computeBill } from '../src/lib/pricing';

/** Rupees → paise (all money is stored as integer paise). */
const rupees = (n: number) => Math.round(n * 100);

async function main() {
  // --- Categories (alcohol) ---
  const categoryDefs = [
    'Whisky',
    'Beer',
    'Wine',
    'Vodka',
    'Rum',
    'Gin',
    'Tequila',
    'Brandy',
  ];
  const categories = await Promise.all(
    categoryDefs.map((name) =>
      prisma.category.upsert({
        where: { slug: name.toLowerCase() },
        update: {},
        create: { name, slug: name.toLowerCase() },
      }),
    ),
  );
  const catId = Object.fromEntries(categories.map((c) => [c.slug, c.id]));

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

  // The test customer is age-verified (born 1994) so checkout works out of the box.
  const customer = await prisma.user.upsert({
    where: { email: 'customer@drinkit.dev' },
    update: {
      phone: '+91 90000 00000',
      dateOfBirth: new Date('1994-05-20T00:00:00.000Z'),
      ageVerifiedAt: new Date(),
    },
    create: {
      email: 'customer@drinkit.dev',
      passwordHash: await hashPassword('customer12345'),
      fullName: 'Test Customer',
      phone: '+91 90000 00000',
      role: 'customer',
      dateOfBirth: new Date('1994-05-20T00:00:00.000Z'),
      ageVerifiedAt: new Date(),
    },
  });

  // Saved delivery addresses for the test customer (checkout works out of the box).
  if ((await prisma.address.count({ where: { userId: customer.id } })) === 0) {
    await prisma.address.createMany({
      data: [
        {
          userId: customer.id,
          label: 'Home',
          contactName: 'Test Customer',
          contactPhone: '+91 90000 00000',
          line1: '221B Baker Street',
          line2: 'Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
          isDefault: true,
        },
        {
          userId: customer.id,
          label: 'Work',
          contactName: 'Test Customer',
          contactPhone: '+91 90000 00000',
          line1: 'Prestige Atlanta, 4th Floor',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560008',
          isDefault: false,
        },
      ],
    });
  }

  // --- Stores (sellers) ---
  const storeDefs = [
    { name: 'Barrel & Co.', slug: 'barrel-and-co', description: 'Premium spirits, curated.', address: '12 MG Road, Bengaluru' },
    { name: 'The Tipsy Tap', slug: 'the-tipsy-tap', description: 'Your neighbourhood bottle shop.', address: '48 Linking Road, Mumbai' },
    { name: 'Vineyard Cellars', slug: 'vineyard-cellars', description: 'Wines & fine spirits.', address: '7 Park Street, Kolkata' },
    { name: 'Metro Wines & Spirits', slug: 'metro-wines', description: 'Everyday prices, fast delivery.', address: '90 CP, New Delhi' },
  ];
  const stores = [];
  for (const s of storeDefs) {
    stores.push(
      await prisma.store.upsert({ where: { slug: s.slug }, update: {}, create: s }),
    );
  }

  // Assign the manager to the first two stores.
  for (const store of [stores[0], stores[1]]) {
    await prisma.storeManager.upsert({
      where: { storeId_userId: { storeId: store.id, userId: manager.id } },
      update: {},
      create: { storeId: store.id, userId: manager.id },
    });
  }

  // --- Catalog products (the canonical drinks) ---
  const catalogDefs = [
    { slug: 'jack-daniels-old-no7-750', name: "Jack Daniel's Old No.7 750ml", brand: "Jack Daniel's", cat: 'whisky', abv: 40, vol: 750, base: 2650, desc: 'Tennessee whiskey, charcoal mellowed drop by drop.' },
    { slug: 'jameson-irish-750', name: 'Jameson Irish Whiskey 750ml', brand: 'Jameson', cat: 'whisky', abv: 40, vol: 750, base: 2400, desc: 'Triple-distilled, smooth Irish whiskey.' },
    { slug: 'johnnie-walker-black-750', name: 'Johnnie Walker Black Label 750ml', brand: 'Johnnie Walker', cat: 'whisky', abv: 40, vol: 750, base: 3600, desc: 'Blended Scotch aged 12 years.' },
    { slug: 'blenders-pride-750', name: 'Blenders Pride 750ml', brand: 'Blenders Pride', cat: 'whisky', abv: 42.8, vol: 750, base: 1150, desc: 'Smooth Indian blended whisky.' },
    { slug: 'kingfisher-premium-650', name: 'Kingfisher Premium 650ml', brand: 'Kingfisher', cat: 'beer', abv: 4.8, vol: 650, base: 160, desc: 'Crisp, refreshing lager.' },
    { slug: 'bira-91-white-330', name: 'Bira 91 White 330ml', brand: 'Bira 91', cat: 'beer', abv: 4.7, vol: 330, base: 130, desc: 'Cloudy wheat beer with citrus notes.' },
    { slug: 'budweiser-650', name: 'Budweiser 650ml', brand: 'Budweiser', cat: 'beer', abv: 5, vol: 650, base: 175, desc: 'The classic American lager.' },
    { slug: 'corona-extra-355', name: 'Corona Extra 355ml', brand: 'Corona', cat: 'beer', abv: 4.5, vol: 355, base: 190, desc: 'Mexican pale lager, best with lime.' },
    { slug: 'sula-cabernet-shiraz-750', name: 'Sula Cabernet Shiraz 750ml', brand: 'Sula', cat: 'wine', abv: 13, vol: 750, base: 950, desc: 'Nashik red with berry and spice.' },
    { slug: 'jacobs-creek-shiraz-750', name: "Jacob's Creek Shiraz 750ml", brand: "Jacob's Creek", cat: 'wine', abv: 13.5, vol: 750, base: 1250, desc: 'Australian shiraz, rich and smooth.' },
    { slug: 'fratelli-sette-750', name: 'Fratelli Sette 750ml', brand: 'Fratelli', cat: 'wine', abv: 14, vol: 750, base: 2200, desc: 'Premium Indian red blend.' },
    { slug: 'smirnoff-no21-750', name: 'Smirnoff No.21 Vodka 750ml', brand: 'Smirnoff', cat: 'vodka', abv: 37.5, vol: 750, base: 1150, desc: 'Triple-distilled, ten-times filtered.' },
    { slug: 'absolut-original-750', name: 'Absolut Original 750ml', brand: 'Absolut', cat: 'vodka', abv: 40, vol: 750, base: 1900, desc: 'Swedish vodka, clean and grainy.' },
    { slug: 'magic-moments-750', name: 'Magic Moments 750ml', brand: 'Magic Moments', cat: 'vodka', abv: 42.8, vol: 750, base: 900, desc: 'Smooth Indian grain vodka.' },
    { slug: 'old-monk-750', name: 'Old Monk Rum 750ml', brand: 'Old Monk', cat: 'rum', abv: 42.8, vol: 750, base: 650, desc: 'Iconic dark vatted rum with vanilla notes.' },
    { slug: 'bacardi-white-750', name: 'Bacardi White Rum 750ml', brand: 'Bacardi', cat: 'rum', abv: 42.8, vol: 750, base: 1100, desc: 'Light, crisp white rum.' },
    { slug: 'bombay-sapphire-750', name: 'Bombay Sapphire Gin 750ml', brand: 'Bombay Sapphire', cat: 'gin', abv: 40, vol: 750, base: 2300, desc: 'London dry gin with ten botanicals.' },
    { slug: 'greater-than-gin-750', name: 'Greater Than London Dry Gin 750ml', brand: 'Greater Than', cat: 'gin', abv: 42.8, vol: 750, base: 1150, desc: 'India’s first craft gin.' },
    { slug: 'camino-real-silver-750', name: 'Camino Real Silver Tequila 750ml', brand: 'Camino Real', cat: 'tequila', abv: 35, vol: 750, base: 2600, desc: 'Young silver tequila, crisp agave.' },
    { slug: 'honey-bee-brandy-750', name: 'Honey Bee Brandy 750ml', brand: 'Honey Bee', cat: 'brandy', abv: 42.8, vol: 750, base: 800, desc: 'Mellow Indian brandy.' },
  ];

  const catalogBySlug: Record<string, number> = {};
  for (const c of catalogDefs) {
    const created = await prisma.catalogProduct.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        slug: c.slug,
        name: c.name,
        brand: c.brand,
        description: c.desc,
        abv: c.abv,
        volumeMl: c.vol,
        categoryId: catId[c.cat] ?? null,
      },
    });
    catalogBySlug[c.slug] = created.id;
  }

  // --- Offers: spread each drink across 2-3 sellers at varied prices ---
  // Per-store price multiplier so "compare sellers" shows real differences.
  const storeMultiplier = [1.0, 1.03, 0.97, 1.05];
  for (let i = 0; i < catalogDefs.length; i++) {
    const c = catalogDefs[i];
    const catalogProductId = catalogBySlug[c.slug];
    // Stores 0 and 1 always carry it; add store 2 / 3 on a rotation for variety.
    const storeIdxs = [0, 1];
    if (i % 2 === 0) storeIdxs.push(2);
    if (i % 3 === 0) storeIdxs.push(3);
    for (const idx of storeIdxs) {
      const price = rupees(Math.round(c.base * storeMultiplier[idx]));
      const stock = 25 + ((i * 7 + idx * 11) % 60); // deterministic 25..84
      await prisma.offer.upsert({
        where: { catalogProductId_storeId: { catalogProductId, storeId: stores[idx].id } },
        update: {},
        create: {
          catalogProductId,
          storeId: stores[idx].id,
          priceCents: price,
          currency: 'INR',
          stockQty: stock,
          isAvailable: true,
        },
      });
    }
  }

  // --- A sample delivered order + reviews for the customer (idempotent) ---
  const existingOrder = await prisma.order.findFirst({ where: { userId: customer.id } });
  if (!existingOrder) {
    const reviewedSlugs = ['old-monk-750', 'kingfisher-premium-650'];
    const store = stores[0];
    const lineOffers = await prisma.offer.findMany({
      where: {
        storeId: store.id,
        catalogProduct: { slug: { in: reviewedSlugs } },
      },
      include: { catalogProduct: true },
    });
    if (lineOffers.length > 0) {
      let subtotalCents = 0;
      const itemsData = lineOffers.map((o) => {
        const quantity = 1;
        const lineTotalCents = o.priceCents * quantity;
        subtotalCents += lineTotalCents;
        return {
          offerId: o.id,
          catalogProductId: o.catalogProductId,
          productName: o.catalogProduct.name,
          brand: o.catalogProduct.brand,
          imageUrl: null,
          unitPriceCents: o.priceCents,
          quantity,
          lineTotalCents,
          currency: 'INR',
        };
      });
      const { deliveryFeeCents, taxCents, totalCents } = computeBill(subtotalCents);
      await prisma.order.create({
        data: {
          userId: customer.id,
          storeId: store.id,
          status: 'delivered',
          paymentMethod: 'cod',
          subtotalCents,
          deliveryFeeCents,
          taxCents,
          totalCents,
          currency: 'INR',
          storeName: store.name,
          contactName: 'Test Customer',
          contactPhone: '+91 90000 00000',
          addressLine: '221B Baker Street, Bengaluru 560001',
          items: { create: itemsData },
        },
      });

      // Reviews (the customer purchased these, so they qualify).
      const ratings: Record<string, { rating: number; comment: string }> = {
        'old-monk-750': { rating: 5, comment: 'A classic. Great with cola on a rainy evening.' },
        'kingfisher-premium-650': { rating: 4, comment: 'Crisp and reliable. Good value.' },
      };
      for (const slug of reviewedSlugs) {
        const catalogProductId = catalogBySlug[slug];
        const r = ratings[slug];
        await prisma.review.upsert({
          where: { catalogProductId_userId: { catalogProductId, userId: customer.id } },
          update: {},
          create: { catalogProductId, userId: customer.id, rating: r.rating, comment: r.comment },
        });
      }
    }
  }

  // --- Refresh denormalized aggregates for every catalog product ---
  for (const id of Object.values(catalogBySlug)) {
    await recalcCatalogAggregates(prisma, id);
  }

  // eslint-disable-next-line no-console
  console.log('✅ Seed complete.');
  // eslint-disable-next-line no-console
  console.log(`   ${categoryDefs.length} categories, ${stores.length} stores, ${catalogDefs.length} catalog products, offers + sample order/reviews.`);
  // eslint-disable-next-line no-console
  console.log('   Admin:    admin@drinkit.dev / admin12345');
  // eslint-disable-next-line no-console
  console.log('   Manager:  manager@drinkit.dev / manager12345 (Barrel & Co., The Tipsy Tap)');
  // eslint-disable-next-line no-console
  console.log('   Customer: customer@drinkit.dev / customer12345 (age-verified)');
  void admin;
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

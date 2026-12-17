const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  const user = await prisma.user.upsert({
    where: { email: 'demo@store.test' },
    update: {},
    create: {
      email: 'demo@store.test',
      passwordHash,
      name: 'Demo Customer',
      role: 'CUSTOMER',
      customer: {
        create: {
          name: 'Demo Customer',
          email: 'demo@store.test',
          phone: '+573001234567',
          addressLine: 'Calle 123 #45-67',
          city: 'Bogotá',
        },
      },
    },
  });

  const products = [
    {
      id: 'prod_demo_001',
      name: 'Audífonos Wireless Pro',
      description:
        'Audífonos inalámbricos con cancelación de ruido, batería de 30 horas y estuche de carga rápida. Ideales para trabajo y entretenimiento.',
      priceInCents: 18990000,
      currency: 'COP',
      stock: 10,
      imageUrl:
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80&auto=format&fit=crop',
    },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { id: p.id },
      update: { ...p },
      create: p,
    });
  }

  console.log('Seeded:', { user: user.email, products: products.length });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient, Role } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';
import 'dotenv/config';
import { Logger } from '@nestjs/common';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const logger = new Logger('Seed');

const R2_OBJECT_KEYS = [
  'restaurants/burger.jpg',
  'restaurants/burrito.jpg',
  'restaurants/curry.jpg',
  'restaurants/donut.jpg',
  'restaurants/dumplings.jpg',
  'restaurants/friedchicken.jpg',
  'restaurants/hotdog.jpg',
  'restaurants/icecream.jpg',
  'restaurants/kebab.jpg',
  'restaurants/nachos.jpg',
  'restaurants/pancakes.jpg',
  'restaurants/pasta.jpg',
  'restaurants/pizza.jpg',
  'restaurants/ramen.jpg',
  'restaurants/salad.jpg',
  'restaurants/sandwich.jpg',
  'restaurants/steak.jpg',
  'restaurants/sushi.jpg',
  'restaurants/tacos.jpg',
  'restaurants/waffles.jpg',
];

const RESTAURANT_NAMES = [
  'Pizza Paradise',
  'Burger Hub',
  'Green Bites',
  'Spice Kingdom',
  'Sushi Station',
  'Taco Fiesta',
  'Pasta Palace',
  'Waffle House',
  'Salad Shack',
  'Biryani Durbar',
  'Grill House',
  'Dessert Delight',
  'Noodle Express',
  'Sandwich Corner',
  'Curry Garden',
  'Dim Sum Parlor',
  'Bakery Bliss',
  'Kebab House',
  'Cafe Bistro',
  'Seafood Harbour',
];

const CUISINES_LIST = [
  ['Pizza', 'Italian', 'Fast Food'],
  ['Burgers', 'American'],
  ['Healthy', 'Salads'],
  ['Indian', 'Biryani'],
  ['Japanese', 'Sushi'],
  ['Mexican', 'Tacos'],
  ['Italian', 'Pasta'],
  ['Desserts', 'Waffles'],
  ['Salads', 'Vegetarian'],
  ['North Indian', 'Mughlai'],
  ['Barbecue', 'Grill'],
  ['Desserts', 'Ice Cream'],
  ['Chinese', 'Noodles'],
  ['Sandwiches', 'Fast Food'],
  ['South Indian', 'Curry'],
  ['Asian', 'Dim Sum'],
  ['Bakery', 'Desserts'],
  ['Middle Eastern', 'Kebabs'],
  ['Cafe', 'Continental'],
  ['Seafood', 'Continental'],
];

async function main() {
  logger.log('Seeding database with 20 restaurants using Cloudflare R2 bucket paths...');

  // Clean database
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.menuItem.deleteMany({});
  await prisma.restaurant.deleteMany({});
  await prisma.user.deleteMany({});

  // Create Users
  const passwordHash = await bcrypt.hash('password123', 10);
  
  const owner = await prisma.user.create({
    data: {
      email: 'owner@foodapp.com',
      passwordHash,
      role: Role.RESTAURANT_OWNER,
    },
  });

  const customer = await prisma.user.create({
    data: {
      email: 'customer@foodapp.com',
      passwordHash,
      role: Role.CUSTOMER,
    },
  });

  logger.log(`Created Users: Owner(${owner.email}), Customer(${customer.email})`);

  // Create 20 Restaurants
  for (let i = 0; i < 20; i++) {
    const name = RESTAURANT_NAMES[i];
    const cuisines = CUISINES_LIST[i];
    // Map index 1-to-1 to the 20 Cloudflare R2 image paths
    const imagePath = R2_OBJECT_KEYS[i];

    const restaurant = await prisma.restaurant.create({
      data: {
        name,
        address: `Street ${i + 1}, Food Zone`,
        ownerId: owner.id,
        imagePath,
        locality: `Sector ${5 + i}`,
        areaName: i % 2 === 0 ? 'Downtown' : 'Central Market',
        costForTwo: `₹${300 + i * 20} for two`,
        cuisines,
        avgRating: parseFloat((4.0 + i * 0.04).toFixed(1)),
        veg: i % 3 === 0,
        deliveryTime: 20 + i * 2,
        lastMileTravel: parseFloat((1.5 + i * 0.2).toFixed(1)),
        discountHeader: i % 2 === 0 ? '50% OFF' : undefined,
        discountSubHeader: i % 2 === 0 ? 'UPTO ₹100' : undefined,
      },
    });

    // Create 3 menu items for each restaurant, using alternate image paths
    await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        name: `Special ${cuinesPrefix(cuisines[0])} Dish`,
        description: `Delightful dish prepared with fresh ingredients at ${name}`,
        price: 150.0 + i * 10,
        category: 'Recommended',
        imagePath: R2_OBJECT_KEYS[(i + 1) % R2_OBJECT_KEYS.length],
        defaultPrice: 150.0 + i * 10,
      },
    });

    await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        name: `Classic ${cuinesPrefix(cuisines[0])} Item`,
        description: `Traditional preparation representing the authentic flavors of ${cuisines[0]}`,
        price: 120.0 + i * 10,
        category: 'Main Course',
        imagePath: R2_OBJECT_KEYS[(i + 2) % R2_OBJECT_KEYS.length],
        defaultPrice: 120.0 + i * 10,
      },
    });

    await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        name: `${name} Special Beverage`,
        description: 'Chilled refreshing beverage to accompany your meal',
        price: 60.0,
        category: 'Beverages',
        imagePath: R2_OBJECT_KEYS[(i + 3) % R2_OBJECT_KEYS.length],
        defaultPrice: 60.0,
      },
    });
  }

  logger.log('Seeded 20 restaurants successfully along with their R2 menu paths!');
}

function cuinesPrefix(cuisine: string): string {
  return cuisine.endsWith('s')
    ? cuisine.substring(0, cuisine.length - 1)
    : cuisine;
}

main()
  .catch((e) => {
    logger.error('Error during database seed execution:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

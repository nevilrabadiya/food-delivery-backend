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

async function main() {
  logger.log('Seeding database...');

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

  logger.log(`Created users: Owner(${owner.email}), Customer(${customer.email})`);

  // Create Restaurants with the user-provided image IDs
  const r1 = await prisma.restaurant.create({
    data: {
      name: 'Pizza Paradise',
      address: 'MG Road',
      ownerId: owner.id,
      cloudinaryImageId: 'Chateau_SpreadOfDishes_temp_mgqmse',
      locality: 'MG Road',
      areaName: 'Central District',
      costForTwo: '₹400 for two',
      cuisines: ['Pizza', 'Italian', 'Fast Food'],
      avgRating: 4.3,
      veg: false,
      deliveryTime: 30,
      lastMileTravel: 3.5,
      discountHeader: '50% OFF',
      discountSubHeader: 'UPTO ₹100',
    },
  });

  const r2 = await prisma.restaurant.create({
    data: {
      name: 'Burger Hub',
      address: 'Central Park',
      ownerId: owner.id,
      cloudinaryImageId: 'Restaurant_business_plan_main_eyhw9n',
      locality: 'Central Park',
      areaName: 'Downtown',
      costForTwo: '₹300 for two',
      cuisines: ['Burgers', 'American'],
      avgRating: 4.5,
      veg: false,
      deliveryTime: 25,
      lastMileTravel: 2.0,
      discountHeader: '40% OFF',
      discountSubHeader: 'UPTO ₹80',
    },
  });

  const r3 = await prisma.restaurant.create({
    data: {
      name: 'Green Bites',
      address: 'Greenwood Lane',
      ownerId: owner.id,
      cloudinaryImageId: 'restaurant_oyzk1b',
      locality: 'Greenwood Lane',
      areaName: 'Eco Park',
      costForTwo: '₹250 for two',
      cuisines: ['Healthy', 'Salads'],
      avgRating: 4.1,
      veg: true,
      deliveryTime: 35,
      lastMileTravel: 4.2,
    },
  });

  const r4 = await prisma.restaurant.create({
    data: {
      name: 'Spice Kingdom',
      address: 'Royal Market',
      ownerId: owner.id,
      cloudinaryImageId: 'hero_mobile_crop_chaquo',
      locality: 'Royal Market',
      areaName: 'Old Town',
      costForTwo: '₹500 for two',
      cuisines: ['Indian', 'Biryani'],
      avgRating: 4.4,
      veg: false,
      deliveryTime: 40,
      lastMileTravel: 5.0,
      discountHeader: '₹100 OFF',
      discountSubHeader: 'ABOVE ₹400',
    },
  });

  logger.log('Created restaurants');

  // Create Menu Items
  await prisma.menuItem.create({
    data: {
      restaurantId: r1.id,
      name: 'Margherita Pizza',
      description: 'Classic delight with 100% real mozzarella cheese',
      price: 299.00,
      category: 'Pizza',
      imageId: 'Chateau_SpreadOfDishes_temp_mgqmse',
      defaultPrice: 299.00,
    },
  });

  await prisma.menuItem.create({
    data: {
      restaurantId: r1.id,
      name: 'Pepperoni Pizza',
      description: 'Classic pepperoni and mozzarella cheese',
      price: 399.00,
      category: 'Pizza',
      imageId: 'Chateau_SpreadOfDishes_temp_mgqmse',
      defaultPrice: 399.00,
    },
  });

  await prisma.menuItem.create({
    data: {
      restaurantId: r2.id,
      name: 'Classic Cheeseburger',
      description: 'Juicy beef patty, melted cheddar, lettuce, tomato, house sauce',
      price: 180.00,
      category: 'Burgers',
      imageId: 'Restaurant_business_plan_main_eyhw9n',
      defaultPrice: 180.00,
    },
  });

  logger.log('Created menu items');
  logger.log('Seeding completed successfully!');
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

import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(private prisma: PrismaService) {}

  async createOrder(userId: string, createOrderDto: CreateOrderDto) {
    this.logger.log(`Received order request from user: ${userId}`);

    if (createOrderDto.items.length === 0) {
      this.logger.warn(
        `Order creation failed for user ${userId}: empty items array`,
      );
      throw new BadRequestException('Order must contain at least one item');
    }

    // De-duplicate items and sum quantities
    const itemQuantitiesMap = new Map<string, number>();
    for (const item of createOrderDto.items) {
      const existingQty = itemQuantitiesMap.get(item.menuItemId) || 0;
      itemQuantitiesMap.set(item.menuItemId, existingQty + item.quantity);
    }

    const uniqueItems = Array.from(itemQuantitiesMap.entries()).map(
      ([menuItemId, quantity]) => ({
        menuItemId,
        quantity,
      }),
    );

    const menuItemIds = uniqueItems.map((item) => item.menuItemId);

    // Fetch the menu items from DB
    const menuItems = await this.prisma.menuItem.findMany({
      where: { id: { in: menuItemIds } },
    });

    // Check if all requested items were found
    if (menuItems.length !== uniqueItems.length) {
      this.logger.warn(
        `Order creation failed for user ${userId}: one or more menu items not found`,
      );
      throw new NotFoundException('One or more menu items not found');
    }

    // Check if all items are available
    for (const item of menuItems) {
      if (!item.isAvailable) {
        this.logger.warn(
          `Order creation failed for user ${userId}: item ${item.name} is unavailable`,
        );
        throw new BadRequestException(
          `Menu item '${item.name}' is currently unavailable`,
        );
      }
    }

    // Cart Validation Constraint: Ensure all menu items belong to the same restaurant
    const restaurantIds = new Set(menuItems.map((item) => item.restaurantId));
    if (restaurantIds.size > 1) {
      this.logger.warn(
        `Order creation failed for user ${userId}: multi-restaurant order attempt`,
      );
      throw new BadRequestException('Cannot order from multiple restaurants');
    }

    const restaurantId = menuItems[0].restaurantId;

    // Calculate totalAmount server-side based on database prices
    let totalAmount = 0;
    const orderItemsToCreate: {
      menuItemId: string;
      quantity: number;
      priceAtTimeOfOrder: number;
    }[] = [];

    for (const uniqueItem of uniqueItems) {
      const dbItem = menuItems.find(
        (item) => item.id === uniqueItem.menuItemId,
      )!;
      totalAmount += dbItem.price * uniqueItem.quantity;

      orderItemsToCreate.push({
        menuItemId: uniqueItem.menuItemId,
        quantity: uniqueItem.quantity,
        priceAtTimeOfOrder: dbItem.price,
      });
    }

    // Execute Prisma Transaction
    try {
      const order = await this.prisma.$transaction(async (tx) => {
        const createdOrder = await tx.order.create({
          data: {
            userId,
            restaurantId,
            totalAmount,
            status: 'PENDING',
          },
        });

        // Create OrderItems linked to the order
        await tx.orderItem.createMany({
          data: orderItemsToCreate.map((item) => ({
            ...item,
            orderId: createdOrder.id,
          })),
        });

        return createdOrder;
      });

      this.logger.log(
        `Order ${order.id} successfully created for user ${userId} (amount: ₹${totalAmount})`,
      );

      return this.prisma.order.findUnique({
        where: { id: order.id },
        include: {
          orderItems: {
            include: {
              menuItem: true,
            },
          },
        },
      });
    } catch (error) {
      this.logger.error(
        `Database transaction failed during order creation for user ${userId}`,
        error,
      );
      throw error;
    }
  }
}

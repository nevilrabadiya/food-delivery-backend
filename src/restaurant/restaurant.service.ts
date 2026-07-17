import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RestaurantService {
  private readonly logger = new Logger(RestaurantService.name);

  constructor(private prisma: PrismaService) {}

  // 1. CLEAN: Standard production-ready API response format
  async getRestaurantsClean() {
    this.logger.log('Fetching active restaurant list (clean format)');

    const dbRestaurants = await this.prisma.restaurant.findMany({
      where: { isActive: true },
    });

    this.logger.log(
      `Successfully fetched ${dbRestaurants.length} active restaurants`,
    );

    return {
      success: true,
      message: 'Restaurants fetched successfully',
      data: dbRestaurants,
    };
  }

  // 2. SWIGGY COMPAT: Nested response structure exactly matching the PDF documentation
  async getRestaurantsSwiggy() {
    this.logger.log('Fetching active restaurant list (Swiggy format)');

    const dbRestaurants = await this.prisma.restaurant.findMany({
      where: { isActive: true },
    });

    const restaurants = dbRestaurants.map((r) => {
      return {
        info: {
          id: r.id,
          name: r.name,
          cloudinaryImageId: r.cloudinaryImageId,
          locality: r.locality,
          areaName: r.areaName,
          costForTwo: r.costForTwo,
          cuisines: r.cuisines,
          avgRating: r.avgRating,
          avgRatingString: r.avgRating.toString(),
          totalRatingsString: '10K+ ratings',
          veg: r.veg,
          sla: {
            deliveryTime: r.deliveryTime,
            lastMileTravel: r.lastMileTravel,
            slaString: `${r.deliveryTime} mins`,
          },
          aggregatedDiscountInfoV3:
            r.discountHeader && r.discountSubHeader
              ? {
                  header: r.discountHeader,
                  subHeader: r.discountSubHeader,
                }
              : undefined,
        },
      };
    });

    this.logger.log(
      `Successfully fetched ${restaurants.length} active restaurants in Swiggy format`,
    );

    return {
      success: true,
      message: 'Restaurant List fetched successfully',
      data: {
        data: {
          cards: [
            {}, // index 0
            {
              // index 1: Swiggy UI expects restaurants list here
              card: {
                card: {
                  gridElements: {
                    infoWithStyle: {
                      restaurants,
                    },
                  },
                },
              },
            },
          ],
        },
      },
    };
  }

  // 3. CLEAN: Standard production-ready API response format for menus
  async getRestaurantMenuClean(id: string) {
    this.logger.log(`Fetching menu for restaurant (clean format): ${id}`);

    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
      include: {
        menuItems: {
          where: { isAvailable: true },
        },
      },
    });

    if (!restaurant) {
      this.logger.warn(
        `Restaurant menu fetch failed: restaurant ${id} not found`,
      );
      throw new NotFoundException('Restaurant menu not found');
    }

    this.logger.log(
      `Successfully fetched clean menu for restaurant: ${restaurant.name}`,
    );

    return {
      success: true,
      message: 'Restaurant menu fetched successfully',
      data: {
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          address: restaurant.address,
          cloudinaryImageId: restaurant.cloudinaryImageId,
          locality: restaurant.locality,
          areaName: restaurant.areaName,
          costForTwo: restaurant.costForTwo,
          cuisines: restaurant.cuisines,
          avgRating: restaurant.avgRating,
          veg: restaurant.veg,
          deliveryTime: restaurant.deliveryTime,
          lastMileTravel: restaurant.lastMileTravel,
        },
        menuItems: restaurant.menuItems,
      },
    };
  }

  // 4. SWIGGY COMPAT: Nested menu response matching the PDF documentation
  async getRestaurantMenuSwiggy(id: string) {
    this.logger.log(`Fetching menu for restaurant (Swiggy format): ${id}`);

    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
      include: {
        menuItems: {
          where: { isAvailable: true },
        },
      },
    });

    if (!restaurant) {
      this.logger.warn(
        `Restaurant menu fetch failed: restaurant ${id} not found`,
      );
      throw new NotFoundException('Restaurant menu not found');
    }

    const restaurantInfoCard = {
      card: {
        card: {
          info: {
            id: restaurant.id,
            name: restaurant.name,
            cloudinaryImageId: restaurant.cloudinaryImageId,
            locality: restaurant.locality,
            areaName: restaurant.areaName,
            costForTwoMessage: restaurant.costForTwo,
            cuisines: restaurant.cuisines,
            avgRatingString: restaurant.avgRating.toString(),
            totalRatingsString: '10K+ ratings',
            sla: {
              deliveryTime: restaurant.deliveryTime,
              lastMileTravel: restaurant.lastMileTravel,
              slaString: `${restaurant.deliveryTime} mins`,
            },
          },
        },
      },
    };

    const categoriesMap = new Map<string, any[]>();

    restaurant.menuItems.forEach((item) => {
      const categoryName = item.category || 'Recommended';
      if (!categoriesMap.has(categoryName)) {
        categoriesMap.set(categoryName, []);
      }
      categoriesMap.get(categoryName)?.push({
        card: {
          info: {
            id: item.id,
            name: item.name,
            category: categoryName,
            description: item.description,
            imageId: item.imageId,
            price: Math.round(item.price * 100), // in paise!
            defaultPrice: item.defaultPrice
              ? Math.round(item.defaultPrice * 100)
              : Math.round(item.price * 100),
          },
        },
      });
    });

    const categoryCards = Array.from(categoriesMap.entries()).map(
      ([title, itemCards]) => ({
        card: {
          card: {
            '@type':
              'type.googleapis.com/swiggy.presentation.food.v2.ItemCategory',
            title,
            itemCards,
          },
        },
      }),
    );

    this.logger.log(
      `Successfully fetched Swiggy-formatted menu for restaurant: ${restaurant.name}`,
    );

    return {
      status: true,
      message: 'Restaurant Menu fetched successfully',
      data: {
        cards: [
          restaurantInfoCard, // index 0
          {}, // index 1
          {}, // index 2
          {}, // index 3
          {
            // index 4: Swiggy UI expects categories here
            groupedCard: {
              cardGroupMap: {
                REGULAR: {
                  cards: [
                    {}, // index 0
                    ...categoryCards,
                  ],
                },
              },
            },
          },
        ],
      },
    };
  }
}

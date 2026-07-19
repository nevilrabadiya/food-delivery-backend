import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { R2Service } from '../r2/r2.service';

@Injectable()
export class RestaurantService {
  private readonly logger = new Logger(RestaurantService.name);

  constructor(
    private prisma: PrismaService,
    private r2Service: R2Service,
  ) {}

  // 1. CLEAN: Standard production-ready API response format (imageURL used instead of id)
  async getRestaurantsClean() {
    this.logger.log('Fetching active restaurant list (clean format)');

    const dbRestaurants = await this.prisma.restaurant.findMany({
      where: { isActive: true },
    });

    const restaurants = await Promise.all(
      dbRestaurants.map(async (restaurant) => {
        const { imagePath, ...rest } = restaurant;
        const presignedUrl = await this.r2Service.getPresignedUrl(imagePath);
        return {
          ...rest,
          imageURL: presignedUrl,
        };
      }),
    );

    this.logger.log(
      `Successfully fetched ${restaurants.length} active restaurants`,
    );

    return {
      success: true,
      message: 'Restaurants fetched successfully',
      data: restaurants,
    };
  }

  // 2. SWIGGY COMPAT: Nested response structure exactly matching the Swiggy UI (signed URLs generated)
  async getRestaurantsSwiggy() {
    this.logger.log('Fetching active restaurant list (Swiggy format)');

    const dbRestaurants = await this.prisma.restaurant.findMany({
      where: { isActive: true },
    });

    const restaurants = await Promise.all(
      dbRestaurants.map(async (restaurant) => {
        const signedUrl = await this.r2Service.getPresignedUrl(
          restaurant.imagePath,
        );
        return {
          info: {
            id: restaurant.id,
            name: restaurant.name,
            cloudinaryImageId: signedUrl, // frontend expects this property name
            locality: restaurant.locality,
            areaName: restaurant.areaName,
            costForTwo: restaurant.costForTwo,
            cuisines: restaurant.cuisines,
            avgRating: restaurant.avgRating,
            avgRatingString: restaurant.avgRating.toString(),
            totalRatingsString: '10K+ ratings',
            veg: restaurant.veg,
            sla: {
              deliveryTime: restaurant.deliveryTime,
              lastMileTravel: restaurant.lastMileTravel,
              slaString: `${restaurant.deliveryTime} mins`,
            },
            aggregatedDiscountInfoV3:
              restaurant.discountHeader && restaurant.discountSubHeader
                ? {
                    header: restaurant.discountHeader,
                    subHeader: restaurant.discountSubHeader,
                  }
                : undefined,
          },
        };
      }),
    );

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

  // 3. CLEAN: Standard production-ready API response format for menus (imageURL used instead of id)
  async getRestaurantMenuClean(id: string) {
    this.logger.log('Fetching menu for restaurant (clean format): ' + id);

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

    const { imagePath, ...restaurantRest } = restaurant;
    const signedRestaurant = {
      ...restaurantRest,
      imageURL: await this.r2Service.getPresignedUrl(imagePath),
    };

    const signedMenuItems = await Promise.all(
      restaurant.menuItems.map(async (item) => {
        const { imagePath: itemImagePath, ...itemRest } = item;
        const presignedUrl =
          await this.r2Service.getPresignedUrl(itemImagePath);
        return {
          ...itemRest,
          imageURL: presignedUrl,
        };
      }),
    );

    this.logger.log(
      `Successfully fetched clean menu for restaurant: ${restaurant.name}`,
    );

    return {
      success: true,
      message: 'Restaurant menu fetched successfully',
      data: {
        restaurant: signedRestaurant,
        menuItems: signedMenuItems,
      },
    };
  }

  // 4. SWIGGY COMPAT: Nested menu response matching the Swiggy UI (signed URLs generated)
  async getRestaurantMenuSwiggy(id: string) {
    this.logger.log('Fetching menu for restaurant (Swiggy format): ' + id);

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
            cloudinaryImageId: await this.r2Service.getPresignedUrl(
              restaurant.imagePath,
            ), // frontend expects this property name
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

    await Promise.all(
      restaurant.menuItems.map(async (item) => {
        const categoryName = item.category || 'Recommended';
        if (!categoriesMap.has(categoryName)) {
          categoriesMap.set(categoryName, []);
        }

        const signedImageUrl = await this.r2Service.getPresignedUrl(
          item.imagePath,
        );

        categoriesMap.get(categoryName)?.push({
          card: {
            info: {
              id: item.id,
              name: item.name,
              category: categoryName,
              description: item.description,
              imageId: signedImageUrl, // frontend expects this property name
              price: Math.round(item.price * 100), // in paise!
              defaultPrice: item.defaultPrice
                ? Math.round(item.defaultPrice * 100)
                : Math.round(item.price * 100),
            },
          },
        });
      }),
    );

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

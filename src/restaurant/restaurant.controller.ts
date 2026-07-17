import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RestaurantService } from './restaurant.service';
import { RestaurantParamsDto } from './dto/restaurant-params.dto';

@ApiTags('Restaurants')
@Controller()
export class RestaurantController {
  constructor(private restaurantService: RestaurantService) {}

  @Get('restaurants')
  @ApiOperation({
    summary: 'List all active restaurants (Simplified clean format)',
  })
  @ApiResponse({
    status: 200,
    description: 'List of restaurants fetched successfully.',
  })
  async getRestaurantsClean() {
    return this.restaurantService.getRestaurantsClean();
  }

  @Get('restaurants/:id/menu')
  @ApiOperation({
    summary: 'Get menu items for a restaurant (Simplified clean format)',
  })
  @ApiResponse({ status: 200, description: 'Menu items fetched successfully.' })
  @ApiResponse({ status: 404, description: 'Restaurant not found.' })
  async getRestaurantMenuClean(@Param() params: RestaurantParamsDto) {
    return this.restaurantService.getRestaurantMenuClean(params.id);
  }

  @Get('listRestaurants')
  @ApiOperation({
    summary: 'List all active restaurants (Swiggy nested format compatibility)',
  })
  @ApiResponse({
    status: 200,
    description: 'List of restaurants fetched successfully.',
  })
  async getRestaurantsSwiggy() {
    return this.restaurantService.getRestaurantsSwiggy();
  }

  @Get('listRestaurantMenu/:id')
  @ApiOperation({
    summary:
      'Get menu items for a restaurant (Swiggy nested format compatibility)',
  })
  @ApiResponse({ status: 200, description: 'Menu items fetched successfully.' })
  @ApiResponse({ status: 404, description: 'Restaurant not found.' })
  async getRestaurantMenuSwiggy(@Param() params: RestaurantParamsDto) {
    return this.restaurantService.getRestaurantMenuSwiggy(params.id);
  }
}

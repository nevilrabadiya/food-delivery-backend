import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class RestaurantParamsDto {
  @ApiProperty({ description: 'The UUID of the restaurant' })
  @IsUUID('4', { message: 'Restaurant ID must be a valid UUID' })
  id: string;
}

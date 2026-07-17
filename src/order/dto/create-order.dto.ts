import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOrderItemDto {
  @ApiProperty({
    description: 'The UUID of the menu item',
    example: 'd057790b-1188-466b-80df-6e691ad5b583',
  })
  @IsUUID('4', { message: 'menuItemId must be a valid UUID' })
  @IsNotEmpty()
  menuItemId: string;

  @ApiProperty({
    description: 'The quantity of the item',
    example: 1,
    minimum: 1,
  })
  @IsInt()
  @Min(1, { message: 'quantity must be at least 1' })
  quantity: number;
}

export class CreateOrderDto {
  @ApiProperty({
    type: [CreateOrderItemDto],
    description: 'List of order items',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  @IsNotEmpty()
  items: CreateOrderItemDto[];
}

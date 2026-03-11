import {
  IsString,
  IsArray,
  IsOptional,
  ValidateNested,
  IsNumber,
  Min,
  IsUUID,
} from "class-validator";
import { Type } from "class-transformer";

export class OrderItemDto {
  @IsUUID()
  productId: string;

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  quantity: number;
}

export class CreateOrderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @IsString()
  deliveryAddress: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  deliveryLat?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  deliveryLng?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

import { IsString, IsNumber, IsOptional, Min } from "class-validator";
import { Type } from "class-transformer";

export class CreateProductDto {
  @IsString()
  name: string;

  @IsString()
  sku: string;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsString()
  categoryId: string;

  @IsNumber()
  @Type(() => Number)
  @Min(0)
  unitPrice: number;

  @IsNumber()
  @Type(() => Number)
  @Min(0)
  qtyInStock: number;

  @IsNumber()
  @Type(() => Number)
  @Min(0)
  minStockLevel: number;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsString()
  warehouseLocation?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

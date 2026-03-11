import { IsString, IsNumber, IsOptional, Min, IsIn } from "class-validator";
import { Type } from "class-transformer";

export class StockMovementDto {
  @IsString()
  productId: string;

  @IsIn(["GOODS_RECEIVED", "STOCK_OUT", "ADJUSTMENT", "RETURN", "DAMAGE"])
  type: string;

  @IsNumber()
  @Type(() => Number)
  @Min(1)
  quantity: number;

  @IsOptional()
  @IsString()
  reference?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

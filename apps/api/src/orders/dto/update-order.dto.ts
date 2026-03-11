import { IsString, IsOptional, IsIn } from "class-validator";

export class UpdateOrderStatusDto {
  @IsIn([
    "CONFIRMED",
    "PROCESSING",
    "READY_FOR_DISPATCH",
    "IN_TRANSIT",
    "DELIVERING",
    "DELIVERED",
    "CANCELLED",
    "RETURNED",
  ])
  status: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

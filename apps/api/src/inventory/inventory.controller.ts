import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { InventoryService } from "./inventory.service";
import { CreateProductDto } from "./dto/create-product.dto";
import { StockMovementDto } from "./dto/stock-movement.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles, CurrentUser } from "../common/decorators/roles.decorator";

@Controller("inventory")
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  /** GET /api/v1/inventory/stats */
  @Get("stats")
  @Roles("ADMIN" as any, "WAREHOUSE" as any)
  getStats() {
    return this.inventoryService.getInventoryStats();
  }

  /** GET /api/v1/inventory/categories */
  @Get("categories")
  @Roles("ADMIN" as any, "WAREHOUSE" as any, "CUSTOMER" as any)
  getCategories() {
    return this.inventoryService.getCategories();
  }

  /** GET /api/v1/inventory/products */
  @Get("products")
  @Roles("ADMIN" as any, "WAREHOUSE" as any, "CUSTOMER" as any)
  findAll(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("search") search?: string,
    @Query("categoryId") categoryId?: string,
    @Query("lowStock") lowStock?: string,
  ) {
    return this.inventoryService.findAllProducts({
      page: page ? +page : 1,
      limit: limit ? +limit : 50,
      search,
      categoryId,
      lowStock: lowStock === "true",
    });
  }

  /** GET /api/v1/inventory/products/barcode/:barcode */
  @Get("products/barcode/:barcode")
  @Roles("ADMIN" as any, "WAREHOUSE" as any, "CUSTOMER" as any)
  findByBarcode(@Param("barcode") barcode: string) {
    return this.inventoryService.findByBarcode(barcode);
  }

  /** GET /api/v1/inventory/products/:id */
  @Get("products/:id")
  @Roles("ADMIN" as any, "WAREHOUSE" as any, "CUSTOMER" as any)
  findOne(@Param("id") id: string) {
    return this.inventoryService.findOneProduct(id);
  }

  /** POST /api/v1/inventory/products — Admin only */
  @Post("products")
  @Roles("ADMIN" as any)
  createProduct(@Body() dto: CreateProductDto) {
    return this.inventoryService.createProduct(dto);
  }

  /** PATCH /api/v1/inventory/products/:id — Admin only */
  @Patch("products/:id")
  @Roles("ADMIN" as any)
  updateProduct(
    @Param("id") id: string,
    @Body() dto: Partial<CreateProductDto>,
  ) {
    return this.inventoryService.updateProduct(id, dto);
  }

  /** POST /api/v1/inventory/movements — Admin + Warehouse */
  @Post("movements")
  @Roles("ADMIN" as any, "WAREHOUSE" as any)
  @HttpCode(HttpStatus.OK)
  recordMovement(@Body() dto: StockMovementDto, @CurrentUser() user: any) {
    return this.inventoryService.recordStockMovement(dto, user.name);
  }

  /** GET /api/v1/inventory/movements */
  @Get("movements")
  @Roles("ADMIN" as any, "WAREHOUSE" as any)
  getMovements(
    @Query("productId") productId?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.inventoryService.getStockMovements({
      productId,
      page: page ? +page : 1,
      limit: limit ? +limit : 30,
    });
  }
}

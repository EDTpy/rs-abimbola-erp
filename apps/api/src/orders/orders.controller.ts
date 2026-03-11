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
  Headers,
  RawBodyRequest,
  Req,
} from "@nestjs/common";
import { OrdersService } from "./orders.service";
import { CreateOrderDto } from "./dto/create-order.dto";
import { UpdateOrderStatusDto } from "./dto/update-order.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles, CurrentUser } from "../common/decorators/roles.decorator";

@Controller("orders")
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  /** POST /api/v1/orders/webhook — Paystack webhook (no auth) */
  @Post("webhook")
  @HttpCode(HttpStatus.OK)
  handleWebhook(@Body() body: any) {
    return this.ordersService.handleWebhook(body);
  }

  /** GET /api/v1/orders/stats — Admin only */
  @Get("stats")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("ADMIN" as any)
  getStats() {
    return this.ordersService.getStats();
  }

  /** GET /api/v1/orders/my — Customer's own orders */
  @Get("my")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("CUSTOMER" as any)
  getMyOrders(@CurrentUser() user: any) {
    return this.ordersService.getMyOrders(user.id);
  }

  /** GET /api/v1/orders — Admin/Warehouse */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("ADMIN" as any, "WAREHOUSE" as any)
  findAll(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("status") status?: string,
    @Query("customerId") customerId?: string,
    @Query("search") search?: string,
  ) {
    return this.ordersService.findAll({
      page: page ? +page : 1,
      limit: limit ? +limit : 20,
      status,
      customerId,
      search,
    });
  }

  /** POST /api/v1/orders — Customer places order */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("CUSTOMER" as any)
  createOrder(@Body() dto: CreateOrderDto, @CurrentUser() user: any) {
    return this.ordersService.createOrder(dto, user.id);
  }

  /** GET /api/v1/orders/:id */
  @Get(":id")
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id") id: string, @CurrentUser() user: any) {
    return this.ordersService.findOne(id, user.id, user.role);
  }

  /** POST /api/v1/orders/:id/pay — Initialize Paystack payment */
  @Post(":id/pay")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("CUSTOMER" as any)
  @HttpCode(HttpStatus.OK)
  initializePayment(@Param("id") id: string, @CurrentUser() user: any) {
    return this.ordersService.initializePayment(id, user.id);
  }

  /** POST /api/v1/orders/verify/:reference — Verify payment */
  @Post("verify/:reference")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  verifyPayment(@Param("reference") reference: string) {
    return this.ordersService.verifyPayment(reference);
  }

  /** PATCH /api/v1/orders/:id/status — Admin/Warehouse update status */
  @Patch(":id/status")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("ADMIN" as any, "WAREHOUSE" as any)
  updateStatus(@Param("id") id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, dto);
  }
}

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";
import { ConfigService } from "@nestjs/config";
import { CreateOrderDto } from "./dto/create-order.dto";
import { UpdateOrderStatusDto } from "./dto/update-order.dto";

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  // ── Generate unique order number ──────────────────────────────────────
  private async generateOrderNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const count = await this.prisma.order.count();
    return `RSA-${year}${month}-${String(count + 1).padStart(4, "0")}`;
  }

  // ── Create order ──────────────────────────────────────────────────────
  async createOrder(dto: CreateOrderDto, customerId: string) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException("Order must have at least one item");
    }

    // Fetch all products and validate stock
    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException("One or more products not found");
    }

    // Check stock availability
    for (const item of dto.items) {
      const product = products.find((p) => p.id === item.productId);
      if (product.qtyInStock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for ${product.name}. Available: ${product.qtyInStock} ${product.unit}`,
        );
      }
    }

    // Calculate total
    let totalAmount = 0;
    const orderItems = dto.items.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      const subtotal = Number(product.unitPrice) * item.quantity;
      totalAmount += subtotal;
      return {
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.unitPrice,
        subtotal,
      };
    });

    const orderNumber = await this.generateOrderNumber();

    // Create order with items
    const order = await this.prisma.order.create({
      data: {
        orderNumber,
        customerId,
        deliveryAddress: dto.deliveryAddress,
        deliveryLat: dto.deliveryLat,
        deliveryLng: dto.deliveryLng,
        totalAmount,
        status: "PENDING",
        paymentStatus: "UNPAID",
        notes: dto.notes,
        items: {
          create: orderItems,
        },
      },
      include: {
        items: {
          include: {
            product: { select: { name: true, sku: true, unit: true } },
          },
        },
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    return order;
  }

  // ── Initialize Paystack payment ────────────────────────────────────────
  async initializePayment(orderId: string, customerId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });

    if (!order) throw new NotFoundException("Order not found");
    if (order.customerId !== customerId)
      throw new ForbiddenException("Not your order");
    if (order.paymentStatus === "PAID")
      throw new BadRequestException("Order already paid");

    const secretKey = this.config.get("PAYSTACK_SECRET_KEY");
    const amount = Math.round(Number(order.totalAmount) * 100); // Paystack uses kobo

    const response = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: order.customer.email,
          amount,
          reference: `RSA-${order.orderNumber}-${Date.now()}`,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerId,
          },
          callback_url: `${this.config.get("WEB_URL")}/customer/orders?payment=success`,
        }),
      },
    );

    const data = await response.json();

    if (!data.status) {
      throw new BadRequestException(
        data.message || "Payment initialization failed",
      );
    }

    // Save Paystack reference
    await this.prisma.order.update({
      where: { id: orderId },
      data: { paystackRef: data.data.reference },
    });

    return {
      authorizationUrl: data.data.authorization_url,
      reference: data.data.reference,
      accessCode: data.data.access_code,
    };
  }

  // ── Verify Paystack payment ────────────────────────────────────────────
  async verifyPayment(reference: string) {
    const secretKey = this.config.get("PAYSTACK_SECRET_KEY");

    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
      },
    );

    const data = await response.json();

    if (!data.status || data.data.status !== "success") {
      throw new BadRequestException("Payment verification failed");
    }

    const { orderId } = data.data.metadata;

    // Update order payment status
    const order = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: "PAID",
        status: "CONFIRMED",
        paystackRef: reference,
      },
      include: {
        items: { include: { product: { select: { name: true, sku: true } } } },
        customer: { select: { name: true, email: true } },
      },
    });

    return order;
  }

  // ── Paystack webhook ──────────────────────────────────────────────────
  async handleWebhook(event: any) {
    if (event.event === "charge.success") {
      const reference = event.data.reference;
      const orderId = event.data.metadata?.orderId;

      if (orderId) {
        await this.prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: "PAID",
            status: "CONFIRMED",
            paystackRef: reference,
          },
        });
      }
    }
    return { received: true };
  }

  // ── Get all orders (Admin) ────────────────────────────────────────────
  async findAll(params: {
    page?: number;
    limit?: number;
    status?: string;
    customerId?: string;
    search?: string;
  }) {
    const { page = 1, limit = 20, status, customerId, search } = params;
    const skip = (page - 1) * limit;
    const where: any = {};

    if (status) where.status = status;
    if (customerId) where.customerId = customerId;
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { customer: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          customer: {
            select: { id: true, name: true, email: true, phone: true },
          },
          items: {
            include: { product: { select: { name: true, sku: true } } },
          },
          truck: { select: { truckCode: true, plateNumber: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ── Get single order ──────────────────────────────────────────────────
  async findOne(id: string, requesterId: string, requesterRole: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                unit: true,
                unitPrice: true,
              },
            },
          },
        },
        truck: {
          select: {
            truckCode: true,
            plateNumber: true,
            driver: { select: { name: true, phone: true } },
          },
        },
        delivery: true,
      },
    });

    if (!order) throw new NotFoundException("Order not found");

    // Customers can only see their own orders
    if (requesterRole === "CUSTOMER" && order.customerId !== requesterId) {
      throw new ForbiddenException("Access denied");
    }

    return order;
  }

  // ── Update order status (Admin/Warehouse) ─────────────────────────────
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException("Order not found");

    return this.prisma.order.update({
      where: { id },
      data: { status: dto.status as any },
      include: {
        customer: { select: { name: true, email: true } },
        items: { include: { product: { select: { name: true } } } },
      },
    });
  }

  // ── Get order stats (Admin dashboard) ────────────────────────────────
  async getStats() {
    const [
      total,
      pending,
      confirmed,
      processing,
      inTransit,
      delivered,
      revenue,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: "PENDING" } }),
      this.prisma.order.count({ where: { status: "CONFIRMED" } }),
      this.prisma.order.count({ where: { status: "PROCESSING" } }),
      this.prisma.order.count({ where: { status: "IN_TRANSIT" } }),
      this.prisma.order.count({ where: { status: "DELIVERED" } }),
      this.prisma.order.aggregate({
        where: { paymentStatus: "PAID" },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      total,
      pending,
      confirmed,
      processing,
      inTransit,
      delivered,
      totalRevenue: Number(revenue._sum.totalAmount || 0),
    };
  }

  // ── Get customer's own orders ─────────────────────────────────────────
  async getMyOrders(customerId: string) {
    return this.prisma.order.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: { select: { name: true, sku: true, unit: true } },
          },
        },
        truck: { select: { truckCode: true, lastLat: true, lastLng: true } },
      },
    });
  }
}

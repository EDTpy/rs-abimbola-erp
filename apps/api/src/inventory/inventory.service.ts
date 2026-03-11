import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";
import { CreateProductDto } from "./dto/create-product.dto";
import { StockMovementDto } from "./dto/stock-movement.dto";

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  // ── Get all products ─────────────────────────────────────────────────
  async findAllProducts(params: {
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: string;
    lowStock?: boolean;
  }) {
    const { page = 1, limit = 50, search, categoryId, lowStock } = params;
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };
    if (categoryId) where.categoryId = categoryId;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
        { barcode: { contains: search } },
      ];
    }

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: "asc" },
        include: { category: { select: { id: true, name: true } } },
      }),
      this.prisma.product.count({ where }),
    ]);

    // Filter low stock after fetch if needed
    const result = lowStock
      ? products.filter((p) => p.qtyInStock < p.minStockLevel)
      : products;

    return {
      data: result,
      total: lowStock ? result.length : total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      lowStockCount: products.filter((p) => p.qtyInStock < p.minStockLevel)
        .length,
    };
  }

  // ── Get single product ────────────────────────────────────────────────
  async findOneProduct(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        stockMovements: {
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });
    if (!product) throw new NotFoundException("Product not found");
    return product;
  }

  // ── Find by barcode (for scanner) ─────────────────────────────────────
  async findByBarcode(barcode: string) {
    const product = await this.prisma.product.findUnique({
      where: { barcode },
      include: { category: { select: { id: true, name: true } } },
    });
    if (!product)
      throw new NotFoundException("No product found with this barcode");
    return product;
  }

  // ── Create product ────────────────────────────────────────────────────
  async createProduct(dto: CreateProductDto) {
    const existing = await this.prisma.product.findUnique({
      where: { sku: dto.sku },
    });
    if (existing)
      throw new ConflictException("A product with this SKU already exists");

    if (dto.barcode) {
      const barcodeExists = await this.prisma.product.findUnique({
        where: { barcode: dto.barcode },
      });
      if (barcodeExists)
        throw new ConflictException(
          "A product with this barcode already exists",
        );
    }

    return this.prisma.product.create({
      data: { ...dto, unit: dto.unit || "pcs" },
      include: { category: { select: { id: true, name: true } } },
    });
  }

  // ── Update product ────────────────────────────────────────────────────
  async updateProduct(id: string, dto: Partial<CreateProductDto>) {
    await this.findOneProduct(id);
    return this.prisma.product.update({
      where: { id },
      data: dto,
      include: { category: { select: { id: true, name: true } } },
    });
  }

  // ── Stock movement (goods in/out) ─────────────────────────────────────
  async recordStockMovement(dto: StockMovementDto, performedBy: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });
    if (!product) throw new NotFoundException("Product not found");

    // Calculate new stock level
    let newQty = product.qtyInStock;
    if (dto.type === "GOODS_RECEIVED" || dto.type === "RETURN") {
      newQty += dto.quantity;
    } else if (dto.type === "STOCK_OUT" || dto.type === "DAMAGE") {
      if (product.qtyInStock < dto.quantity) {
        throw new BadRequestException(
          `Insufficient stock. Available: ${product.qtyInStock} ${product.unit}`,
        );
      }
      newQty -= dto.quantity;
    } else if (dto.type === "ADJUSTMENT") {
      newQty = dto.quantity; // Direct set
    }

    // Run both operations in a transaction
    const [movement, updatedProduct] = await this.prisma.$transaction([
      this.prisma.stockMovement.create({
        data: {
          productId: dto.productId,
          type: dto.type,
          quantity: dto.quantity,
          reference: dto.reference,
          notes: dto.notes,
          performedBy,
        },
      }),
      this.prisma.product.update({
        where: { id: dto.productId },
        data: { qtyInStock: newQty },
      }),
    ]);

    return {
      movement,
      product: updatedProduct,
      previousQty: product.qtyInStock,
      newQty,
      isLowStock: newQty < product.minStockLevel,
    };
  }

  // ── Get stock movements log ───────────────────────────────────────────
  async getStockMovements(params: {
    productId?: string;
    page?: number;
    limit?: number;
  }) {
    const { productId, page = 1, limit = 30 } = params;
    const skip = (page - 1) * limit;
    const where: any = {};
    if (productId) where.productId = productId;

    const [movements, total] = await this.prisma.$transaction([
      this.prisma.stockMovement.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          product: { select: { name: true, sku: true, unit: true } },
        },
      }),
      this.prisma.stockMovement.count({ where }),
    ]);

    return {
      data: movements,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ── Get all categories ────────────────────────────────────────────────
  async getCategories() {
    return this.prisma.category.findMany({ orderBy: { name: "asc" } });
  }

  // ── Dashboard stats ───────────────────────────────────────────────────
  async getInventoryStats() {
    const [products, movements] = await Promise.all([
      this.prisma.product.findMany({ where: { isActive: true } }),
      this.prisma.stockMovement.findMany({
        where: {
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

    const totalProducts = products.length;
    const lowStockItems = products.filter(
      (p) => p.qtyInStock < p.minStockLevel,
    );
    const outOfStock = products.filter((p) => p.qtyInStock === 0);
    const totalStockValue = products.reduce(
      (sum, p) => sum + Number(p.unitPrice) * p.qtyInStock,
      0,
    );

    const categoryBreakdown = await this.prisma.category.findMany({
      include: {
        products: {
          where: { isActive: true },
          select: { qtyInStock: true, unitPrice: true },
        },
      },
    });

    return {
      totalProducts,
      lowStockCount: lowStockItems.length,
      outOfStockCount: outOfStock.length,
      totalStockValue,
      lowStockItems: lowStockItems.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        qtyInStock: p.qtyInStock,
        minStockLevel: p.minStockLevel,
        unit: p.unit,
      })),
      recentMovements: movements.length,
      categoryBreakdown: categoryBreakdown.map((c) => ({
        name: c.name,
        productCount: c.products.length,
        totalValue: c.products.reduce(
          (s, p) => s + Number(p.unitPrice) * p.qtyInStock,
          0,
        ),
      })),
    };
  }
}

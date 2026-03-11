import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding RS Abimbola — WAMCO & Unilever Distributor\n");

  // ── Clear existing data ──────────────────────────────────────────────
  await prisma.stockMovement.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.truck.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.user.deleteMany();
  console.log("  🗑  Cleared old data\n");

  // ── Users ────────────────────────────────────────────────────────────
  const users = [
    {
      name: "System Administrator",
      email: "admin@rsabimbola.com",
      phone: "+2348000000001",
      password: "Admin@1234",
      role: "ADMIN",
    },
    {
      name: "Adaora Eze",
      email: "warehouse@rsabimbola.com",
      phone: "+2348000000002",
      password: "Warehouse@1234",
      role: "WAREHOUSE",
    },
    {
      name: "Emeka Okafor",
      email: "driver1@rsabimbola.com",
      phone: "+2348000000003",
      password: "Driver@1234",
      role: "DRIVER",
    },
    {
      name: "Chidi Nwosu",
      email: "driver2@rsabimbola.com",
      phone: "+2348000000004",
      password: "Driver@1234",
      role: "DRIVER",
    },
    {
      name: "Fatima Bello",
      email: "driver3@rsabimbola.com",
      phone: "+2348000000005",
      password: "Driver@1234",
      role: "DRIVER",
    },
    {
      name: "BuildRight Supermart",
      email: "customer1@rsabimbola.com",
      phone: "+2348000000006",
      password: "Customer@1234",
      role: "CUSTOMER",
    },
    {
      name: "Zenith Stores Ltd",
      email: "customer2@rsabimbola.com",
      phone: "+2348000000007",
      password: "Customer@1234",
      role: "CUSTOMER",
    },
    {
      name: "HomeBase Superstore",
      email: "customer3@rsabimbola.com",
      phone: "+2348000000008",
      password: "Customer@1234",
      role: "CUSTOMER",
    },
  ];

  for (const u of users) {
    await prisma.user.create({
      data: {
        name: u.name,
        email: u.email,
        phone: u.phone,
        passwordHash: await bcrypt.hash(u.password, 12),
        role: u.role as any,
        isActive: true,
      },
    });
    console.log(`  ✅ ${u.role.padEnd(12)} → ${u.email}`);
  }

  // ── Categories ───────────────────────────────────────────────────────
  const cats: Record<string, any> = {};
  for (const name of [
    "Oral Care",
    "Skin Care",
    "Hair Care",
    "Deodorants",
    "Home Care",
    "Foods & Spreads",
    "Dairy & Milk",
  ]) {
    cats[name] = await prisma.category.create({ data: { name } });
  }
  console.log("\n  ✅ 7 categories created");

  // ── Products ─────────────────────────────────────────────────────────
  const C = cats;
  const products = [
    // ORAL CARE
    {
      sku: "OC-CLU-001",
      name: "Close Up Red Hot Gel Toothpaste 225g",
      categoryId: C["Oral Care"].id,
      unitPrice: 1200,
      qtyInStock: 3600,
      minStockLevel: 500,
      unit: "pcs",
      warehouseLocation: "Rack A-01",
      barcode: "6001087379884",
    },
    {
      sku: "OC-CLU-002",
      name: "Close Up Deep Action Toothpaste 75ml",
      categoryId: C["Oral Care"].id,
      unitPrice: 450,
      qtyInStock: 5000,
      minStockLevel: 800,
      unit: "pcs",
      warehouseLocation: "Rack A-02",
      barcode: "6001087379885",
    },
    {
      sku: "OC-PEP-001",
      name: "Pepsodent Toothpaste 190g",
      categoryId: C["Oral Care"].id,
      unitPrice: 900,
      qtyInStock: 4200,
      minStockLevel: 600,
      unit: "pcs",
      warehouseLocation: "Rack A-03",
      barcode: "6001087246015",
    },
    {
      sku: "OC-PEP-002",
      name: "Pepsodent Toothpaste 75ml",
      categoryId: C["Oral Care"].id,
      unitPrice: 380,
      qtyInStock: 6000,
      minStockLevel: 1000,
      unit: "pcs",
      warehouseLocation: "Rack A-04",
      barcode: "6001087246016",
    },
    {
      sku: "OC-PEP-003",
      name: "Pepsodent Toothbrush Medium",
      categoryId: C["Oral Care"].id,
      unitPrice: 350,
      qtyInStock: 4800,
      minStockLevel: 600,
      unit: "pcs",
      warehouseLocation: "Rack A-05",
      barcode: "6001087246020",
    },
    // SKIN CARE
    {
      sku: "SC-DOV-001",
      name: "Dove Beauty Bar Soap 100g",
      categoryId: C["Skin Care"].id,
      unitPrice: 700,
      qtyInStock: 7200,
      minStockLevel: 1000,
      unit: "pcs",
      warehouseLocation: "Rack B-01",
      barcode: "6001087048011",
    },
    {
      sku: "SC-DOV-002",
      name: "Dove Body Lotion 400ml",
      categoryId: C["Skin Care"].id,
      unitPrice: 3200,
      qtyInStock: 1800,
      minStockLevel: 300,
      unit: "pcs",
      warehouseLocation: "Rack B-02",
      barcode: "6001087048012",
    },
    {
      sku: "SC-LUX-001",
      name: "Lux Soft Rose Soap 125g",
      categoryId: C["Skin Care"].id,
      unitPrice: 450,
      qtyInStock: 9600,
      minStockLevel: 1200,
      unit: "pcs",
      warehouseLocation: "Rack B-03",
      barcode: "6001087063303",
    },
    {
      sku: "SC-LUX-002",
      name: "Lux Creamy Perfection Soap 125g",
      categoryId: C["Skin Care"].id,
      unitPrice: 450,
      qtyInStock: 8400,
      minStockLevel: 1200,
      unit: "pcs",
      warehouseLocation: "Rack B-04",
      barcode: "6001087063304",
    },
    {
      sku: "SC-LFB-001",
      name: "Lifebuoy Total 10 Soap 100g",
      categoryId: C["Skin Care"].id,
      unitPrice: 380,
      qtyInStock: 10800,
      minStockLevel: 1500,
      unit: "pcs",
      warehouseLocation: "Rack B-05",
      barcode: "6001087032201",
    },
    {
      sku: "SC-LFB-002",
      name: "Lifebuoy Handwash 250ml",
      categoryId: C["Skin Care"].id,
      unitPrice: 1100,
      qtyInStock: 3600,
      minStockLevel: 500,
      unit: "pcs",
      warehouseLocation: "Rack B-06",
      barcode: "6001087032210",
    },
    {
      sku: "SC-VAS-001",
      name: "Vaseline Intensive Care Lotion 400ml",
      categoryId: C["Skin Care"].id,
      unitPrice: 2800,
      qtyInStock: 2400,
      minStockLevel: 400,
      unit: "pcs",
      warehouseLocation: "Rack B-07",
      barcode: "6001087501001",
    },
    {
      sku: "SC-VAS-002",
      name: "Vaseline Petroleum Jelly 100ml",
      categoryId: C["Skin Care"].id,
      unitPrice: 950,
      qtyInStock: 4800,
      minStockLevel: 600,
      unit: "pcs",
      warehouseLocation: "Rack B-08",
      barcode: "6001087501002",
    },
    {
      sku: "SC-PRS-001",
      name: "Pears Transparent Soap 125g",
      categoryId: C["Skin Care"].id,
      unitPrice: 520,
      qtyInStock: 6000,
      minStockLevel: 800,
      unit: "pcs",
      warehouseLocation: "Rack B-09",
      barcode: "6001087088001",
    },
    // HAIR CARE
    {
      sku: "HC-SUN-001",
      name: "Sunsilk Shampoo Stunning Black Shine 320ml",
      categoryId: C["Hair Care"].id,
      unitPrice: 2200,
      qtyInStock: 2400,
      minStockLevel: 400,
      unit: "pcs",
      warehouseLocation: "Rack C-01",
      barcode: "6001087421101",
    },
    {
      sku: "HC-SUN-002",
      name: "Sunsilk Shampoo Soft & Smooth 320ml",
      categoryId: C["Hair Care"].id,
      unitPrice: 2200,
      qtyInStock: 2400,
      minStockLevel: 400,
      unit: "pcs",
      warehouseLocation: "Rack C-02",
      barcode: "6001087421102",
    },
    {
      sku: "HC-SUN-003",
      name: "Sunsilk Conditioner 320ml",
      categoryId: C["Hair Care"].id,
      unitPrice: 2200,
      qtyInStock: 1800,
      minStockLevel: 300,
      unit: "pcs",
      warehouseLocation: "Rack C-03",
      barcode: "6001087421110",
    },
    {
      sku: "HC-TRS-001",
      name: "TRESemmé Shampoo Smooth & Shine 400ml",
      categoryId: C["Hair Care"].id,
      unitPrice: 3500,
      qtyInStock: 1200,
      minStockLevel: 200,
      unit: "pcs",
      warehouseLocation: "Rack C-04",
      barcode: "6001087455001",
    },
    {
      sku: "HC-TRS-002",
      name: "TRESemmé Conditioner 400ml",
      categoryId: C["Hair Care"].id,
      unitPrice: 3500,
      qtyInStock: 1200,
      minStockLevel: 200,
      unit: "pcs",
      warehouseLocation: "Rack C-05",
      barcode: "6001087455002",
    },
    // DEODORANTS
    {
      sku: "DE-REX-001",
      name: "Rexona Women Roll-On 50ml",
      categoryId: C["Deodorants"].id,
      unitPrice: 1800,
      qtyInStock: 3600,
      minStockLevel: 500,
      unit: "pcs",
      warehouseLocation: "Rack D-01",
      barcode: "6001087311001",
    },
    {
      sku: "DE-REX-002",
      name: "Rexona Men Roll-On 50ml",
      categoryId: C["Deodorants"].id,
      unitPrice: 1800,
      qtyInStock: 3600,
      minStockLevel: 500,
      unit: "pcs",
      warehouseLocation: "Rack D-02",
      barcode: "6001087311002",
    },
    {
      sku: "DE-REX-003",
      name: "Rexona Women Spray 200ml",
      categoryId: C["Deodorants"].id,
      unitPrice: 2800,
      qtyInStock: 2400,
      minStockLevel: 400,
      unit: "pcs",
      warehouseLocation: "Rack D-03",
      barcode: "6001087311010",
    },
    {
      sku: "DE-AXE-001",
      name: "Axe Dark Temptation Body Spray 150ml",
      categoryId: C["Deodorants"].id,
      unitPrice: 3200,
      qtyInStock: 1800,
      minStockLevel: 300,
      unit: "pcs",
      warehouseLocation: "Rack D-04",
      barcode: "6001087322001",
    },
    {
      sku: "DE-AXE-002",
      name: "Axe Africa Body Spray 150ml",
      categoryId: C["Deodorants"].id,
      unitPrice: 3200,
      qtyInStock: 1800,
      minStockLevel: 300,
      unit: "pcs",
      warehouseLocation: "Rack D-05",
      barcode: "6001087322002",
    },
    // HOME CARE
    {
      sku: "HM-OMO-001",
      name: "OMO Multi-Active Washing Powder 1kg",
      categoryId: C["Home Care"].id,
      unitPrice: 2400,
      qtyInStock: 4800,
      minStockLevel: 600,
      unit: "pcs",
      warehouseLocation: "Bay E-01",
      barcode: "6001087211001",
    },
    {
      sku: "HM-OMO-002",
      name: "OMO Multi-Active Washing Powder 500g",
      categoryId: C["Home Care"].id,
      unitPrice: 1300,
      qtyInStock: 7200,
      minStockLevel: 1000,
      unit: "pcs",
      warehouseLocation: "Bay E-02",
      barcode: "6001087211002",
    },
    {
      sku: "HM-OMO-003",
      name: "OMO Auto Washing Powder 1kg",
      categoryId: C["Home Care"].id,
      unitPrice: 2600,
      qtyInStock: 3600,
      minStockLevel: 500,
      unit: "pcs",
      warehouseLocation: "Bay E-03",
      barcode: "6001087211010",
    },
    {
      sku: "HM-SLT-001",
      name: "Sunlight Dish Washing Liquid 400ml",
      categoryId: C["Home Care"].id,
      unitPrice: 900,
      qtyInStock: 6000,
      minStockLevel: 800,
      unit: "pcs",
      warehouseLocation: "Bay E-04",
      barcode: "6001087232001",
    },
    {
      sku: "HM-SLT-002",
      name: "Sunlight Bar Soap 400g",
      categoryId: C["Home Care"].id,
      unitPrice: 550,
      qtyInStock: 9600,
      minStockLevel: 1200,
      unit: "pcs",
      warehouseLocation: "Bay E-05",
      barcode: "6001087232010",
    },
    {
      sku: "HM-SRF-001",
      name: "Surf Washing Powder 1kg",
      categoryId: C["Home Care"].id,
      unitPrice: 2000,
      qtyInStock: 3600,
      minStockLevel: 500,
      unit: "pcs",
      warehouseLocation: "Bay E-06",
      barcode: "6001087244001",
    },
    {
      sku: "HM-DOM-001",
      name: "Domestos Bleach 750ml",
      categoryId: C["Home Care"].id,
      unitPrice: 1600,
      qtyInStock: 2400,
      minStockLevel: 400,
      unit: "pcs",
      warehouseLocation: "Bay E-07",
      barcode: "6001087256001",
    },
    {
      sku: "HM-CIF-001",
      name: "Cif Cream Cleaner 500ml",
      categoryId: C["Home Care"].id,
      unitPrice: 1800,
      qtyInStock: 1800,
      minStockLevel: 300,
      unit: "pcs",
      warehouseLocation: "Bay E-08",
      barcode: "6001087267001",
    },
    // FOODS & SPREADS
    {
      sku: "FD-KNR-001",
      name: "Knorr Chicken Cubes (8g x 50)",
      categoryId: C["Foods & Spreads"].id,
      unitPrice: 1100,
      qtyInStock: 12000,
      minStockLevel: 2000,
      unit: "packs",
      warehouseLocation: "Bay F-01",
      barcode: "6001087188001",
    },
    {
      sku: "FD-KNR-002",
      name: "Knorr Tomato Cubes (8g x 50)",
      categoryId: C["Foods & Spreads"].id,
      unitPrice: 1100,
      qtyInStock: 10000,
      minStockLevel: 1500,
      unit: "packs",
      warehouseLocation: "Bay F-02",
      barcode: "6001087188002",
    },
    {
      sku: "FD-KNR-003",
      name: "Knorr Stew Pot Mix 75g",
      categoryId: C["Foods & Spreads"].id,
      unitPrice: 850,
      qtyInStock: 8000,
      minStockLevel: 1200,
      unit: "pcs",
      warehouseLocation: "Bay F-03",
      barcode: "6001087188010",
    },
    {
      sku: "FD-HLM-001",
      name: "Hellmann's Real Mayonnaise 430g",
      categoryId: C["Foods & Spreads"].id,
      unitPrice: 2800,
      qtyInStock: 1200,
      minStockLevel: 200,
      unit: "pcs",
      warehouseLocation: "Bay F-04",
      barcode: "6001087195001",
    },
    {
      sku: "FD-BBN-001",
      name: "Blue Band Margarine 250g",
      categoryId: C["Foods & Spreads"].id,
      unitPrice: 1400,
      qtyInStock: 4800,
      minStockLevel: 600,
      unit: "pcs",
      warehouseLocation: "Bay F-05",
      barcode: "6001087177001",
    },
    {
      sku: "FD-BBN-002",
      name: "Blue Band Margarine 500g",
      categoryId: C["Foods & Spreads"].id,
      unitPrice: 2600,
      qtyInStock: 3600,
      minStockLevel: 500,
      unit: "pcs",
      warehouseLocation: "Bay F-06",
      barcode: "6001087177002",
    },
    {
      sku: "FD-LIP-001",
      name: "Lipton Yellow Label Tea 100 Bags",
      categoryId: C["Foods & Spreads"].id,
      unitPrice: 2200,
      qtyInStock: 3600,
      minStockLevel: 500,
      unit: "pcs",
      warehouseLocation: "Bay F-07",
      barcode: "6001087166001",
    },
    {
      sku: "FD-LIP-002",
      name: "Lipton Yellow Label Tea 50 Bags",
      categoryId: C["Foods & Spreads"].id,
      unitPrice: 1200,
      qtyInStock: 4800,
      minStockLevel: 600,
      unit: "pcs",
      warehouseLocation: "Bay F-08",
      barcode: "6001087166002",
    },
    // DAIRY & MILK (WAMCO)
    {
      sku: "DY-PKM-001",
      name: "Peak Full Cream Milk Powder 360g",
      categoryId: C["Dairy & Milk"].id,
      unitPrice: 4800,
      qtyInStock: 2400,
      minStockLevel: 400,
      unit: "pcs",
      warehouseLocation: "Bay G-01",
      barcode: "5900951267001",
    },
    {
      sku: "DY-PKM-002",
      name: "Peak Full Cream Milk Powder 900g",
      categoryId: C["Dairy & Milk"].id,
      unitPrice: 10500,
      qtyInStock: 1200,
      minStockLevel: 200,
      unit: "pcs",
      warehouseLocation: "Bay G-02",
      barcode: "5900951267002",
    },
    {
      sku: "DY-PKM-003",
      name: "Peak Evaporated Milk 160g Tin",
      categoryId: C["Dairy & Milk"].id,
      unitPrice: 750,
      qtyInStock: 9600,
      minStockLevel: 1500,
      unit: "tins",
      warehouseLocation: "Bay G-03",
      barcode: "5900951267010",
    },
    {
      sku: "DY-PKM-004",
      name: "Peak Evaporated Milk 410g Tin",
      categoryId: C["Dairy & Milk"].id,
      unitPrice: 1800,
      qtyInStock: 4800,
      minStockLevel: 800,
      unit: "tins",
      warehouseLocation: "Bay G-04",
      barcode: "5900951267011",
    },
    {
      sku: "DY-3CM-001",
      name: "Three Crowns Full Cream Milk 360g",
      categoryId: C["Dairy & Milk"].id,
      unitPrice: 4200,
      qtyInStock: 2400,
      minStockLevel: 400,
      unit: "pcs",
      warehouseLocation: "Bay G-05",
      barcode: "5900951288001",
    },
    {
      sku: "DY-3CM-002",
      name: "Three Crowns Evaporated Milk 160g Tin",
      categoryId: C["Dairy & Milk"].id,
      unitPrice: 700,
      qtyInStock: 7200,
      minStockLevel: 1200,
      unit: "tins",
      warehouseLocation: "Bay G-06",
      barcode: "5900951288010",
    },
    {
      sku: "DY-3CM-003",
      name: "Three Crowns Evaporated Milk 410g Tin",
      categoryId: C["Dairy & Milk"].id,
      unitPrice: 1650,
      qtyInStock: 4800,
      minStockLevel: 800,
      unit: "tins",
      warehouseLocation: "Bay G-07",
      barcode: "5900951288011",
    },
  ];

  for (const p of products) {
    await prisma.product.create({ data: p });
  }
  console.log(`  ✅ ${products.length} products seeded`);

  // ── Trucks ───────────────────────────────────────────────────────────
  const drivers = await prisma.user.findMany({ where: { role: "DRIVER" } });
  const trucks = [
    {
      truckCode: "TRK-01",
      plateNumber: "LND-482-AE",
      driverId: drivers[0]?.id,
    },
    {
      truckCode: "TRK-02",
      plateNumber: "ABJ-219-KA",
      driverId: drivers[1]?.id,
    },
    {
      truckCode: "TRK-03",
      plateNumber: "KAN-774-BC",
      driverId: drivers[2]?.id,
    },
    { truckCode: "TRK-04", plateNumber: "PH-331-RV" },
    { truckCode: "TRK-05", plateNumber: "KDN-555-NW" },
  ];
  for (const t of trucks) {
    await prisma.truck.create({ data: { ...t, fuelLevel: 100 } });
  }
  console.log("  ✅ 5 trucks seeded\n");
  console.log("─".repeat(60));
  console.log("✅ Database ready!\n");
  console.log("  admin@rsabimbola.com     → Admin@1234");
  console.log("  warehouse@rsabimbola.com → Warehouse@1234");
  console.log("  driver1@rsabimbola.com   → Driver@1234");
  console.log("  customer1@rsabimbola.com → Customer@1234\n");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

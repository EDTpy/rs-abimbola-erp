import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// High quality Unsplash images by category
const categoryImages: Record<string, string[]> = {
  "Oral Care": [
    "https://sbbeauty.com.ng/cdn/shop/products/close-up-deep-action-toothpaste.jpg?v=1618906936",
    "https://images.unsplash.com/photo-1559757175-5700dde675bc?w=400&q=80",
    "https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=400&q=80",
    "https://images.unsplash.com/photo-1628515170519-4eb7f9b72de2?w=400&q=80",
    "https://images.unsplash.com/photo-1576613109753-27804de2cce8?w=400&q=80",
  ],
  "Skin Care": [
    "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&q=80",
    "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=400&q=80",
    "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=400&q=80",
    "https://images.unsplash.com/photo-1612817288484-6f916006741a?w=400&q=80",
    "https://images.unsplash.com/photo-1570194065650-d99fb4ee0a36?w=400&q=80",
    "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=400&q=80",
    "https://images.unsplash.com/photo-1601049676869-702ea24cfd58?w=400&q=80",
    "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400&q=80",
    "https://images.unsplash.com/photo-1631390163831-10d9e7e8a0f5?w=400&q=80",
  ],
  "Hair Care": [
    "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&q=80",
    "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&q=80",
    "https://images.unsplash.com/photo-1585751119414-ef2636f8aede?w=400&q=80",
    "https://images.unsplash.com/photo-1526045612212-70caf35c14df?w=400&q=80",
    "https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=400&q=80",
  ],
  Deodorants: [
    "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=400&q=80",
    "https://images.unsplash.com/photo-1625772452859-1c03d5bf1137?w=400&q=80",
    "https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=400&q=80",
    "https://images.unsplash.com/photo-1614859324967-bdf413c35f1b?w=400&q=80",
    "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&q=80",
  ],
  "Home Care": [
    "https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400&q=80",
    "https://images.unsplash.com/photo-1563453392212-326f5e854473?w=400&q=80",
    "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80",
    "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80",
    "https://images.unsplash.com/photo-1527515545081-5db817172677?w=400&q=80",
    "https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=400&q=80",
    "https://images.unsplash.com/photo-1607006483224-8bd1bc67b862?w=400&q=80",
    "https://images.unsplash.com/photo-1584813470613-5b1c1cad3d69?w=400&q=80",
  ],
  "Foods & Spreads": [
    "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&q=80",
    "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&q=80",
    "https://images.unsplash.com/photo-1606923829579-0cb981a83e2e?w=400&q=80",
    "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=400&q=80",
    "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400&q=80",
    "https://images.unsplash.com/photo-1587334274328-64186a80aeee?w=400&q=80",
    "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=400&q=80",
    "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&q=80",
  ],
  "Dairy & Milk": [
    "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80",
    "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&q=80",
    "https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400&q=80",
    "https://images.unsplash.com/photo-1618164435735-413d3b066c9a?w=400&q=80",
    "https://images.unsplash.com/photo-1587486913049-53fc88980cfc?w=400&q=80",
    "https://images.unsplash.com/photo-1559598467-f8b76c8155d0?w=400&q=80",
    "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=400&q=80",
  ],
};

async function main() {
  console.log("🖼️  Updating product images with Unsplash photos...\n");

  const products = await prisma.product.findMany({
    include: { category: true },
    orderBy: { createdAt: "asc" },
  });

  // Group by category and assign images in order
  const categoryCounters: Record<string, number> = {};
  let updated = 0;

  for (const product of products) {
    const catName = product.category?.name;
    if (!catName || !categoryImages[catName]) {
      console.log(`⚠️  No images for category: ${catName}`);
      continue;
    }

    const images = categoryImages[catName];
    const counter = categoryCounters[catName] || 0;
    const imageUrl = images[counter % images.length];
    categoryCounters[catName] = counter + 1;

    await prisma.product.update({
      where: { id: product.id },
      data: { imageUrl },
    });
    console.log(`✅ ${product.name}`);
    updated++;
  }

  console.log(`\n✨ Done! Updated ${updated} products.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

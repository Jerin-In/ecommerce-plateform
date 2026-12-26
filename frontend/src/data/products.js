export const CATEGORIES = [
  "All",
  "Electronics",
  "Fashion",
  "Home",
  "Beauty",
  "Sports",
  "Books",
  "Groceries",
  "Toys",
];

export const COUPONS = [
  {
    code: "WELCOME10",
    label: "10% off (up to ₹500)",
    type: "percent",
    value: 10,
    maxDiscount: 500,
    minOrder: 0,
  },
  {
    code: "SAVE200",
    label: "Flat ₹200 off (min ₹1,499)",
    type: "flat",
    value: 200,
    minOrder: 1499,
  },
  {
    code: "MEGA20",
    label: "20% off (min ₹3,000, up to ₹1,000)",
    type: "percent",
    value: 20,
    maxDiscount: 1000,
    minOrder: 3000,
  },
  {
    code: "FREESHIP",
    label: "Free delivery on any order",
    type: "shipping",
    value: 0,
    minOrder: 0,
  },
];

export function evaluateCoupon(code, subtotal) {
  const cleaned = (code || "").trim().toUpperCase();
  if (!cleaned) {
    return { valid: false, error: "Enter a coupon code." };
  }

  const coupon = COUPONS.find((item) => item.code === cleaned);
  if (!coupon) {
    return {
      valid: false,
      error: "Invalid coupon code. Try WELCOME10, SAVE200, MEGA20, or FREESHIP.",
    };
  }

  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      error: `Minimum order ₹${coupon.minOrder.toLocaleString("en-IN")} required for ${coupon.code}.`,
    };
  }

  let discount = 0;
  if (coupon.type === "flat") {
    discount = Math.min(coupon.value, subtotal);
  } else if (coupon.type === "percent") {
    discount = Math.round((subtotal * coupon.value) / 100);
    if (coupon.maxDiscount) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  }

  return {
    valid: true,
    coupon,
    discount,
    freeShipping: coupon.type === "shipping",
  };
}

// Original 8 featured products kept stable for existing cart/order compatibility
const baseProducts = [
  {
    id: 1,
    name: "Wireless Headphones",
    brand: "AudioMax",
    seller: "TechZone India",
    category: "Electronics",
    price: 2499,
    oldPrice: 3999,
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
    rating: 4.8,
    reviewCount: 1248,
    stock: 18,
    tag: "Best Seller",
    freeDelivery: true,
    variants: ["Matte Black", "Silver Mist", "Ocean Blue"],
    description:
      "Over-ear Bluetooth 5.3 wireless headphones with active noise cancellation, 40-hour battery life, and fast USB-C charging.",
    highlights: [
      "40-hour battery backup on a single charge",
      "Active Noise Cancellation (ANC)",
      "Soft memory-foam ear cushions",
      "1-year manufacturer warranty",
    ],
  },
  {
    id: 2,
    name: "Smart Watch",
    brand: "PulseTech",
    seller: "GadgetHub Official",
    category: "Electronics",
    price: 1899,
    oldPrice: 2999,
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
    rating: 4.6,
    reviewCount: 842,
    stock: 9,
    tag: "Trending",
    freeDelivery: true,
    variants: ["Midnight Black", "Rose Gold", "Slate Grey"],
    description:
      "AMOLED fitness smartwatch with heart-rate tracking, SpO2 monitoring, Bluetooth calling, and IP68 water resistance.",
    highlights: [
      "1.43-inch bright AMOLED display",
      "100+ sports & fitness modes",
      "7-day typical battery life",
      "IP68 dust & water resistant",
    ],
  },
  {
    id: 3,
    name: "Running Shoes",
    brand: "StridePro",
    seller: "FitWear Store",
    category: "Fashion",
    price: 1599,
    oldPrice: 2499,
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
    rating: 4.4,
    reviewCount: 615,
    stock: 4,
    tag: "Deal of the Day",
    freeDelivery: true,
    variants: ["UK 7", "UK 8", "UK 9", "UK 10"],
    description:
      "Lightweight breathable mesh running shoes with responsive EVA foam cushioning for daily jogging and gym sessions.",
    highlights: [
      "Breathable engineered knit upper",
      "Shock-absorbing EVA midsole",
      "High-grip rubber outsole",
      "10-day easy size exchange",
    ],
  },
  {
    id: 4,
    name: "Travel Backpack",
    brand: "NomadGear",
    seller: "UrbanCarry Co.",
    category: "Fashion",
    price: 999,
    oldPrice: 1499,
    image:
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600",
    rating: 4.4,
    reviewCount: 493,
    stock: 22,
    tag: "Value Pick",
    freeDelivery: true,
    variants: ["Charcoal", "Navy", "Olive"],
    description:
      "Water-resistant 32L laptop and travel backpack with padded 16-inch sleeve, USB port pass-through, and ergonomic straps.",
    highlights: [
      "Fits laptops up to 16 inches",
      "Water-resistant Oxford fabric",
      "Hidden anti-theft back pocket",
      "Lightweight 680g build",
    ],
  },
  {
    id: 5,
    name: "Coffee Maker",
    brand: "BrewCraft",
    seller: "AuraHome Direct",
    category: "Home",
    price: 3299,
    oldPrice: 4499,
    image:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600",
    rating: 4.3,
    reviewCount: 318,
    stock: 6,
    tag: "Top Rated",
    freeDelivery: true,
    variants: ["Obsidian", "Stainless Steel"],
    description:
      "Programmable 6-cup drip coffee maker with reusable mesh filter, keep-warm plate, and auto shut-off safety.",
    highlights: [
      "Brews 6 rich cups in 7 minutes",
      "Eco-friendly reusable filter basket",
      "Anti-drip pause-and-serve valve",
      "Easy-clean glass carafe",
    ],
  },
  {
    id: 6,
    name: "Desk Lamp",
    brand: "LumaNest",
    seller: "AuraHome Direct",
    category: "Home",
    price: 799,
    oldPrice: 1199,
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600",
    rating: 4.3,
    reviewCount: 274,
    stock: 31,
    tag: "Budget Buy",
    freeDelivery: false,
    variants: ["Warm White", "Matte Black"],
    description:
      "Eye-care LED study desk lamp with 3 color modes, stepless touch dimming, and flexible gooseneck arm.",
    highlights: [
      "3 color temperatures (3000K–6000K)",
      "Flicker-free eye protection LEDs",
      "Touch brightness control",
      "Low 8W power consumption",
    ],
  },
  {
    id: 7,
    name: "Gaming Controller",
    brand: "NexPlay",
    seller: "TechZone India",
    category: "Electronics",
    price: 2199,
    oldPrice: 2999,
    image:
      "https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=600",
    rating: 4.8,
    reviewCount: 956,
    stock: 3,
    tag: "Hot Deal",
    freeDelivery: true,
    variants: ["Cosmic White", "Stealth Black"],
    description:
      "Wireless dual-vibration gamepad compatible with PC, Android, and consoles with Hall-effect analog triggers.",
    highlights: [
      "Ultra-low latency 2.4GHz + Bluetooth",
      "Precision Hall-effect triggers",
      "Dual haptic feedback motors",
      "18-hour rechargeable battery",
    ],
  },
  {
    id: 8,
    name: "Skincare Set",
    brand: "GlowLab",
    seller: "PureCare Essentials",
    category: "Beauty",
    price: 1299,
    oldPrice: 1799,
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600",
    rating: 4.5,
    reviewCount: 530,
    stock: 15,
    tag: "Best Seller",
    freeDelivery: true,
    variants: ["Normal Skin", "Dry Skin", "Oily Skin"],
    description:
      "4-step daily skincare kit featuring gentle cleanser, Vitamin C serum, hyaluronic moisturizer, and SPF 50 sunscreen.",
    highlights: [
      "Dermatologically tested formula",
      "Paraben & sulfate free",
      "Suitable for daily AM/PM routine",
      "Cruelty-free ingredients",
    ],
  },
];

// Deterministic catalog blueprints for unlimited product generation
const CATEGORY_BLUEPRINTS = {
  Electronics: {
    brands: ["AudioMax", "PulseTech", "NexPlay", "VoltEdge", "SonicWave", "CoreByte"],
    sellers: ["TechZone India", "GadgetHub Official", "ByteMart", "ElectroPrime"],
    items: [
      "Bluetooth Earbuds",
      "Mechanical Keyboard",
      "Wireless Mouse",
      "Portable SSD 1TB",
      "USB-C Fast Charger",
      "Noise-Cancelling Headset",
      "Portable Bluetooth Speaker",
      "Full HD Webcam",
      "Power Bank 20000mAh",
      "Smart LED Strip Kit",
    ],
    variants: [
      ["Black", "White", "Blue"],
      ["Standard", "Pro Edition"],
      ["64GB", "128GB", "256GB"],
    ],
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
      "https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=600",
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600",
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600",
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600",
    ],
    priceRange: [699, 8999],
  },
  Fashion: {
    brands: ["StridePro", "NomadGear", "VeloWear", "KnitHaus", "UrbanLoft", "TrailMark"],
    sellers: ["FitWear Store", "UrbanCarry Co.", "StyleSphere", "MetroApparel"],
    items: [
      "Cotton Hoodie",
      "Casual Sneakers",
      "Slim Fit Denim Jacket",
      "Classic Analog Watch",
      "Polarized Sunglasses",
      "Canvas Tote Bag",
      "Leather Wallet",
      "Athletic Track Pants",
      "Oxford Formal Shirt",
      "Weekend Duffle Bag",
    ],
    variants: [
      ["S", "M", "L", "XL"],
      ["Black", "Navy", "Beige"],
      ["UK 7", "UK 8", "UK 9", "UK 10"],
    ],
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600",
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600",
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600",
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600",
    ],
    priceRange: [499, 4499],
  },
  Home: {
    brands: ["AuraHome", "LumaNest", "BrewCraft", "CozyLiving", "PureSpace", "CraftOak"],
    sellers: ["AuraHome Direct", "HomeVibe India", "KitchenCraft", "LivingEssentials"],
    items: [
      "Ceramic Mug Set",
      "Aroma Diffuser",
      "Insulated Flask 1L",
      "Bamboo Organizer",
      "Non-Stick Skillet",
      "Memory Foam Pillow",
      "Smart Table Clock",
      "Cotton Bedsheet Set",
      "French Press Maker",
      "Air Purifier Filter",
    ],
    variants: [
      ["Ivory", "Charcoal", "Terracotta"],
      ["Pack of 2", "Pack of 4"],
      ["Small", "Medium", "Large"],
    ],
    images: [
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600",
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600",
      "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600",
      "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=600",
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600",
    ],
    priceRange: [399, 5999],
  },
  Beauty: {
    brands: ["GlowLab", "VelvetSkin", "PureBotanix", "AromaBloom", "DermaCare", "SilkAura"],
    sellers: ["PureCare Essentials", "BeautyVault", "LuxeGlow Store"],
    items: [
      "Vitamin C Face Serum",
      "Hydrating Gel Cream",
      "Herbal Shampoo 500ml",
      "SPF 50 Sunscreen",
      "Rosewater Facial Mist",
      "Matte Lip Tint Trio",
      "Argan Hair Oil",
      "Charcoal Clay Mask",
      "Botanical Body Lotion",
      "Essential Oil Combo",
    ],
    variants: [
      ["50 ml", "100 ml"],
      ["Normal Skin", "Dry Skin", "Oily Skin"],
      ["Classic", "Sensitive"],
    ],
    images: [
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600",
      "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=600",
      "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600",
      "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600",
    ],
    priceRange: [299, 2499],
  },
  Sports: {
    brands: ["FitCore", "ApexGym", "EnduraPro", "ZenFlex", "PeakRun", "IronGrip"],
    sellers: ["FitWear Store", "ActiveLife Hub", "ProSport India"],
    items: [
      "Non-Slip Yoga Mat",
      "Adjustable Dumbbells",
      "Resistance Bands Set",
      "Steel Skipping Rope",
      "Insulated Gym Shaker",
      "Badminton Racket Pair",
      "Foam Massage Roller",
      "Cycling Gloves",
      "Training Duffel",
      "Sports Knee Support",
    ],
    variants: [
      ["Black", "Blue", "Teal"],
      ["Light", "Medium", "Heavy"],
      ["Single", "Pair"],
    ],
    images: [
      "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600",
      "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600",
      "https://images.unsplash.com/photo-1599058917212-d750089bc07e?w=600",
    ],
    priceRange: [349, 4999],
  },
  Books: {
    brands: ["PageCraft", "MindPress", "TechReads", "Storyline", "EduCore", "InkHouse"],
    sellers: ["BookBazaar", "ReaderClub India", "CampusBooks"],
    items: [
      "System Design Handbook",
      "JavaScript Deep Dive",
      "Atomic Habits Guide",
      "Clean Architecture Manual",
      "Python Automation Kit",
      "Startup Playbook",
      "UI/UX Design Patterns",
      "Algorithms Illustrated",
      "Product Strategy Notes",
      "Focus & Productivity",
    ],
    variants: [
      ["Paperback", "Hardcover"],
      ["Standard Edition", "Annotated Edition"],
    ],
    images: [
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600",
      "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600",
      "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=600",
    ],
    priceRange: [249, 1499],
  },
  Groceries: {
    brands: ["FarmFresh", "OrganicRoot", "PureHarvest", "GreenPantry", "SpiceTrail", "NutriBox"],
    sellers: ["MarketHub Fresh", "DailyBasket", "OrganicIndia Mart"],
    items: [
      "Cold-Pressed Coconut Oil",
      "Raw Forest Honey 500g",
      "Roasted Almonds Pack",
      "Assam Loose Leaf Tea",
      "Filter Coffee Powder",
      "Organic Chia Seeds",
      "Trail Mix Superpack",
      "Extra Virgin Olive Oil",
      "Dark Chocolate 70%",
      "Spiced Cashew Tin",
    ],
    variants: [
      ["250 g", "500 g", "1 kg"],
      ["Pack of 1", "Pack of 2"],
    ],
    images: [
      "https://images.unsplash.com/photo-1542838132-92c53300491e?w=600",
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600",
      "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600",
    ],
    priceRange: [199, 1299],
  },
  Toys: {
    brands: ["PlayNest", "BrickCraft", "WonderKid", "RoboFun", "PuzzleBox", "TinySpark"],
    sellers: ["ToyKingdom", "FunLab Store", "KidsZone India"],
    items: [
      "STEM Robot Building Kit",
      "Wooden Chess Set",
      "Magnetic Tile Blocks",
      "RC Stunt Car",
      "Speed Cube 3x3 Pro",
      "Creative Art Sketch Kit",
      "Family Board Game",
      "Solar Science Kit",
      "Plush Astronaut Toy",
      "Mini Drone Trainer",
    ],
    variants: [
      ["Classic Pack", "Deluxe Pack"],
      ["Ages 5+", "Ages 8+"],
    ],
    images: [
      "https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=600",
      "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=600",
      "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=600",
    ],
    priceRange: [349, 3499],
  },
};

const GENERATED_CATEGORIES = Object.keys(CATEGORY_BLUEPRINTS);
const EDITION_LABELS = [
  "Pro",
  "Lite",
  "Max",
  "Plus",
  "Prime",
  "Edge",
  "Air",
  "Ultra",
  "Studio",
  "Neo",
];
const TAGS = [
  "Best Seller",
  "Trending",
  "Deal of the Day",
  "New Arrival",
  "Top Rated",
  "Hot Deal",
  "Value Pick",
  "",
];

function seededRandom(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function createGeneratedProduct(id) {
  const index = id - baseProducts.length - 1;
  const category = GENERATED_CATEGORIES[index % GENERATED_CATEGORIES.length];
  const blueprint = CATEGORY_BLUEPRINTS[category];
  const r1 = seededRandom(id * 13);
  const r2 = seededRandom(id * 29);
  const r3 = seededRandom(id * 47);
  const r4 = seededRandom(id * 71);

  const brand = blueprint.brands[Math.floor(r1 * blueprint.brands.length)];
  const seller = blueprint.sellers[Math.floor(r2 * blueprint.sellers.length)];
  const itemName = blueprint.items[Math.floor(r3 * blueprint.items.length)];
  const edition = EDITION_LABELS[Math.floor(index / GENERATED_CATEGORIES.length) % EDITION_LABELS.length];
  const seriesNum = Math.floor(index / (GENERATED_CATEGORIES.length * EDITION_LABELS.length)) + 1;
  const name =
    seriesNum > 1
      ? `${brand} ${itemName} ${edition} ${seriesNum}`
      : `${brand} ${itemName} ${edition}`;

  const [minP, maxP] = blueprint.priceRange;
  const rawPrice = minP + Math.floor(r4 * (maxP - minP));
  const price = Math.max(99, Math.round(rawPrice / 50) * 50 - 1);
  const discountRate = 0.15 + Math.floor(r1 * 35) / 100;
  const oldPrice = Math.round(price / (1 - discountRate) / 50) * 50 - 1;

  const rating = Number((3.8 + r2 * 1.15).toFixed(1));
  const reviewCount = 25 + Math.floor(r3 * 2400);
  const stock = r4 < 0.08 ? 0 : r4 < 0.25 ? 2 + Math.floor(r1 * 4) : 10 + Math.floor(r2 * 45);
  const image = blueprint.images[Math.floor(r2 * blueprint.images.length)];
  const variants = blueprint.variants[Math.floor(r3 * blueprint.variants.length)];
  const tag = TAGS[Math.floor(r4 * TAGS.length)];

  return {
    id,
    name,
    brand,
    seller,
    category,
    price,
    oldPrice: Math.max(oldPrice, price + 100),
    image,
    rating,
    reviewCount,
    stock,
    tag,
    freeDelivery: price >= 799 || r1 > 0.35,
    variants,
    description: `${name} crafted by ${brand} and fulfilled by verified seller ${seller}. Built for everyday reliability, modern style, and great value.`,
    highlights: [
      `Authentic ${brand} product with warranty`,
      `Sold by verified MarketHub seller: ${seller}`,
      "7-day easy replacement policy",
      "Quality checked before dispatch",
    ],
  };
}

export function getInitialProducts(totalCount = 24) {
  const generatedCount = Math.max(0, totalCount - baseProducts.length);
  const extra = Array.from({ length: generatedCount }, (_, i) =>
    createGeneratedProduct(baseProducts.length + 1 + i)
  );
  return [...baseProducts, ...extra];
}

export function generateMoreProducts(currentLength, batchSize = 16) {
  return Array.from({ length: batchSize }, (_, i) =>
    createGeneratedProduct(currentLength + 1 + i)
  );
}

export default baseProducts;

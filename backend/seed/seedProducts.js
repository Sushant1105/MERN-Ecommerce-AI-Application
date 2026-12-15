// backend/seed/seedProducts.js
// Run with: npm run seed
// Idempotent: preserves existing products, users, carts, and orders.
// Only inserts products whose names do not already exist in MongoDB.
require('dotenv').config()
const connectDB = require('../config/db')
const User      = require('../models/User')
const Product   = require('../models/Product')

// Category color palette for reliable, valid placeholder product images
const categoryColors = {
  electronics: ['1e293b', '60a5fa'],
  clothing:    ['312e81', 'c7d2fe'],
  food:        ['422006', 'fde68a'],
  books:       ['14532d', 'bbf7d0'],
  home:        ['334155', 'e2e8f0'],
  sports:      ['7f1d1d', 'fecaca'],
  beauty:      ['701a75', 'f5d0fe'],
  toys:        ['7c2d12', 'fed7aa'],
  other:       ['3f3f46', 'e4e4e7'],
}

const img = (name, category) => {
  const [bg, fg] = categoryColors[category] || ['1e293b', 'ffffff']
  return `https://placehold.co/400x300/${bg}/${fg}?text=${encodeURIComponent(name)}`
}

// [name, description, price, category, stock, rating, numReviews]
const items = [
  // ── electronics (22) ──
  ['Wireless Noise Cancelling Headphones', 'Over-ear Bluetooth headphones with active noise cancellation and 30 hour battery life, great for travel and focus.', 8999, 'electronics', 40, 4.6, 184],
  ['Smartwatch with Heart Rate Monitor', 'Fitness smartwatch with heart rate, sleep tracking, step counter and a 7 day battery.', 4499, 'electronics', 60, 4.4, 215],
  ['Portable Bluetooth Speaker', 'Waterproof pocket speaker with deep bass, ideal for trips, parties and the beach.', 2499, 'electronics', 80, 4.5, 142],
  ['20000mAh Power Bank', 'Fast charging power bank that can charge a phone about 4 times, with dual USB ports.', 1799, 'electronics', 100, 4.3, 310],
  ['Mechanical Gaming Keyboard RGB', 'Mechanical keyboard with clicky switches and customizable RGB lighting for gamers.', 3299, 'electronics', 35, 4.7, 96],
  ['Wireless Gaming Mouse', 'Lightweight wireless mouse with 16000 DPI sensor and programmable buttons for gaming.', 1999, 'electronics', 50, 4.5, 128],
  ['Budget Laptop 15.6 inch Core i5 8GB', 'Everyday laptop with 8GB RAM and 512GB SSD, good for coding, college work and browsing.', 44999, 'electronics', 15, 4.4, 74],
  ['Smartphone 128GB 5G', 'Mid range 5G phone with 6.5 inch AMOLED display and a 50MP camera.', 19999, 'electronics', 45, 4.5, 260],
  ['Redmi Note 13 5G Smartphone', '5G Android smartphone with 120Hz AMOLED screen, 108MP camera, 6GB RAM and 128GB storage.', 16999, 'electronics', 52, 4.4, 340],
  ['OnePlus Nord CE 4 Lite Smartphone', 'Slim 5G smartphone featuring 5500mAh battery, 80W fast charging and 128GB storage.', 18499, 'electronics', 38, 4.5, 195],
  ['Budget 4G Smartphone 64GB', 'Reliable entry-level smartphone with 6.5 inch HD display, 5000mAh battery and dual SIM.', 8999, 'electronics', 70, 4.1, 150],
  ['Student Laptop 14 inch Ryzen 5 16GB', 'Thin and light student laptop with Ryzen 5 processor, 16GB RAM, 512GB NVMe SSD and backlit keyboard.', 47999, 'electronics', 20, 4.6, 88],
  ['Ultrabook Pro 14 inch Core i7 16GB', 'Premium metal-body ultrabook with 16GB RAM, 1TB SSD and 12 hour battery life for professionals.', 78999, 'electronics', 10, 4.8, 49],
  ['True Wireless Earbuds ANC', 'Compact Bluetooth 5.3 earbuds with active noise cancellation, mic for calls and 28 hour case battery.', 1799, 'electronics', 95, 4.3, 412],
  ['Wired Studio Headphones', 'Closed-back over-ear wired headphones with balanced audio for music production and editing.', 1599, 'electronics', 65, 4.4, 118],
  ['Neckband Bluetooth Headphones', 'Magnetic wireless neckband earphones with fast charge and sweat resistance for commuting and gym.', 1199, 'electronics', 110, 4.2, 275],
  ['24 inch Full HD IPS Monitor', '75Hz frameless IPS monitor with HDMI and VGA ports, ideal for coding and home office setups.', 9499, 'electronics', 28, 4.5, 134],
  ['USB-C 65W GaN Fast Charger', 'Compact multi-port GaN wall charger capable of charging laptops, tablets and smartphones.', 2199, 'electronics', 75, 4.6, 163],
  ['1TB Portable External SSD', 'High-speed USB 3.2 external solid state drive with shock-resistant aluminum casing.', 6999, 'electronics', 32, 4.7, 92],
  ['Full HD 1080p Webcam', 'Plug-and-play USB webcam with built-in noise-reducing microphone for video calls and streaming.', 1899, 'electronics', 55, 4.2, 87],
  ['Dual Band Wi-Fi 6 Router', 'High-speed wireless router with 4 external antennas and wide home coverage.', 3499, 'electronics', 40, 4.4, 109],
  ['10.1 inch Android Tablet 64GB', 'Entertainment and study tablet with crisp IPS display, quad speakers and 6000mAh battery.', 13999, 'electronics', 24, 4.3, 66],

  // ── clothing (16) ──
  ['Cotton Crew Neck T-Shirt', 'Soft breathable 100 percent cotton t-shirt for everyday wear.', 599, 'clothing', 150, 4.3, 320],
  ['Slim Fit Denim Jeans', 'Stretchable slim fit blue jeans that are comfortable all day.', 1499, 'clothing', 90, 4.4, 198],
  ['Waterproof Rain Jacket', 'Lightweight hooded jacket that keeps you dry in heavy rain and folds into its own pocket.', 2799, 'clothing', 40, 4.5, 84],
  ['Running Shoes', 'Cushioned lightweight running shoes with breathable mesh for daily training.', 3499, 'clothing', 70, 4.6, 245],
  ['Wool Winter Sweater', 'Warm knitted wool sweater to stay cozy in cold weather.', 1899, 'clothing', 55, 4.4, 91],
  ['Fleece Pullover Hoodie', 'Warm cotton-blend pullover hoodie with kangaroo pocket and adjustable drawstring hood.', 1299, 'clothing', 85, 4.5, 176],
  ['Formal Oxford Cotton Shirt', 'Crisp long-sleeve button-down shirt tailored for office wear and formal occasions.', 1399, 'clothing', 65, 4.3, 112],
  ['Chino Casual Trousers', 'Comfortable stretch cotton chinos suitable for smart-casual and office outfits.', 1599, 'clothing', 75, 4.4, 139],
  ['Sports Track Pants', 'Quick-dry athletic joggers with zippered side pockets for running and gym workouts.', 899, 'clothing', 120, 4.3, 204],
  ['Pack of 5 Ankle Socks', 'Breathable combed cotton cushioned ankle socks for sports and daily comfort.', 399, 'clothing', 200, 4.5, 380],
  ['Classic Canvas Sneakers', 'Versatile lace-up low-top canvas sneakers that pair easily with jeans and shorts.', 1199, 'clothing', 60, 4.2, 148],
  ['Polo Collar T-Shirt', 'Classic pique cotton polo t-shirt with ribbed collar for casual and semi-formal looks.', 799, 'clothing', 110, 4.3, 165],
  ['Denim Trucker Jacket', 'Timeless medium-wash denim jacket with button closure and twin chest pockets.', 2499, 'clothing', 35, 4.6, 77],
  ['Athletic Dry-Fit T-Shirt', 'Moisture-wicking lightweight sports tee designed to keep you cool during intense workouts.', 649, 'clothing', 130, 4.4, 190],
  ['Cotton Summer Shorts', 'Relaxed-fit breathable knee-length shorts with elastic waistband and deep pockets.', 699, 'clothing', 95, 4.2, 121],
  ['Unisex Baseball Cap', 'Adjustable cotton twill baseball cap for sun protection and casual outdoor style.', 349, 'clothing', 140, 4.3, 98],

  // ── food (14) ──
  ['Premium Dark Chocolate Box', 'Assorted 70 percent dark chocolates in a 500g gift box.', 899, 'food', 60, 4.7, 210],
  ['Organic Green Tea 40 Bags', 'Antioxidant rich organic green tea bags with a light fresh taste.', 449, 'food', 120, 4.5, 185],
  ['Single Origin Coffee Beans 500g', 'Medium roast arabica beans with chocolate and nutty notes, for espresso or filter coffee.', 699, 'food', 75, 4.7, 240],
  ['Mixed Dry Fruits Gift Box', 'Almonds, cashews, raisins and pistachios in a festive gift pack.', 1099, 'food', 50, 4.6, 154],
  ['Crunchy Peanut Butter 1kg', 'High protein peanut butter with no added sugar, loved by gym goers.', 399, 'food', 110, 4.6, 420],
  ['Raw Forest Honey 500g', 'Pure unfiltered natural forest honey packed with antioxidants and zero added sugar.', 499, 'food', 90, 4.5, 167],
  ['Rolled Oats 1.5kg', 'Wholegrain rolled oats rich in dietary fiber for quick healthy breakfasts.', 349, 'food', 140, 4.5, 290],
  ['Extra Virgin Olive Oil 1L', 'Cold-pressed Mediterranean extra virgin olive oil ideal for salads and healthy cooking.', 1199, 'food', 45, 4.6, 132],
  ['Whey Protein Bars Box of 6', '20g protein per bar with dark chocolate almond flavor and low sugar.', 599, 'food', 85, 4.3, 118],
  ['Roasted California Almonds 500g', 'Lightly salted crunchy roasted almonds in a resealable freshness pouch.', 649, 'food', 70, 4.6, 145],
  ['Matcha Green Tea Powder 100g', 'Ceremonial grade Japanese matcha powder for lattes, smoothies and baking.', 799, 'food', 40, 4.5, 89],
  ['Masala Chai Premix 400g', 'Authentic cardamom and ginger spiced instant tea premix for quick refreshing chai.', 329, 'food', 100, 4.4, 215],
  ['Chia and Flax Seeds Combo 500g', 'Omega-3 rich superfood seeds combo for smoothies, yogurt and salads.', 379, 'food', 95, 4.5, 128],
  ['Artisanal Hazelnut Spread 350g', 'Creamy cocoa hazelnut spread made with roasted hazelnuts and real cocoa.', 449, 'food', 65, 4.6, 174],

  // ── books (14) ──
  ['The Pragmatic Programmer', 'Classic guide to software craftsmanship with practical tips for developers.', 1499, 'books', 50, 4.9, 312],
  ['Atomic Habits', 'Practical book on building good habits and breaking bad ones through small changes.', 599, 'books', 90, 4.8, 540],
  ['Clean Code', 'Book about writing readable, maintainable code with real examples.', 1299, 'books', 45, 4.7, 265],
  ['Grokking Algorithms', 'Illustrated beginner friendly introduction to algorithms and data structures.', 699, 'books', 60, 4.8, 224],
  ['Sapiens', 'A brief history of humankind from the stone age to the modern world.', 549, 'books', 80, 4.7, 410],
  ['Designing Data-Intensive Applications', 'Deep dive into the principles behind scalable, reliable and maintainable software systems.', 1799, 'books', 30, 4.9, 198],
  ['Deep Work', 'Rules for focused success in a distracted world, ideal for students and knowledge workers.', 449, 'books', 95, 4.6, 280],
  ['The Psychology of Money', 'Timeless lessons on wealth, greed, and personal finance told through short stories.', 399, 'books', 120, 4.8, 495],
  ['System Design Interview Volume 1', 'Insider guide to cracking software architecture and system design interviews.', 1399, 'books', 40, 4.7, 175],
  ['JavaScript: The Definitive Guide', 'Comprehensive reference covering modern JavaScript, DOM, async programming and Node.', 1599, 'books', 35, 4.6, 130],
  ['Thinking, Fast and Slow', 'Explores the two systems that drive how we think, judge and make decisions.', 599, 'books', 70, 4.6, 315],
  ['Zero to One', 'Notes on startups, innovation and how to build companies that create new things.', 449, 'books', 85, 4.5, 240],
  ['The Alchemist', 'Inspiring classic fable about following your dreams and discovering personal destiny.', 299, 'books', 150, 4.7, 620],
  ['You Dont Know JS Yet', 'Concise deep dive into JavaScript core mechanisms, scope, closures and prototypes.', 899, 'books', 55, 4.7, 142],

  // ── home (16) ──
  ['Insulated Steel Water Bottle 1L', 'Double wall vacuum bottle that keeps drinks hot for 12 hours and cold for 24 hours.', 799, 'home', 130, 4.6, 340],
  ['Vacuum Insulated Coffee Mug', 'Leak proof travel mug that keeps coffee hot for hours, fits car cup holders.', 649, 'home', 100, 4.5, 215],
  ['Non-stick Cookware Set 5 Piece', 'Pan, kadai and tawa set with a non-stick coating and cool touch handles.', 2999, 'home', 30, 4.4, 118],
  ['LED Desk Lamp with Dimmer', 'Eye caring study lamp with adjustable brightness and flexible neck.', 1199, 'home', 65, 4.5, 190],
  ['Memory Foam Pillow', 'Ergonomic pillow that supports the neck for better sleep.', 999, 'home', 85, 4.4, 260],
  ['HEPA Air Purifier', 'Room air purifier that removes dust, pollen and smoke, with a quiet night mode.', 7999, 'home', 20, 4.6, 88],
  ['Electric Kettle 1.5L', 'Stainless steel kettle that boils water in minutes with auto shut off.', 1099, 'home', 70, 4.5, 310],
  ['Cotton Queen Bedsheet Set', '300 thread count breathable cotton double bedsheet with two matching pillow covers.', 1299, 'home', 60, 4.4, 175],
  ['Handheld Cordless Vacuum Cleaner', 'Lightweight portable vacuum for sofas, car interiors and quick home cleanups.', 2699, 'home', 35, 4.3, 94],
  ['600W Nutri Blender and Grinder', 'Compact countertop blender with 2 jars for smoothies, shakes and dry spice grinding.', 2499, 'home', 42, 4.5, 152],
  ['Digital Kitchen Weighing Scale', 'High-precision 10kg LCD kitchen food scale for baking, meal prep and portion control.', 549, 'home', 110, 4.4, 230],
  ['Bamboo Laptop Desk Stand', 'Foldable portable bed and sofa laptop table with cup slot and adjustable tilt.', 1399, 'home', 50, 4.3, 127],
  ['Microfiber Bath Towel Set of 2', 'Ultra-soft quick-dry absorbent bath towels gentle on skin.', 699, 'home', 95, 4.4, 160],
  ['Aromatherapy Essential Oil Diffuser', 'Ultrasonic cool mist humidifier and diffuser with 7 soothing LED colors.', 1299, 'home', 48, 4.5, 141],
  ['Modular Wardrobe Storage Organizer', 'Set of 3 foldable fabric storage boxes with lids for clothes and accessories.', 849, 'home', 80, 4.3, 115],
  ['Stainless Steel Lunch Box 3 Tier', 'Insulated leak-proof tiffin box with carry pouch for office and school meals.', 899, 'home', 75, 4.5, 205],

  // ── sports (14) ──
  ['Yoga Mat 6mm', 'Non-slip thick yoga mat with a carry strap for yoga, stretching and workouts.', 799, 'sports', 95, 4.5, 280],
  ['Adjustable Dumbbell Set 20kg', 'Adjustable weight dumbbells for home workouts and strength training.', 3499, 'sports', 25, 4.6, 145],
  ['Badminton Racket Set', 'Two lightweight rackets with shuttlecocks and a carry bag.', 1599, 'sports', 40, 4.4, 132],
  ['Resistance Bands Set', 'Five bands of different strengths for home gym and physiotherapy exercises.', 499, 'sports', 120, 4.5, 310],
  ['Speed Skipping Jump Rope', 'Tangle-free steel cable jump rope with ball bearings and foam grip handles.', 349, 'sports', 150, 4.4, 195],
  ['Push-Up Bar Stand Pair', 'Ergonomic angled push-up handles with non-slip base to reduce wrist strain.', 499, 'sports', 90, 4.3, 110],
  ['Padded Gym Workout Gloves', 'Breathable fingerless training gloves with wrist wrap support for weightlifting.', 449, 'sports', 105, 4.3, 168],
  ['Size 5 Match Football', 'Hand-stitched waterproof PU football suitable for grass and turf grounds.', 899, 'sports', 65, 4.5, 140],
  ['Kashmir Willow Cricket Bat', 'Full-size balanced cricket bat with anti-scuff sheet and comfortable rubber grip.', 1999, 'sports', 30, 4.4, 88],
  ['High-Density Foam Roller', 'Textured muscle recovery roller for back, legs and post-workout soreness relief.', 749, 'sports', 60, 4.5, 124],
  ['Ab Roller Wheel with Knee Pad', 'Dual-wheel core trainer for abdominal and upper-body strength workouts.', 599, 'sports', 75, 4.4, 156],
  ['1L Sipper Gym Shaker Bottle', 'Leak-proof BPA-free protein shaker with stainless steel whisk ball and storage cup.', 399, 'sports', 140, 4.5, 220],
  ['Table Tennis Racket and Balls Set', 'Two 5-ply wooden paddles with 3 ITTF-size ping pong balls and zip case.', 999, 'sports', 45, 4.3, 79],
  ['Digital Stopwatch Timer', 'Water-resistant handheld sports stopwatch with lap timer and alarm.', 299, 'sports', 100, 4.2, 64],

  // ── beauty (12) ──
  ['Vitamin C Face Serum', 'Brightening serum that helps fade dark spots and gives glowing skin.', 599, 'beauty', 90, 4.5, 340],
  ['Sunscreen SPF 50', 'Lightweight non-greasy sunscreen with broad spectrum UV protection.', 449, 'beauty', 140, 4.6, 410],
  ['Beard Trimmer', 'Cordless trimmer with adjustable length settings and a long lasting battery.', 1499, 'beauty', 55, 4.5, 290],
  ['Salicylic Acid Face Wash 150ml', 'Gentle foaming cleanser that unclogs pores and helps control excess oil and acne.', 349, 'beauty', 120, 4.4, 245],
  ['Hyaluronic Acid Moisturizer', 'Oil-free hydrating gel cream for plump, soft skin all day without stickiness.', 499, 'beauty', 95, 4.6, 210],
  ['1800W Ionic Hair Dryer', 'Fast-drying hair dryer with cool shot button, 2 speed modes and concentrator nozzle.', 1399, 'beauty', 50, 4.4, 165],
  ['Natural Beard Growth Oil 50ml', 'Nourishing argan and jojoba oil blend to soften beard hair and hydrate skin underneath.', 399, 'beauty', 85, 4.3, 130],
  ['Nourishing Lip Balm Pack of 2', 'Shea butter and vitamin E hydrating lip balm for dry and chapped lips.', 249, 'beauty', 160, 4.5, 195],
  ['Charcoal Peel-Off Face Mask', 'Activated charcoal mask for deep blackhead removal and pore detox.', 299, 'beauty', 100, 4.1, 148],
  ['Ceramic Hair Straightener Brush', 'Anti-scald heated straightening brush with adjustable temperature settings.', 1699, 'beauty', 38, 4.4, 112],
  ['Rose Water Facial Toner 200ml', 'Alcohol-free pure steam-distilled rose water mist to refresh and tone skin.', 279, 'beauty', 130, 4.5, 188],
  ['Electric Facial Cleansing Brush', 'Waterproof silicone sonic face scrubber for gentle daily exfoliation.', 899, 'beauty', 45, 4.3, 76],

  // ── toys (12) ──
  ['Building Blocks Set 500 Pieces', 'Creative colorful blocks that improve imagination, for kids aged 6 and up.', 1299, 'toys', 60, 4.7, 190],
  ['Remote Control Car', 'Fast rechargeable RC car for kids with a rugged off road design.', 1799, 'toys', 35, 4.5, 155],
  ['Strategy Board Game', 'Classic strategy board game for 2 to 4 players, perfect for family game night and gamers.', 1199, 'toys', 45, 4.8, 210],
  ['Jigsaw Puzzle 1000 Pieces', 'Challenging landscape puzzle to relax and bond with family.', 699, 'toys', 50, 4.6, 134],
  ['Magnetic Folding Chess Set', 'Portable wooden-finish chess board with magnetic pieces for travel and home play.', 799, 'toys', 65, 4.7, 178],
  ['STEM Science Experiment Kit', 'Hands-on chemistry and physics experiment set with 40 safe activities for ages 8+.', 1149, 'toys', 40, 4.6, 96],
  ['3x3 Speed Cube Puzzle', 'Smooth stickerless speed cube engineered for fast corner-cutting and brain training.', 299, 'toys', 120, 4.6, 260],
  ['Kids Art and Craft Drawing Kit', '150-piece creative art set with crayons, oil pastels, watercolors and markers in a carry case.', 899, 'toys', 55, 4.5, 142],
  ['Soft Plush Teddy Bear 40cm', 'Ultra-soft washable huggable plush teddy bear, safe for toddlers and kids.', 599, 'toys', 70, 4.6, 118],
  ['Wooden Shape Sorter Toy', 'Montessori wooden color and shape learning puzzle for toddlers aged 2 to 4.', 549, 'toys', 60, 4.5, 84],
  ['UNO Card Game Classic', 'Fast-paced family card game of matching colors and numbers for 2 to 10 players.', 199, 'toys', 180, 4.8, 510],
  ['Mini Table Football Foosball', 'Compact tabletop soccer game with 4 steel rods and 2 balls for kids and adults.', 1599, 'toys', 25, 4.4, 72],

  // ── other (5) ──
  ['Anti-Theft Laptop Backpack 28L', 'Water-resistant travel and college backpack with padded 15.6 inch laptop compartment and USB port.', 1599, 'other', 65, 4.6, 230],
  ['Windproof Compact Travel Umbrella', 'Auto open/close 10-rib windproof umbrella with waterproof sleeve.', 599, 'other', 90, 4.4, 145],
  ['Digital Luggage Weighing Scale', 'Portable 50kg travel baggage scale with backlit LCD screen and tare function.', 449, 'other', 80, 4.5, 110],
  ['Hardcover Dotted Bullet Journal', 'A5 120gsm thick-paper notebook with bookmark ribbon and elastic closure.', 349, 'other', 130, 4.6, 175],
  ['Cable Management Travel Pouch', 'Double-layer waterproof electronics organizer bag for chargers, cables and power banks.', 499, 'other', 100, 4.5, 192],
]

const run = async () => {
  try {
    await connectDB()

    // Ensure an admin user exists to serve as createdBy for newly inserted products
    let admin = await User.findOne({ role: 'admin' })
    if (!admin) {
      admin = await User.create({
        name: 'Store Admin',
        email: 'admin@shopmern.com',
        password: 'admin123',
        role: 'admin',
      })
      console.log('Created admin: admin@shopmern.com / admin123')
    }

    // Fetch existing product names only (do NOT delete or modify existing products, carts, orders, or users)
    const existingProducts = await Product.find({}, 'name').lean()
    const existingNames = new Set(
      existingProducts.map((p) => p.name.trim().toLowerCase())
    )

    const seenInSeed = new Set()
    const docsToInsert = []
    let skippedCount = 0

    for (const [name, description, price, category, stock, rating, numReviews] of items) {
      const normalized = name.trim().toLowerCase()
      if (existingNames.has(normalized) || seenInSeed.has(normalized)) {
        skippedCount++
        continue
      }
      seenInSeed.add(normalized)
      docsToInsert.push({
        name: name.trim(),
        description,
        price,
        category,
        stock,
        image: img(name, category),
        rating,
        numReviews,
        createdBy: admin._id,
      })
    }

    if (docsToInsert.length > 0) {
      await Product.insertMany(docsToInsert)
    }

    const totalProducts = await Product.countDocuments()
    console.log(
      `Seed complete: inserted ${docsToInsert.length} new products, skipped ${skippedCount} existing/duplicate items. Total products in DB: ${totalProducts}`
    )
    process.exit(0)
  } catch (error) {
    console.error('Seed error:', error.message)
    process.exit(1)
  }
}

run()
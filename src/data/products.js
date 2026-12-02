const u = (id, w = 800, crop = 'entropy') =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&crop=${crop}&w=${w}&h=${w}&q=80`;

export const categories = [
  { slug: 'electronics', name: 'Electronics', image: u('photo-1546868871-7041f2a55e12', 300), tint: '#DCEBEA' },
  { slug: 'fashion', name: 'Fashion', image: u('photo-1542291026-7eec264c27ff', 300), tint: '#FCE4EC' },
  { slug: 'home', name: 'Home & Living', image: u('photo-1555041469-a586c61ea9bc', 300), tint: '#FFF1D6' },
  { slug: 'beauty', name: 'Beauty', image: u('photo-1596462502278-27bfdc403348', 300), tint: '#F3E5F5' },
  { slug: 'sports', name: 'Sports', image: u('photo-1544367567-0f2fcb009e0b', 300), tint: '#E3F2FD' },
  { slug: 'books', name: 'Books', image: u('photo-1512820790803-83ca734da794', 300), tint: '#EFEBE9' },
  { slug: 'toys', name: 'Toys & Kids', image: u('photo-1587654780291-39c9404d746b', 300), tint: '#FFF9C4' },
  { slug: 'grocery', name: 'Grocery', image: u('photo-1559056199-641a0ac8b55e', 300), tint: '#E8F5E9' },
];

const base = [
  // Electronics
  { id: 101, name: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones', brand: 'Sony', category: 'electronics', price: 26990, mrp: 34990, rating: 4.7, reviews: 12840, stock: 18, img: 'photo-1505740420928-5e560c06d30e', badge: 'Bestseller', colors: ['Black', 'Silver'],
    highlights: ['Industry-leading noise cancellation', 'Up to 30 hours battery', '3-minute charge gives 3 hours playback', 'Multipoint Bluetooth connection'],
    specs: { 'Connectivity': 'Bluetooth 5.2', 'Battery life': '30 hours', 'Weight': '250 g', 'Charging': 'USB Type-C', 'Warranty': '1 year' } },
  { id: 102, name: 'Apple Watch Series 9 GPS 45mm Midnight Aluminium', brand: 'Apple', category: 'electronics', price: 41900, mrp: 44900, rating: 4.8, reviews: 5321, stock: 9, img: 'photo-1546868871-7041f2a55e12', colors: ['Midnight', 'Starlight'],
    highlights: ['S9 SiP with double tap gesture', 'Always-on Retina display', 'Blood oxygen and ECG apps', 'Water resistant to 50 m'],
    specs: { 'Display': '45 mm Retina LTPO OLED', 'Chip': 'S9 SiP', 'Battery': 'Up to 18 hours', 'Water resistance': '50 m', 'Warranty': '1 year' } },
  { id: 103, name: 'boAt Airdopes 141 True Wireless Earbuds', brand: 'boAt', category: 'electronics', price: 1299, mrp: 4490, rating: 4.1, reviews: 98213, stock: 120, img: 'photo-1590658268037-6bf12165a8df', badge: 'Deal', colors: ['Bold Black', 'Pure White'],
    highlights: ['42 hours total playback', 'ENx noise cancellation for calls', 'BEAST mode for low-latency gaming', 'IPX4 sweat resistance'],
    specs: { 'Connectivity': 'Bluetooth 5.1', 'Playback': '42 hours', 'Driver': '8 mm', 'Water resistance': 'IPX4', 'Warranty': '1 year' } },
  { id: 104, name: 'Fujifilm Instax Mini 12 Instant Camera', brand: 'Fujifilm', category: 'electronics', price: 7499, mrp: 8999, rating: 4.6, reviews: 2210, stock: 25, img: 'photo-1526170375885-4d8ecf77b99f', colors: ['Blossom Pink', 'Clay White', 'Mint Green'],
    highlights: ['Automatic exposure', 'Close-up mode with parallax correction', 'Credit-card size prints', 'Uses AA batteries'],
    specs: { 'Film': 'Instax Mini', 'Lens': '60 mm f/12.7', 'Flash': 'Always firing', 'Power': '2 x AA', 'Warranty': '1 year' } },
  { id: 105, name: 'Apple MacBook Air M3 13-inch, 8GB RAM, 256GB SSD', brand: 'Apple', category: 'electronics', price: 104900, mrp: 114900, rating: 4.8, reviews: 1876, stock: 6, img: 'photo-1517336714731-489689fd1ca8', badge: 'New',
    highlights: ['Apple M3 chip with 8-core CPU', '13.6-inch Liquid Retina display', 'Up to 18 hours battery', 'Fanless, silent design'],
    specs: { 'Processor': 'Apple M3', 'Memory': '8 GB unified', 'Storage': '256 GB SSD', 'Display': '13.6-inch 2560 x 1664', 'Weight': '1.24 kg' } },
  { id: 106, name: 'JBL Flip 6 Portable Waterproof Speaker', brand: 'JBL', category: 'electronics', price: 9999, mrp: 14999, rating: 4.6, reviews: 7650, stock: 32, img: 'photo-1608043152269-423dbba4e7e1', colors: ['Blue', 'Black', 'Red'],
    highlights: ['JBL Original Pro Sound', 'IP67 waterproof and dustproof', '12 hours of playtime', 'PartyBoost pairing'],
    specs: { 'Output': '20 W + 10 W', 'Battery': '12 hours', 'Water resistance': 'IP67', 'Weight': '550 g', 'Warranty': '1 year' } },
  { id: 107, name: 'Samsung Galaxy S24 5G (8GB RAM, 256GB)', brand: 'Samsung', category: 'electronics', price: 74999, mrp: 89999, rating: 4.5, reviews: 4310, stock: 14, img: 'photo-1511707171634-5f897ff02aa9', colors: ['Onyx Black', 'Marble Grey'],
    highlights: ['Galaxy AI with Live Translate', '50 MP triple camera', '6.2-inch Dynamic AMOLED 2X', '7 years of OS updates'],
    specs: { 'Display': '6.2-inch FHD+ 120 Hz', 'Processor': 'Exynos 2400', 'Camera': '50 + 12 + 10 MP', 'Battery': '4000 mAh', 'Warranty': '1 year' } },
  { id: 108, name: 'Logitech MX Mechanical Wireless Keyboard', brand: 'Logitech', category: 'electronics', price: 12495, mrp: 16995, rating: 4.7, reviews: 980, stock: 21, img: 'photo-1587829741301-dc798b83add3',
    highlights: ['Tactile quiet switches', 'Smart backlighting', 'Pairs with 3 devices', 'USB-C rechargeable'],
    specs: { 'Switches': 'Tactile Quiet', 'Connectivity': 'Bluetooth, Logi Bolt', 'Battery': 'Up to 15 days with backlight', 'Layout': 'Full size', 'Warranty': '1 year' } },
  { id: 109, name: 'Sony DualSense Wireless Controller for PS5', brand: 'Sony', category: 'electronics', price: 5390, mrp: 5990, rating: 4.7, reviews: 15420, stock: 0, img: 'photo-1606813907291-d86efa9b94db', colors: ['White'],
    highlights: ['Haptic feedback', 'Adaptive triggers', 'Built-in microphone', 'Motion sensor'],
    specs: { 'Compatibility': 'PlayStation 5', 'Connectivity': 'Bluetooth, USB-C', 'Battery': 'Built-in lithium-ion', 'Weight': '280 g', 'Warranty': '1 year' } },

  // Fashion
  { id: 201, name: 'Nike Air Zoom Pegasus 40 Running Shoes', brand: 'Nike', category: 'fashion', price: 9695, mrp: 11895, rating: 4.6, reviews: 3105, stock: 40, img: 'photo-1542291026-7eec264c27ff', badge: 'Trending', sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'], colors: ['University Red', 'Black'],
    highlights: ['Responsive React foam', 'Zoom Air units front and back', 'Breathable engineered mesh', 'Waffle-inspired rubber outsole'],
    specs: { 'Upper': 'Engineered mesh', 'Midsole': 'React foam', 'Closure': 'Lace-up', 'Drop': '10 mm', 'Care': 'Wipe clean' } },
  { id: 202, name: "Levi's 511 Slim Fit Stretch Jeans", brand: "Levi's", category: 'fashion', price: 2399, mrp: 3999, rating: 4.3, reviews: 8740, stock: 64, img: 'photo-1542272604-787c3835535d', sizes: ['28', '30', '32', '34', '36'], colors: ['Mid Indigo', 'Dark Stonewash'],
    highlights: ['Slim fit from hip to ankle', '99% cotton, 1% elastane', 'Sits below the waist', 'Classic 5-pocket styling'],
    specs: { 'Fit': 'Slim', 'Fabric': 'Cotton stretch denim', 'Rise': 'Mid rise', 'Closure': 'Zip fly', 'Care': 'Machine wash cold' } },
  { id: 203, name: 'Roadster Heavyweight Cotton Crew Tee', brand: 'Roadster', category: 'fashion', price: 599, mrp: 1299, rating: 4.2, reviews: 22015, stock: 200, img: 'photo-1521572163474-6864f9cf17ab', badge: 'Deal', sizes: ['S', 'M', 'L', 'XL', 'XXL'], colors: ['White', 'Black', 'Olive'],
    highlights: ['240 GSM combed cotton', 'Relaxed crew neck', 'Pre-shrunk fabric', 'Ribbed collar'],
    specs: { 'Fabric': '100% cotton', 'Fit': 'Regular', 'Sleeve': 'Short', 'Neck': 'Crew', 'Care': 'Machine wash' } },
  { id: 204, name: 'Ray-Ban Classic Aviator Sunglasses', brand: 'Ray-Ban', category: 'fashion', price: 7890, mrp: 9590, rating: 4.5, reviews: 2890, stock: 17, img: 'photo-1572635196237-14b3f281503f', colors: ['Gold / Green', 'Black / Grey'],
    highlights: ['Crystal G-15 lenses', '100% UV protection', 'Metal frame', 'Includes case and cloth'],
    specs: { 'Frame': 'Metal', 'Lens': 'Glass, non-polarised', 'Lens width': '58 mm', 'UV protection': '100%', 'Warranty': '2 years' } },
  { id: 205, name: 'Wildcraft Trailblazer 35L Laptop Backpack', brand: 'Wildcraft', category: 'fashion', price: 1899, mrp: 3499, rating: 4.4, reviews: 6120, stock: 55, img: 'photo-1553062407-98eeb64c6a62', colors: ['Grey', 'Navy'],
    highlights: ['Fits up to 15.6-inch laptop', 'Water-resistant fabric', 'Padded shoulder straps', 'Rain cover included'],
    specs: { 'Capacity': '35 L', 'Material': 'Polyester', 'Compartments': '3', 'Laptop sleeve': 'Yes, 15.6-inch', 'Warranty': '1 year' } },
  { id: 206, name: 'Fossil Minimalist Three-Hand Analog Watch', brand: 'Fossil', category: 'fashion', price: 8995, mrp: 11495, rating: 4.5, reviews: 1430, stock: 12, img: 'photo-1523275335684-37898b6baf30',
    highlights: ['44 mm stainless steel case', 'Genuine leather strap', 'Japanese quartz movement', '5 ATM water resistant'],
    specs: { 'Case': '44 mm stainless steel', 'Strap': 'Leather', 'Movement': 'Quartz', 'Water resistance': '5 ATM', 'Warranty': '2 years' } },
  { id: 207, name: 'Allen Solly Oversized Fleece Hoodie', brand: 'Allen Solly', category: 'fashion', price: 1499, mrp: 2999, rating: 4.3, reviews: 3870, stock: 48, img: 'photo-1556821840-3a63f95609a7', sizes: ['S', 'M', 'L', 'XL'], colors: ['Charcoal', 'Sand'],
    highlights: ['Brushed fleece lining', 'Drop shoulders', 'Kangaroo pocket', 'Ribbed cuffs and hem'],
    specs: { 'Fabric': '80% cotton, 20% polyester', 'Fit': 'Oversized', 'Sleeve': 'Full', 'Closure': 'Pullover', 'Care': 'Machine wash' } },
  { id: 208, name: 'Hidesign Leather Everyday Tote Bag', brand: 'Hidesign', category: 'fashion', price: 4995, mrp: 6995, rating: 4.4, reviews: 640, stock: 20, img: 'photo-1548036328-c9fa89d128fa', colors: ['Tan', 'Black'],
    highlights: ['Full-grain vegetable-tanned leather', 'Fits a 13-inch laptop', 'Zip inner pocket', 'Hand-stitched handles'],
    specs: { 'Material': 'Genuine leather', 'Dimensions': '38 x 30 x 12 cm', 'Closure': 'Magnetic snap', 'Pockets': '3 inside', 'Warranty': '1 year' } },

  // Home
  { id: 301, name: 'Urban Ladder Velvet 3-Seater Sofa', brand: 'Urban Ladder', category: 'home', price: 38999, mrp: 54999, rating: 4.5, reviews: 512, stock: 5, img: 'photo-1555041469-a586c61ea9bc', colors: ['Emerald', 'Mustard'],
    highlights: ['Solid sheesham wood frame', 'High-resilience foam seats', 'Stain-resistant velvet', 'Free installation'],
    specs: { 'Seating': '3 seater', 'Frame': 'Sheesham wood', 'Upholstery': 'Velvet', 'Dimensions': '198 x 86 x 82 cm', 'Warranty': '3 years' } },
  { id: 302, name: 'Philips Hue Go Smart Table Lamp', brand: 'Philips', category: 'home', price: 6499, mrp: 8999, rating: 4.4, reviews: 860, stock: 30, img: 'photo-1603959763292-7108b18f9dfb',
    highlights: ['16 million colours', 'Works with Alexa and Google', 'Portable with 3-hour battery', 'Bluetooth and Zigbee'],
    specs: { 'Brightness': '300 lumens', 'Connectivity': 'Bluetooth, Zigbee', 'Battery': '3 hours', 'Power': '6 W', 'Warranty': '2 years' } },
  { id: 303, name: 'Borosil Stoneware Coffee Mug Set of 4', brand: 'Borosil', category: 'home', price: 899, mrp: 1499, rating: 4.3, reviews: 2210, stock: 75, img: 'photo-1514228742587-6b1558fcca3d',
    highlights: ['Microwave and dishwasher safe', '350 ml each', 'Lead-free glaze', 'Chip-resistant'],
    specs: { 'Material': 'Stoneware', 'Capacity': '350 ml', 'Pieces': '4', 'Microwave safe': 'Yes', 'Care': 'Dishwasher safe' } },
  { id: 304, name: 'Ugaoo Snake Plant with Ceramic Pot', brand: 'Ugaoo', category: 'home', price: 799, mrp: 999, rating: 4.2, reviews: 3340, stock: 60, img: 'photo-1485955900006-10f4d324d411',
    highlights: ['Air-purifying indoor plant', 'Low maintenance', 'Self-watering ceramic pot', 'Ships in protective box'],
    specs: { 'Plant height': '35-45 cm', 'Pot': 'Ceramic, 5 inch', 'Light': 'Indirect', 'Watering': 'Once a week', 'Pet friendly': 'No' } },
  { id: 305, name: 'Nespresso Essenza Mini Coffee Machine', brand: 'Nespresso', category: 'home', price: 13990, mrp: 16490, rating: 4.6, reviews: 1120, stock: 11, img: 'photo-1495474472287-4d71bcdd2085', colors: ['Black', 'White'],
    highlights: ['19-bar pressure pump', 'Heats up in 25 seconds', 'Two programmable cup sizes', 'Auto power-off'],
    specs: { 'Pressure': '19 bar', 'Water tank': '0.6 L', 'Power': '1260 W', 'Capsules': 'Nespresso Original', 'Warranty': '2 years' } },
  { id: 306, name: 'Wakefit Orthopaedic Memory Foam Mattress, Queen', brand: 'Wakefit', category: 'home', price: 12999, mrp: 21999, rating: 4.4, reviews: 9930, stock: 22, img: 'photo-1522771739844-6a9f6d5f14af', sizes: ['Single', 'Double', 'Queen', 'King'],
    highlights: ['Medium-firm support', '6-inch high-density foam', '100-night trial', 'Removable zip cover'],
    specs: { 'Thickness': '6 inch', 'Firmness': 'Medium firm', 'Size': '78 x 60 inch', 'Cover': 'Removable', 'Warranty': '10 years' } },

  // Beauty
  { id: 401, name: 'Minimalist 10% Niacinamide Face Serum 30ml', brand: 'Minimalist', category: 'beauty', price: 599, mrp: 699, rating: 4.3, reviews: 45120, stock: 150, img: 'photo-1620916566398-39f1143ab7be', badge: 'Bestseller',
    highlights: ['Reduces blemishes and pores', 'Fragrance-free', 'Suitable for oily skin', 'Dermatologist tested'],
    specs: { 'Volume': '30 ml', 'Skin type': 'Oily, combination', 'Key ingredient': 'Niacinamide 10%', 'Fragrance': 'None', 'Shelf life': '24 months' } },
  { id: 402, name: 'MAC Retro Matte Lipstick, Ruby Woo', brand: 'MAC', category: 'beauty', price: 1950, mrp: 2100, rating: 4.6, reviews: 7840, stock: 40, img: 'photo-1586495777744-4413f21062fa',
    highlights: ['Iconic blue-red shade', 'Long-wearing matte finish', 'Highly pigmented', 'Cruelty-free'],
    specs: { 'Finish': 'Retro matte', 'Weight': '3 g', 'Shade': 'Ruby Woo', 'Long-wear': 'Up to 8 hours', 'Shelf life': '36 months' } },
  { id: 403, name: 'The Body Shop Vitamin E Moisture Cream', brand: 'The Body Shop', category: 'beauty', price: 1295, mrp: 1595, rating: 4.5, reviews: 6620, stock: 70, img: 'photo-1556228578-8c89e6adf883',
    highlights: ['48-hour hydration', 'With raspberry seed oil', 'Lightweight texture', 'Vegan formula'],
    specs: { 'Volume': '50 ml', 'Skin type': 'All', 'Key ingredient': 'Vitamin E', 'Vegan': 'Yes', 'Shelf life': '30 months' } },
  { id: 404, name: 'Davidoff Cool Water Eau de Toilette 125ml', brand: 'Davidoff', category: 'beauty', price: 3290, mrp: 5600, rating: 4.4, reviews: 5210, stock: 33, img: 'photo-1585386959984-a4155224a1ad', badge: 'Deal',
    highlights: ['Fresh aquatic fragrance', 'Notes of mint and lavender', 'Long-lasting', 'Ideal for daily wear'],
    specs: { 'Volume': '125 ml', 'Type': 'Eau de Toilette', 'Family': 'Aquatic', 'Longevity': '6-8 hours', 'Shelf life': '36 months' } },
  { id: 405, name: 'Lakmé Absolute Everyday Makeup Kit', brand: 'Lakmé', category: 'beauty', price: 1199, mrp: 1799, rating: 4.1, reviews: 2180, stock: 45, img: 'photo-1596462502278-27bfdc403348',
    highlights: ['Kajal, mascara and lip colour', 'Smudge-proof formula', 'Travel-friendly pouch', 'Made for Indian skin tones'],
    specs: { 'Pieces': '5', 'Finish': 'Matte', 'Smudge-proof': 'Yes', 'Pouch': 'Included', 'Shelf life': '24 months' } },

  // Sports
  { id: 501, name: 'Boldfit Anti-Slip Yoga Mat 6mm with Strap', brand: 'Boldfit', category: 'sports', price: 699, mrp: 1999, rating: 4.3, reviews: 31450, stock: 140, img: 'photo-1544367567-0f2fcb009e0b', colors: ['Teal', 'Purple'],
    highlights: ['6 mm cushioning', 'Anti-slip textured surface', 'Carry strap included', 'Sweat-resistant'],
    specs: { 'Thickness': '6 mm', 'Material': 'TPE', 'Size': '183 x 61 cm', 'Weight': '900 g', 'Warranty': '6 months' } },
  { id: 502, name: 'Kore PVC Hex Dumbbells Pair, 5 kg', brand: 'Kore', category: 'sports', price: 2499, mrp: 3200, rating: 4.2, reviews: 4300, stock: 38, img: 'photo-1599058917212-d750089bc07e',
    highlights: ['Hexagonal anti-roll heads', 'Knurled chrome grip', 'Rubber coated', 'Sold as a pair'],
    specs: { 'Weight': '5 kg x 2', 'Material': 'Rubber coated iron', 'Grip': 'Knurled chrome', 'Shape': 'Hex', 'Warranty': '1 year' } },
  { id: 503, name: 'Decathlon Kiprun KS500 Running Shoes', brand: 'Decathlon', category: 'sports', price: 4999, mrp: 5999, rating: 4.5, reviews: 2760, stock: 26, img: 'photo-1571008887538-b36bb32f4571', sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'], colors: ['Black', 'Blue'],
    highlights: ['KALENSOFT cushioning', 'Breathable mesh upper', 'Durable rubber outsole', 'For road running'],
    specs: { 'Upper': 'Mesh', 'Cushioning': 'KALENSOFT', 'Drop': '10 mm', 'Weight': '280 g', 'Warranty': '2 years' } },
  { id: 504, name: 'Yonex Nanoray Light 18i Badminton Racquet', brand: 'Yonex', category: 'sports', price: 2190, mrp: 2890, rating: 4.4, reviews: 5880, stock: 50, img: 'photo-1571019613454-1cb2f99b2d8b',
    highlights: ['Head-light balance for speed', 'Graphite frame', 'Pre-strung', 'Full cover included'],
    specs: { 'Weight': '77 g (5U)', 'Balance': 'Head light', 'Frame': 'Graphite', 'Grip': 'G4', 'Warranty': '6 months' } },

  // Books
  { id: 601, name: 'Atomic Habits by James Clear (Paperback)', brand: 'Penguin', category: 'books', price: 499, mrp: 799, rating: 4.8, reviews: 78400, stock: 300, img: 'photo-1544947950-fa07a98d237f', badge: 'Bestseller',
    highlights: ['#1 New York Times bestseller', 'Practical habit-building framework', '320 pages', 'English'],
    specs: { 'Author': 'James Clear', 'Publisher': 'Penguin Random House', 'Pages': '320', 'Language': 'English', 'Binding': 'Paperback' } },
  { id: 602, name: 'The Psychology of Money by Morgan Housel', brand: 'Jaico', category: 'books', price: 349, mrp: 499, rating: 4.7, reviews: 52100, stock: 240, img: 'photo-1512820790803-83ca734da794',
    highlights: ['19 short stories about money', 'Easy to read', '252 pages', 'English'],
    specs: { 'Author': 'Morgan Housel', 'Publisher': 'Jaico Publishing', 'Pages': '252', 'Language': 'English', 'Binding': 'Paperback' } },
  { id: 603, name: 'Ikigai: The Japanese Secret to a Long and Happy Life', brand: 'Penguin', category: 'books', price: 299, mrp: 450, rating: 4.5, reviews: 61200, stock: 190, img: 'photo-1543002588-bfa74002ed7e',
    highlights: ['International bestseller', 'Lessons from Okinawa', '208 pages', 'Hardcover'],
    specs: { 'Author': 'Héctor García, Francesc Miralles', 'Publisher': 'Penguin', 'Pages': '208', 'Language': 'English', 'Binding': 'Hardcover' } },

  // Toys
  { id: 701, name: 'LEGO Classic Large Creative Brick Box 10698', brand: 'LEGO', category: 'toys', price: 2999, mrp: 3499, rating: 4.8, reviews: 4120, stock: 28, img: 'photo-1587654780291-39c9404d746b',
    highlights: ['790 pieces in 33 colours', 'Includes 2 green baseplates', 'Ages 4 and up', 'Storage box included'],
    specs: { 'Pieces': '790', 'Age': '4+', 'Theme': 'Classic', 'Box size': '37 x 18 x 28 cm', 'Warranty': 'NA' } },
  { id: 702, name: 'Hamleys Cuddly Teddy Bear, 60 cm', brand: 'Hamleys', category: 'toys', price: 1499, mrp: 2299, rating: 4.6, reviews: 980, stock: 35, img: 'photo-1559454403-b8fb88521f11',
    highlights: ['Ultra-soft plush', 'Child-safe stitched eyes', 'Surface washable', '60 cm tall'],
    specs: { 'Height': '60 cm', 'Material': 'Polyester plush', 'Age': '3+', 'Washable': 'Surface wash', 'Warranty': 'NA' } },

  // Grocery
  { id: 801, name: 'Blue Tokai Attikan Estate Coffee Beans 250g', brand: 'Blue Tokai', category: 'grocery', price: 595, mrp: 650, rating: 4.6, reviews: 3210, stock: 90, img: 'photo-1559056199-641a0ac8b55e',
    highlights: ['Single-origin arabica', 'Medium roast', 'Notes of chocolate and orange', 'Roasted to order'],
    specs: { 'Weight': '250 g', 'Roast': 'Medium', 'Origin': 'Attikan Estate, Karnataka', 'Form': 'Whole bean', 'Shelf life': '6 months' } },
  { id: 802, name: 'Organic India Tulsi Green Tea, 25 Bags', brand: 'Organic India', category: 'grocery', price: 199, mrp: 245, rating: 4.4, reviews: 18750, stock: 400, img: 'photo-1564890369478-c89ca6d9cde9',
    highlights: ['Certified organic', 'Tulsi and green tea blend', 'Caffeine low', '25 infusion bags'],
    specs: { 'Weight': '43.5 g', 'Bags': '25', 'Organic': 'Yes', 'Caffeine': 'Low', 'Shelf life': '24 months' } },
];

const descFor = (p) =>
  `${p.name} from ${p.brand} is picked by our category team for everyday reliability and value. ` +
  `It ships from a ShopEase fulfilment centre, is covered by easy 7-day returns, and comes with the full manufacturer warranty where applicable. ` +
  `Order before 2 PM for faster dispatch in most pin codes.`;

export const products = base.map((p) => ({
  ...p,
  description: descFor(p),
  image: p.localImg || u(p.img),
  gallery: p.localImg
    ? [p.localImg]
    : [u(p.img, 900), u(p.img, 900, 'top'), u(p.img, 900, 'bottom'), u(p.img, 900, 'left')],
  thumb: p.localImg || u(p.img, 240),
}));

export const getProduct = (id) => products.find((p) => p.id === Number(id));

export const discountPct = (p) => Math.round(((p.mrp - p.price) / p.mrp) * 100);

// Options used by quick "Add to cart" buttons (cards, deals, wishlist) so every
// shortcut picks the same default size and colour.
export const defaultOptions = (p) => ({
  size: p.sizes ? p.sizes[Math.min(2, p.sizes.length - 1)] : undefined,
  color: p.colors?.[0],
});

export const heroImages = {
  main: u('photo-1483985988355-763728e1935b', 1100),
  tiles: [u('photo-1505740420928-5e560c06d30e', 500), u('photo-1542291026-7eec264c27ff', 500), u('photo-1620916566398-39f1143ab7be', 500)],
  promoElectronics: u('photo-1496181133206-80ce9b88a853', 900),
  promoFashion: u('photo-1441986300917-64674bd600d8', 900),
};

export const reviewsFor = (p) => [
  { name: 'Priya Raghunathan', city: 'Chennai', rating: 5, date: '12 Nov 2026', title: 'Worth every rupee', text: `Using the ${p.brand} for three weeks now. Quality is exactly as described and delivery came a day early.` },
  { name: 'Rohan Kulkarni', city: 'Pune', rating: 4, date: '28 Oct 2026', title: 'Solid, minor nitpicks', text: 'Build quality is great. Packaging could have been better but the product itself is flawless.' },
  { name: 'Ananya Mehta', city: 'Delhi', rating: 5, date: '9 Oct 2026', title: 'Bought a second one', text: 'Gifted one to my brother and ordered another for myself. Easy return policy gave me confidence.' },
];

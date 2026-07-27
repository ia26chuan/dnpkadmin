import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create or find business
  const business = await prisma.business.upsert({
    where: { slug: 'mi-restaurante' },
    update: {},
    create: {
      name: 'Mi Restaurante',
      slug: 'mi-restaurante',
      email: 'admin@restaurante.com',
      phone: '+54 11 1234-5678',
      address: 'Av. Principal 123, Buenos Aires',
    },
  });

  console.log('✅ Business ready:', business.name);

  // Create roles
  const adminRole = await prisma.role.upsert({
    where: { name_businessId: { name: 'admin', businessId: business.id } },
    update: {},
    create: {
      name: 'admin',
      description: 'Administrador completo',
      businessId: business.id,
      permissions: {
        products: { read: true, write: true, delete: true },
        orders: { read: true, write: true, delete: true },
        clients: { read: true, write: true, delete: true },
        suppliers: { read: true, write: true, delete: true },
        reports: { read: true },
        users: { read: true, write: true, delete: true },
        settings: { read: true, write: true },
      },
    },
  });

  const mozoRole = await prisma.role.upsert({
    where: { name_businessId: { name: 'mozo', businessId: business.id } },
    update: {},
    create: {
      name: 'mozo',
      description: 'Mozo',
      businessId: business.id,
      permissions: {
        orders: { read: true, write: true },
        clients: { read: true },
      },
    },
  });

  const cajeroRole = await prisma.role.upsert({
    where: { name_businessId: { name: 'cajero', businessId: business.id } },
    update: {},
    create: {
      name: 'cajero',
      description: 'Cajero',
      businessId: business.id,
      permissions: {
        orders: { read: true, write: true },
        payments: { read: true, write: true },
        clients: { read: true },
      },
    },
  });

  const cocineroRole = await prisma.role.upsert({
    where: { name_businessId: { name: 'cocinero', businessId: business.id } },
    update: {},
    create: {
      name: 'cocinero',
      description: 'Cocinero',
      businessId: business.id,
      permissions: {
        orders: { read: true },
        products: { read: true },
      },
    },
  });

  console.log('✅ Roles ready');

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@restaurante.com' },
    update: {},
    create: {
      email: 'admin@restaurante.com',
      password: hashedPassword,
      name: 'Admin',
      phone: '+54 11 1234-5678',
      businessId: business.id,
      roleId: adminRole.id,
    },
  });

  console.log('✅ Admin user ready:', adminUser.email);

  // Create categories if they don't exist
  const existingCategories = await prisma.category.findMany({
    where: { businessId: business.id },
  });

  const categoryNames = ['Aperitivos', 'Cervezas', 'Cocteles', 'Comidas', 'De Autor', 'Licores', 'Sin Alcohol', 'Tragos', 'Vinos'];
  const categoryColors = ['#F59E0B', '#10B981', '#8B5CF6', '#FF6B35', '#14B8A6', '#3B82F6', '#6B7280', '#EC4899', '#EF4444'];
  // tipoEntrega: CAJA = sin alcohol (cajero entrega), BARRA = con alcohol (bartender), COCINA = comida (cocinero)
  const categoryTipoEntrega = ['BARRA', 'BARRA', 'BARRA', 'COCINA', 'BARRA', 'BARRA', 'CAJA', 'BARRA', 'BARRA'];

  const categories = [];
  for (let i = 0; i < categoryNames.length; i++) {
    const existing = existingCategories.find(c => c.name === categoryNames[i]);
    if (existing) {
      // Update tipoEntrega si la category ya existía
      const updated = await prisma.category.update({
        where: { id: existing.id },
        data: { tipoEntrega: categoryTipoEntrega[i] as any },
      });
      categories.push(updated);
    } else {
      const created = await prisma.category.create({
        data: { name: categoryNames[i], businessId: business.id, color: categoryColors[i], tipoEntrega: categoryTipoEntrega[i] as any },
      });
      categories.push(created);
    }
  }

  console.log('✅ Categories ready');

  // ==================== INGREDIENTS FIRST ====================

  // Create ingredient categories
  const ingredientCategories = await Promise.all([
    prisma.ingredientCategory.create({ data: { name: 'Gaseosas', sortOrder: 0 } }),
    prisma.ingredientCategory.create({ data: { name: 'Cervezas', sortOrder: 1 } }),
    prisma.ingredientCategory.create({ data: { name: 'Licores', sortOrder: 2 } }),
    prisma.ingredientCategory.create({ data: { name: 'Gins', sortOrder: 3 } }),
    prisma.ingredientCategory.create({ data: { name: 'Vinos', sortOrder: 4 } }),
    prisma.ingredientCategory.create({ data: { name: 'Spirits', sortOrder: 5 } }),
    prisma.ingredientCategory.create({ data: { name: 'Mixers y Jugos', sortOrder: 6 } }),
  ]);

  console.log('✅ Ingredient categories created');

  // Create ingredients if they don't exist
  const existingIngredients = await prisma.ingredient.findMany({
    where: { businessId: business.id },
  });

  const ingredientData = [
    // Gaseosas
    { name: 'Coca-Cola', unit: 'ml', costPerUnit: 0.005, currentStock: 20000, lowStockAlert: 2000, categoryId: ingredientCategories[0].id },
    { name: 'Sprite', unit: 'ml', costPerUnit: 0.005, currentStock: 10000, lowStockAlert: 2000, categoryId: ingredientCategories[0].id },
    { name: 'Fanta', unit: 'ml', costPerUnit: 0.005, currentStock: 10000, lowStockAlert: 2000, categoryId: ingredientCategories[0].id },
    { name: 'Tónica Schweppes', unit: 'ml', costPerUnit: 0.006, currentStock: 6000, lowStockAlert: 1000, categoryId: ingredientCategories[0].id },
    // Cervezas
    { name: 'Quilmes', unit: 'ml', costPerUnit: 0.012, currentStock: 12000, lowStockAlert: 2000, categoryId: ingredientCategories[1].id },
    { name: 'Brahma', unit: 'ml', costPerUnit: 0.011, currentStock: 12000, lowStockAlert: 2000, categoryId: ingredientCategories[1].id },
    { name: 'Stella Artois', unit: 'ml', costPerUnit: 0.015, currentStock: 6000, lowStockAlert: 1000, categoryId: ingredientCategories[1].id },
    { name: 'Patagonia IPA', unit: 'ml', costPerUnit: 0.018, currentStock: 6000, lowStockAlert: 1000, categoryId: ingredientCategories[1].id },
    { name: 'Corona', unit: 'ml', costPerUnit: 0.016, currentStock: 4000, lowStockAlert: 1000, categoryId: ingredientCategories[1].id },
    // Licores
    { name: 'Campari', unit: 'ml', costPerUnit: 0.03, currentStock: 1000, lowStockAlert: 200, categoryId: ingredientCategories[2].id },
    { name: 'Aperol', unit: 'ml', costPerUnit: 0.035, currentStock: 1000, lowStockAlert: 200, categoryId: ingredientCategories[2].id },
    { name: 'Fernet', unit: 'ml', costPerUnit: 0.025, currentStock: 2000, lowStockAlert: 500, categoryId: ingredientCategories[2].id },
    { name: 'Vodka Smirnoff', unit: 'ml', costPerUnit: 0.04, currentStock: 1000, lowStockAlert: 200, categoryId: ingredientCategories[2].id },
    { name: 'Bourbon Jim Beam', unit: 'ml', costPerUnit: 0.045, currentStock: 1000, lowStockAlert: 200, categoryId: ingredientCategories[2].id },
    // Gins
    { name: 'Gin Bombay Sapphire', unit: 'ml', costPerUnit: 0.05, currentStock: 1000, lowStockAlert: 200, categoryId: ingredientCategories[3].id },
    { name: 'Gin Hendricks', unit: 'ml', costPerUnit: 0.06, currentStock: 700, lowStockAlert: 150, categoryId: ingredientCategories[3].id },
    // Vinos
    { name: 'Vino Tinto Malbec', unit: 'ml', costPerUnit: 0.02, currentStock: 6000, lowStockAlert: 1000, categoryId: ingredientCategories[4].id },
    { name: 'Vino Blanco Chardonnay', unit: 'ml', costPerUnit: 0.02, currentStock: 3000, lowStockAlert: 500, categoryId: ingredientCategories[4].id },
    { name: 'Vino Rosé', unit: 'ml', costPerUnit: 0.018, currentStock: 3000, lowStockAlert: 500, categoryId: ingredientCategories[4].id },
    // Spirits
    { name: 'Tequila José Cuervo', unit: 'ml', costPerUnit: 0.045, currentStock: 1000, lowStockAlert: 200, categoryId: ingredientCategories[5].id },
    { name: 'Ron Havana Club', unit: 'ml', costPerUnit: 0.035, currentStock: 1000, lowStockAlert: 200, categoryId: ingredientCategories[5].id },
    // Mixers y Jugos
    { name: 'Jugo de Limón', unit: 'ml', costPerUnit: 0.01, currentStock: 3000, lowStockAlert: 500, categoryId: ingredientCategories[6].id },
    { name: 'Jugo de Naranja', unit: 'ml', costPerUnit: 0.008, currentStock: 4000, lowStockAlert: 500, categoryId: ingredientCategories[6].id },
    { name: 'Grenadina', unit: 'ml', costPerUnit: 0.015, currentStock: 1000, lowStockAlert: 200, categoryId: ingredientCategories[6].id },
    { name: 'Agua con Gas', unit: 'ml', costPerUnit: 0.003, currentStock: 6000, lowStockAlert: 1000, categoryId: ingredientCategories[6].id },
    { name: 'Hielo', unit: 'g', costPerUnit: 0.001, currentStock: 20000, lowStockAlert: 5000, categoryId: ingredientCategories[6].id },
  ];

  const ingredients = [];
  for (const ing of ingredientData) {
    const existing = existingIngredients.find(i => i.name === ing.name);
    if (existing) {
      ingredients.push(existing);
    } else {
      const created = await prisma.ingredient.create({
        data: { ...ing, businessId: business.id },
      });
      ingredients.push(created);
    }
  }

  console.log('✅ Ingredients ready');

  // Helper to find ingredient by name (after ingredients are created)
  const findIng = (name: string) => ingredients.find(i => i.name === name);

  // ==================== PRODUCTS ====================

  // Create products if they don't exist
  const existingProducts = await prisma.product.findMany({
    where: { businessId: business.id },
  });

  const productData = [
    // Aperitivos
    { name: 'Provoleta', description: 'Queso provolone grillado con orégano', price: 1800, cost: 600, categoryId: categories[0].id, isFavorite: true },
    { name: 'Empanadas (x6)', description: 'Empanadas de carne, pollo o jamón y queso', price: 2200, cost: 700, categoryId: categories[0].id },
    { name: 'Nachos', description: 'Totopos con guacamole, queso y jalapeños', price: 2000, cost: 550, categoryId: categories[0].id },
    { name: 'Bruschetta', description: 'Pan tostado con tomate, albahaca y pesto', price: 1600, cost: 400, categoryId: categories[0].id },
    // Cervezas
    { name: 'Quilmes', description: 'Lata 473ml', price: 900, cost: 350, categoryId: categories[1].id, trackStock: true, stock: 48, ingredientId: findIng('Quilmes')?.id },
    { name: 'Brahma', description: 'Lata 473ml', price: 850, cost: 320, categoryId: categories[1].id, trackStock: true, stock: 48, ingredientId: findIng('Brahma')?.id },
    { name: 'Stella Artois', description: 'Lata 473ml', price: 1100, cost: 450, categoryId: categories[1].id, trackStock: true, stock: 24, ingredientId: findIng('Stella Artois')?.id },
    { name: 'Patagonia IPA', description: 'Lata 473ml', price: 1300, cost: 550, categoryId: categories[1].id, trackStock: true, stock: 24, ingredientId: findIng('Patagonia IPA')?.id },
    { name: 'Corona', description: 'Botella 330ml', price: 1200, cost: 500, categoryId: categories[1].id, trackStock: true, stock: 24, ingredientId: findIng('Corona')?.id },
    { name: 'Michelada', description: 'Cerveza con limón, sal y salsa picante', price: 1400, cost: 400, categoryId: categories[1].id },
    // Sin Alcohol
    { name: 'Coca-Cola', description: '500ml', price: 800, cost: 250, categoryId: categories[6].id, trackStock: true, stock: 50, ingredientId: findIng('Coca-Cola')?.id },
    { name: 'Agua Mineral', description: '500ml', price: 600, cost: 150, categoryId: categories[6].id, trackStock: true, stock: 100 },
    { name: 'Sprite', description: '500ml', price: 800, cost: 250, categoryId: categories[6].id, trackStock: true, stock: 30, ingredientId: findIng('Sprite')?.id },
    { name: 'Limonada Natural', description: 'Casera con menta', price: 900, cost: 200, categoryId: categories[6].id },
    { name: 'Agua Tónica', description: '500ml', price: 800, cost: 280, categoryId: categories[6].id, trackStock: true, stock: 24, ingredientId: findIng('Tónica Schweppes')?.id },
    // Tragos
    { name: 'Fernet con Coca', description: 'Fernet branca con Coca-Cola', price: 1200, cost: 180, categoryId: categories[7].id },
    { name: 'Gin Tonic', description: 'Gin Bombay Sapphire, tónica y limón', price: 1800, cost: 280, categoryId: categories[7].id },
    { name: 'Aperol Spritz', description: 'Aperol, prosecco y soda', price: 2200, cost: 320, categoryId: categories[7].id },
    { name: 'Cuba Libre', description: 'Ron, Coca-Cola y limón', price: 1500, cost: 220, categoryId: categories[7].id },
    { name: 'Mojito', description: 'Ron, menta, limón, azúcar y soda', price: 1800, cost: 250, categoryId: categories[7].id },
    { name: 'Caipirinha', description: 'Cachaça, lima y azúcar', price: 1600, cost: 230, categoryId: categories[7].id },
    { name: 'Vodka Cranberry', description: 'Vodka, jugo de arándano y limón', price: 1700, cost: 260, categoryId: categories[7].id },
    { name: 'Margarita', description: 'Tequila, triple sec y limón', price: 2000, cost: 300, categoryId: categories[7].id },
    { name: 'Campari Orange', description: 'Campari con jugo de naranja', price: 1400, cost: 200, categoryId: categories[7].id },
    { name: 'Old Fashioned', description: 'Bourbon, angostura y naranja', price: 2200, cost: 350, categoryId: categories[7].id },
    { name: 'Tequila Sunrise', description: 'Tequila, jugo de naranja y grenadina', price: 1800, cost: 270, categoryId: categories[7].id },
    // Vinos
    { name: 'Malbec Botella', description: 'Vino tinto malbec 750ml', price: 3500, cost: 1200, categoryId: categories[8].id, trackStock: true, stock: 12, ingredientId: findIng('Vino Tinto Malbec')?.id },
    { name: 'Chardonnay Botella', description: 'Vino blanco chardonnay 750ml', price: 3200, cost: 1100, categoryId: categories[8].id, trackStock: true, stock: 8, ingredientId: findIng('Vino Blanco Chardonnay')?.id },
    { name: 'Rosé Botella', description: 'Vino rosé 750ml', price: 3000, cost: 1000, categoryId: categories[8].id, trackStock: true, stock: 8, ingredientId: findIng('Vino Rosé')?.id },
    { name: 'Copa de Malbec', description: 'Copa individual', price: 1200, cost: 400, categoryId: categories[8].id },
    // Comidas
    { name: 'Hamburguesa Clásica', description: 'Carne, lechuga, tomate, cebolla y ketchup', price: 2200, cost: 700, categoryId: categories[3].id, isFavorite: true },
    { name: 'Hamburguesa con Bacon', description: 'Carne, bacon, cheddar, lechuga y tomate', price: 2600, cost: 900, categoryId: categories[3].id },
    { name: 'Pizza Muzzarella', description: 'Salsa de tomate, muzzarella y orégano', price: 2500, cost: 800, categoryId: categories[3].id },
    { name: 'Pizza Napolitana', description: 'Salsa de tomate, muzzarella, tomate y albahaca', price: 2800, cost: 950, categoryId: categories[3].id },
    { name: 'Ensalada César', description: 'Lechuga, pollo, crutones, parmesano y salsa césar', price: 1800, cost: 500, categoryId: categories[3].id },
    { name: 'Milanesa a la Napolitana', description: 'Milanesa con salsa, muzzarella y papas fritas', price: 2800, cost: 850, categoryId: categories[3].id },
    { name: 'Lomo al Champiñón', description: 'Lomo con salsa de champiñones y papas', price: 3500, cost: 1200, categoryId: categories[3].id },
    { name: 'Pescado del Día', description: 'Porción de pescado con guarnición', price: 3200, cost: 1100, categoryId: categories[3].id },
    { name: 'Papas Fritas', description: 'Porción individual', price: 1000, cost: 250, categoryId: categories[3].id },
    // De Autor
    { name: 'Tartare de Atún', description: 'Atún fresco, aguacate, sesamo y soja', price: 3200, cost: 1100, categoryId: categories[4].id, isFavorite: true },
    { name: 'Risotto de Hongos', description: 'Arroz arborio, hongos mixtos y parmesano', price: 2800, cost: 800, categoryId: categories[4].id },
    { name: 'Sorbete de Frutas', description: 'Sorbete artesanal de temporada', price: 1400, cost: 350, categoryId: categories[4].id },
  ];

  const products = [];
  for (const pd of productData) {
    const existing = existingProducts.find(p => p.name === pd.name);
    if (existing) {
      if (pd.ingredientId && !existing.ingredientId) {
        const updated = await prisma.product.update({
          where: { id: existing.id },
          data: { ingredientId: pd.ingredientId },
        });
        products.push(updated);
      } else {
        products.push(existing);
      }
    } else {
      const created = await prisma.product.create({
        data: { ...pd, businessId: business.id },
      });
      products.push(created);
    }
  }

  console.log('✅ Products ready');

  // ==================== COCKTAIL RECIPES ====================

  // Find existing cocktail products by name
  const tragosCategory = categories[7]; // Tragos

  const findProduct = (name: string) => products.find(p => p.name === name)!;

  const cocktails = [
    findProduct('Fernet con Coca'),
    findProduct('Gin Tonic'),
    findProduct('Aperol Spritz'),
    findProduct('Cuba Libre'),
    findProduct('Mojito'),
    findProduct('Caipirinha'),
    findProduct('Vodka Cranberry'),
    findProduct('Margarita'),
    findProduct('Campari Orange'),
    findProduct('Old Fashioned'),
    findProduct('Tequila Sunrise'),
  ];

  // Verify all cocktails exist
  const missingCocktails = cocktails.filter(c => !c || !c.id);
  if (missingCocktails.length > 0) {
    console.error('❌ Missing cocktails:', missingCocktails);
    return;
  }

  console.log('✅ Cocktails ready');

  // Create recipes if they don't exist
  const existingRecipes = await prisma.recipe.findMany({
    where: { productId: { in: cocktails.map(c => c.id) } },
  });

  const recipeData = [
    // Fernet con Coca: 45ml fernet + 150ml coca
    { productId: cocktails[0].id, ingredientId: findIng('Fernet').id, quantity: 45 },
    { productId: cocktails[0].id, ingredientId: findIng('Coca-Cola').id, quantity: 150 },
    // Gin Tonic: 50ml gin + 150ml tónica + 15ml limón
    { productId: cocktails[1].id, ingredientId: findIng('Gin Bombay Sapphire').id, quantity: 50 },
    { productId: cocktails[1].id, ingredientId: findIng('Tónica Schweppes').id, quantity: 150 },
    { productId: cocktails[1].id, ingredientId: findIng('Jugo de Limón').id, quantity: 15 },
    // Aperol Spritz: 60ml aperol + 90ml vino rosé + 30ml soda
    { productId: cocktails[2].id, ingredientId: findIng('Aperol').id, quantity: 60 },
    { productId: cocktails[2].id, ingredientId: findIng('Vino Rosé').id, quantity: 90 },
    { productId: cocktails[2].id, ingredientId: findIng('Agua con Gas').id, quantity: 30 },
    // Cuba Libre: 45ml ron + 150ml coca + 15ml limón
    { productId: cocktails[3].id, ingredientId: findIng('Ron Havana Club').id, quantity: 45 },
    { productId: cocktails[3].id, ingredientId: findIng('Coca-Cola').id, quantity: 150 },
    { productId: cocktails[3].id, ingredientId: findIng('Jugo de Limón').id, quantity: 15 },
    // Mojito: 50ml ron + 30ml limón + 20ml grenadina + 100ml soda
    { productId: cocktails[4].id, ingredientId: findIng('Ron Havana Club').id, quantity: 50 },
    { productId: cocktails[4].id, ingredientId: findIng('Jugo de Limón').id, quantity: 30 },
    { productId: cocktails[4].id, ingredientId: findIng('Grenadina').id, quantity: 20 },
    { productId: cocktails[4].id, ingredientId: findIng('Agua con Gas').id, quantity: 100 },
    // Caipirinha: 50ml ron + 30ml limón
    { productId: cocktails[5].id, ingredientId: findIng('Ron Havana Club').id, quantity: 50 },
    { productId: cocktails[5].id, ingredientId: findIng('Jugo de Limón').id, quantity: 30 },
    // Vodka Cranberry: 45ml vodka + 120ml naranja + 15ml limón
    { productId: cocktails[6].id, ingredientId: findIng('Vodka Smirnoff').id, quantity: 45 },
    { productId: cocktails[6].id, ingredientId: findIng('Jugo de Naranja').id, quantity: 120 },
    { productId: cocktails[6].id, ingredientId: findIng('Jugo de Limón').id, quantity: 15 },
    // Margarita: 50ml tequila + 30ml aperol + 30ml limón
    { productId: cocktails[7].id, ingredientId: findIng('Tequila José Cuervo').id, quantity: 50 },
    { productId: cocktails[7].id, ingredientId: findIng('Aperol').id, quantity: 30 },
    { productId: cocktails[7].id, ingredientId: findIng('Jugo de Limón').id, quantity: 30 },
    // Campari Orange: 45ml campari + 150ml naranja
    { productId: cocktails[8].id, ingredientId: findIng('Campari').id, quantity: 45 },
    { productId: cocktails[8].id, ingredientId: findIng('Jugo de Naranja').id, quantity: 150 },
    // Old Fashioned: 60ml bourbon + 10ml grenadina
    { productId: cocktails[9].id, ingredientId: findIng('Bourbon Jim Beam').id, quantity: 60 },
    { productId: cocktails[9].id, ingredientId: findIng('Grenadina').id, quantity: 10 },
    // Tequila Sunrise: 45ml tequila + 150ml naranja + 15ml grenadina
    { productId: cocktails[10].id, ingredientId: findIng('Tequila José Cuervo').id, quantity: 45 },
    { productId: cocktails[10].id, ingredientId: findIng('Jugo de Naranja').id, quantity: 150 },
    { productId: cocktails[10].id, ingredientId: findIng('Grenadina').id, quantity: 15 },
  ];

  for (const rd of recipeData) {
    const existing = existingRecipes.find(
      r => r.productId === rd.productId && r.ingredientId === rd.ingredientId
    );
    if (!existing) {
      await prisma.recipe.create({ data: rd });
    }
  }

  console.log('✅ Recipes ready');

  // Create rooms and tables if they don't exist
  const existingRoom = await prisma.room.findFirst({
    where: { businessId: business.id },
  });

  const room = existingRoom || await prisma.room.create({
    data: { name: 'Salón Principal', businessId: business.id },
  });

  const existingTables = await prisma.table.findMany({
    where: { roomId: room.id },
  });

  if (existingTables.length === 0) {
    await Promise.all([
      prisma.table.create({ data: { number: 1, capacity: 2, roomId: room.id, positionX: 0, positionY: 0 } }),
      prisma.table.create({ data: { number: 2, capacity: 2, roomId: room.id, positionX: 1, positionY: 0 } }),
      prisma.table.create({ data: { number: 3, capacity: 4, roomId: room.id, positionX: 2, positionY: 0 } }),
      prisma.table.create({ data: { number: 4, capacity: 4, roomId: room.id, positionX: 0, positionY: 1 } }),
      prisma.table.create({ data: { number: 5, capacity: 4, roomId: room.id, positionX: 1, positionY: 1 } }),
      prisma.table.create({ data: { number: 6, capacity: 6, roomId: room.id, positionX: 2, positionY: 1 } }),
      prisma.table.create({ data: { number: 7, capacity: 8, roomId: room.id, positionX: 0, positionY: 2 } }),
      prisma.table.create({ data: { number: 8, capacity: 10, roomId: room.id, positionX: 1, positionY: 2 } }),
    ]);
  }

  console.log('✅ Tables ready');

  // Create cash registers if they don't exist
  const existingCashRegisters = await prisma.cashRegister.findMany({
    where: { businessId: business.id },
  });

  if (existingCashRegisters.length === 0) {
    await prisma.cashRegister.createMany({
      data: [
        { name: 'Caja 1', businessId: business.id },
        { name: 'Caja 2', businessId: business.id },
      ],
    });
  } else if (existingCashRegisters.length === 1 && existingCashRegisters[0].name === 'Caja Principal') {
    // Rename old "Caja Principal" to "Caja 1" and add "Caja 2"
    await prisma.cashRegister.update({
      where: { id: existingCashRegisters[0].id },
      data: { name: 'Caja 1' },
    });
    const caja2Exists = existingCashRegisters.some(r => r.name === 'Caja 2');
    if (!caja2Exists) {
      await prisma.cashRegister.create({
        data: { name: 'Caja 2', businessId: business.id },
      });
    }
  }

  console.log('✅ Cash registers ready');

  // Create payment methods if they don't exist
  const existingPaymentMethods = await prisma.paymentMethod.findMany({
    where: { businessId: business.id },
  });

  if (existingPaymentMethods.length === 0) {
    await Promise.all([
      prisma.paymentMethod.create({ data: { name: 'Efectivo', businessId: business.id } }),
      prisma.paymentMethod.create({ data: { name: 'Tarjeta de Débito', businessId: business.id } }),
      prisma.paymentMethod.create({ data: { name: 'Tarjeta de Crédito', businessId: business.id } }),
      prisma.paymentMethod.create({ data: { name: 'Mercado Pago', businessId: business.id } }),
      prisma.paymentMethod.create({ data: { name: 'Transferencia', businessId: business.id } }),
    ]);
  }

  console.log('✅ Payment methods ready');

  // Create expense categories if they don't exist
  const existingExpenseCategories = await prisma.expenseCategory.findMany({
    where: { businessId: business.id },
  });

  if (existingExpenseCategories.length === 0) {
    await Promise.all([
      prisma.expenseCategory.create({ data: { name: 'Insumos', businessId: business.id } }),
      prisma.expenseCategory.create({ data: { name: 'Servicios', businessId: business.id } }),
      prisma.expenseCategory.create({ data: { name: 'Alquiler', businessId: business.id } }),
      prisma.expenseCategory.create({ data: { name: 'Sueldos', businessId: business.id } }),
      prisma.expenseCategory.create({ data: { name: 'Mantenimiento', businessId: business.id } }),
    ]);
  }

  console.log('✅ Expense categories ready');

  // Create clients if they don't exist
  const existingClients = await prisma.client.findMany({
    where: { businessId: business.id },
  });

  if (existingClients.length === 0) {
    await Promise.all([
      prisma.client.create({
        data: { name: 'Juan Pérez', email: 'juan@email.com', phone: '+54 11 1111-1111', businessId: business.id },
      }),
      prisma.client.create({
        data: { name: 'María García', email: 'maria@email.com', phone: '+54 11 2222-2222', businessId: business.id },
      }),
      prisma.client.create({
        data: { name: 'Carlos López', email: 'carlos@email.com', phone: '+54 11 3333-3333', businessId: business.id },
      }),
    ]);
  }

  console.log('✅ Clients ready');

  console.log('\n🎉 Seed completed!');
  console.log('\n📧 Login credentials:');
  console.log('   Email: admin@restaurante.com');
  console.log('   Password: admin123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

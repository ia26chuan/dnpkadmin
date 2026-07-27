import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getStockProducts,
  updateStock,
  getStockMovements,
  getStockMetrics,
  getInvoices,
  createInvoice,
  processInvoice,
  deleteInvoice,
  getIngredients,
  createIngredient,
  updateIngredient,
  updateIngredientStock,
  getIngredientCategories,
  createIngredientCategory,
  getProductRecipes,
  upsertRecipe,
  deleteRecipeIngredient,
  toggleIngredientActive,
  toggleProductActive,
} from '../controllers/stock.controller';

const router = Router();

// Products with stock
router.get('/products', authenticate, getStockProducts);
router.post('/update', authenticate, updateStock);

// Ingredients
router.get('/ingredients', authenticate, getIngredients);
router.post('/ingredients', authenticate, createIngredient);
router.put('/ingredients/:id', authenticate, updateIngredient);
router.post('/ingredients/update', authenticate, updateIngredientStock);
router.patch('/ingredients/:id/toggle', authenticate, toggleIngredientActive);

// Products
router.patch('/products/:id/toggle', authenticate, toggleProductActive);

// Ingredient Categories
router.get('/ingredient-categories', authenticate, getIngredientCategories);
router.post('/ingredient-categories', authenticate, createIngredientCategory);

// Recipes
router.get('/recipes/:productId', authenticate, getProductRecipes);
router.post('/recipes', authenticate, upsertRecipe);
router.delete('/recipes/:productId/:ingredientId', authenticate, deleteRecipeIngredient);

// Stock movements
router.get('/movements', authenticate, getStockMovements);

// Metrics & Analytics
router.get('/metrics', authenticate, getStockMetrics);

// Invoices
router.get('/invoices', authenticate, getInvoices);
router.post('/invoices', authenticate, createInvoice);
router.post('/invoices/:invoiceId/process', authenticate, processInvoice);
router.delete('/invoices/:id', authenticate, deleteInvoice);

export default router;
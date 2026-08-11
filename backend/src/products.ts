import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { productSchema, stockMovementSchema } from './validation.js';
import { authenticateToken, requireRole, AuthenticatedRequest } from './middleware.js';

const prisma = new PrismaClient();
export const productsRouter = Router();

// All product endpoints require authentication
productsRouter.use(authenticateToken);

// 1. List Products (Search, Low Stock Filter, Pagination)
productsRouter.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string || '1', 10);
    const limit = parseInt(req.query.limit as string || '10', 10);
    const search = (req.query.search as string || req.query.q as string || '').trim();
    const lowStockOnly = req.query.lowStock === 'true';

    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { sku: { contains: search } },
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const [total, allProducts] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { stockMovements: true, challanItems: true },
          },
        },
      }),
    ]);

    // Calculate low stock items (stockQuantity <= minStockLevel)
    let filteredProducts = allProducts;
    if (lowStockOnly) {
      filteredProducts = allProducts.filter((p) => p.stockQuantity <= p.minStockLevel);
    }

    // Apply pagination post-filter if low stock filter was active, or use query skip/take
    const paginatedProducts = lowStockOnly
      ? filteredProducts.slice(skip, skip + limit)
      : filteredProducts.slice(skip, skip + limit);

    const totalCount = lowStockOnly ? filteredProducts.length : total;

    return res.json({
      products: paginatedProducts,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error('List products error:', error);
    return res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

// 2. Get Single Product by ID
productsRouter.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        stockMovements: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            createdBy: {
              select: { id: true, name: true, role: true },
            },
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const isLowStock = product.stockQuantity <= product.minStockLevel;

    return res.json({
      product: {
        ...product,
        isLowStock,
      },
    });
  } catch (error) {
    console.error('Get product error:', error);
    return res.status(500).json({ error: 'Failed to retrieve product details' });
  }
});

// 3. Create Product
productsRouter.post('/', requireRole('ADMIN', 'MANAGER', 'WAREHOUSE'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parseResult = productSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.errors[0].message });
    }

    const { sku, name, description, price, stockQuantity, minStockLevel } = parseResult.data;

    // Check SKU uniqueness
    const existingSku = await prisma.product.findUnique({ where: { sku } });
    if (existingSku) {
      return res.status(400).json({ error: `Product SKU '${sku}' already exists` });
    }

    // Create product and log initial stock movement if initial stock > 0
    const result = await prisma.$transaction(async (tx) => {
      const newProduct = await tx.product.create({
        data: {
          sku,
          name,
          description,
          price,
          stockQuantity,
          minStockLevel,
        },
      });

      if (stockQuantity > 0) {
        await tx.stockMovement.create({
          data: {
            productId: newProduct.id,
            quantity: stockQuantity,
            type: 'IN',
            reference: 'INITIAL_STOCK',
            note: 'Initial product stock allocation',
            createdById: req.user?.id,
          },
        });
      }

      return newProduct;
    });

    return res.status(201).json({ product: result });
  } catch (error) {
    console.error('Create product error:', error);
    return res.status(500).json({ error: 'Failed to create product' });
  }
});

// 4. Update Product Details
productsRouter.put('/:id', requireRole('ADMIN', 'MANAGER', 'WAREHOUSE'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const parseResult = productSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.errors[0].message });
    }

    const { sku, name, description, price, stockQuantity, minStockLevel } = parseResult.data;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // If SKU changed, check for collision
    if (sku !== existing.sku) {
      const skuCheck = await prisma.product.findUnique({ where: { sku } });
      if (skuCheck) {
        return res.status(400).json({ error: `Product SKU '${sku}' already exists` });
      }
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        sku,
        name,
        description,
        price,
        stockQuantity, // Note: stock changes should ideally go through /stock endpoint, but updated here for general editing
        minStockLevel,
      },
    });

    return res.json({ product: updatedProduct });
  } catch (error) {
    console.error('Update product error:', error);
    return res.status(500).json({ error: 'Failed to update product' });
  }
});

// 5. Delete Product (Admin only)
productsRouter.delete('/:id', requireRole('ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { challanItems: true } } },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (existing._count.challanItems > 0) {
      return res.status(400).json({
        error: 'Cannot delete product referenced in existing sales challans',
      });
    }

    await prisma.product.delete({ where: { id } });
    return res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    return res.status(500).json({ error: 'Failed to delete product' });
  }
});

// 6. Record Stock Movement (IN, OUT, ADJUSTMENT)
productsRouter.post('/:id/stock', requireRole('ADMIN', 'MANAGER', 'WAREHOUSE'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { quantity, type, reference, note } = req.body;

    if (!quantity || typeof quantity !== 'number' || quantity === 0) {
      return res.status(400).json({ error: 'Valid non-zero quantity is required' });
    }

    if (!['IN', 'OUT', 'ADJUSTMENT'].includes(type)) {
      return res.status(400).json({ error: 'Type must be IN, OUT, or ADJUSTMENT' });
    }

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Determine quantity delta based on movement type
    let delta = quantity;
    if (type === 'OUT') {
      delta = -Math.abs(quantity);
      if (product.stockQuantity + delta < 0) {
        return res.status(400).json({
          error: `Insufficient stock. Current available: ${product.stockQuantity}, Requested reduction: ${Math.abs(quantity)}`,
        });
      }
    } else if (type === 'IN') {
      delta = Math.abs(quantity);
    } else if (type === 'ADJUSTMENT') {
      // Adjustment can be positive or negative
      if (product.stockQuantity + delta < 0) {
        return res.status(400).json({
          error: `Stock adjustment would result in negative quantity (${product.stockQuantity + delta})`,
        });
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedProduct = await tx.product.update({
        where: { id },
        data: {
          stockQuantity: {
            increment: delta,
          },
        },
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId: id,
          quantity: delta,
          type,
          reference: reference || 'MANUAL_ADJUSTMENT',
          note,
          createdById: req.user?.id,
        },
        include: {
          createdBy: {
            select: { id: true, name: true, role: true },
          },
        },
      });

      return { product: updatedProduct, movement };
    });

    return res.status(201).json(result);
  } catch (error) {
    console.error('Stock movement error:', error);
    return res.status(500).json({ error: 'Failed to record stock movement' });
  }
});

// 7. Get Stock Movement History
productsRouter.get('/:id/stock', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const movements = await prisma.stockMovement.findMany({
      where: { productId: id },
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    return res.json({ movements });
  } catch (error) {
    console.error('Get stock history error:', error);
    return res.status(500).json({ error: 'Failed to retrieve stock movement history' });
  }
});

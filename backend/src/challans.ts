import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { createChallanSchema } from './validation.js';
import { authenticateToken, requireRole, AuthenticatedRequest } from './middleware.js';

const prisma = new PrismaClient();
export const challansRouter = Router();

// All challan endpoints require authentication
challansRouter.use(authenticateToken);

// Helper function to generate unique sequential Challan Number (e.g. CH-202608-0001)
const generateChallanNumber = async (): Promise<string> => {
  const dateStr = new Date().toISOString().slice(0, 7).replace('-', '');
  const prefix = `CH-${dateStr}-`;

  const lastChallan = await prisma.challan.findFirst({
    where: { challanNumber: { startsWith: prefix } },
    orderBy: { challanNumber: 'desc' },
    select: { challanNumber: true },
  });

  if (!lastChallan) {
    return `${prefix}0001`;
  }

  const parts = lastChallan.challanNumber.split('-');
  const seq = parseInt(parts[parts.length - 1], 10);
  const nextSeq = (seq + 1).toString().padStart(4, '0');
  return `${prefix}${nextSeq}`;
};

// 1. Create Sales Challan (Draft)
challansRouter.post('/', requireRole('ADMIN', 'SALES', 'MANAGER'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parseResult = createChallanSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.errors[0].message });
    }

    const { customerId, notes, items } = parseResult.data;

    // Validate customer exists
    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Fetch product details for snapshot & calculation
    const productIds = items.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({ error: 'One or more selected products do not exist' });
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    let totalAmount = 0;
    const challanItemData = items.map((item) => {
      const prod = productMap.get(item.productId)!;
      const unitPrice = item.unitPrice !== undefined ? item.unitPrice : prod.price;
      const subtotal = unitPrice * item.quantity;
      totalAmount += subtotal;

      return {
        productId: prod.id,
        productName: prod.name, // Snapshot product name
        unitPrice,
        quantity: item.quantity,
        subtotal,
      };
    });

    const challanNumber = await generateChallanNumber();

    const challan = await prisma.challan.create({
      data: {
        challanNumber,
        customerId,
        notes,
        totalAmount,
        status: 'DRAFT',
        createdById: req.user?.id,
        items: {
          create: challanItemData,
        },
      },
      include: {
        customer: { select: { id: true, name: true, company: true, email: true, phone: true } },
        createdBy: { select: { id: true, name: true, role: true } },
        items: true,
      },
    });

    return res.status(201).json({ challan });
  } catch (error) {
    console.error('Create challan error:', error);
    return res.status(500).json({ error: 'Failed to create sales challan' });
  }
});

// 2. List Sales Challans (Filters & Pagination)
challansRouter.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string || '1', 10);
    const limit = parseInt(req.query.limit as string || '10', 10);
    const status = (req.query.status as string || '').trim();
    const customerId = (req.query.customerId as string || '').trim();
    const search = (req.query.search as string || req.query.q as string || '').trim();

    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) {
      where.status = status;
    }
    if (customerId) {
      where.customerId = customerId;
    }
    if (search) {
      where.OR = [
        { challanNumber: { contains: search } },
        { customer: { name: { contains: search } } },
        { customer: { company: { contains: search } } },
      ];
    }

    const [total, challans] = await Promise.all([
      prisma.challan.count({ where }),
      prisma.challan.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, name: true, company: true } },
          createdBy: { select: { id: true, name: true, role: true } },
          _count: { select: { items: true } },
        },
      }),
    ]);

    return res.json({
      challans,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('List challans error:', error);
    return res.status(500).json({ error: 'Failed to retrieve sales challans' });
  }
});

// 3. Get Single Sales Challan Details
challansRouter.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const challan = await prisma.challan.findUnique({
      where: { id },
      include: {
        customer: true,
        createdBy: { select: { id: true, name: true, email: true, role: true } },
        items: {
          include: {
            product: {
              select: { id: true, sku: true, name: true, stockQuantity: true, minStockLevel: true },
            },
          },
        },
      },
    });

    if (!challan) {
      return res.status(404).json({ error: 'Sales challan not found' });
    }

    return res.json({ challan });
  } catch (error) {
    console.error('Get challan error:', error);
    return res.status(500).json({ error: 'Failed to retrieve sales challan details' });
  }
});

// 4. Update Draft Sales Challan
challansRouter.put('/:id', requireRole('ADMIN', 'SALES', 'MANAGER'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const parseResult = createChallanSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.errors[0].message });
    }

    const { customerId, notes, items } = parseResult.data;

    const existingChallan = await prisma.challan.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!existingChallan) {
      return res.status(404).json({ error: 'Sales challan not found' });
    }

    if (existingChallan.status !== 'DRAFT') {
      return res.status(400).json({
        error: `Only DRAFT challans can be modified. Current status: ${existingChallan.status}`,
      });
    }

    // Fetch product info
    const productIds = items.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({ error: 'One or more selected products do not exist' });
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    let totalAmount = 0;
    const challanItemData = items.map((item) => {
      const prod = productMap.get(item.productId)!;
      const unitPrice = item.unitPrice !== undefined ? item.unitPrice : prod.price;
      const subtotal = unitPrice * item.quantity;
      totalAmount += subtotal;

      return {
        productId: prod.id,
        productName: prod.name,
        unitPrice,
        quantity: item.quantity,
        subtotal,
      };
    });

    // Update in transaction: delete old items, insert new items, update header
    const updatedChallan = await prisma.$transaction(async (tx) => {
      await tx.challanItem.deleteMany({ where: { challanId: id } });

      return await tx.challan.update({
        where: { id },
        data: {
          customerId,
          notes,
          totalAmount,
          items: {
            create: challanItemData,
          },
        },
        include: {
          customer: true,
          items: true,
        },
      });
    });

    return res.json({ challan: updatedChallan });
  } catch (error) {
    console.error('Update challan error:', error);
    return res.status(500).json({ error: 'Failed to update sales challan' });
  }
});

// 5. CONFIRM Sales Challan (Stock Validation + Transaction + Deduction + StockMovement)
challansRouter.post('/:id/confirm', requireRole('ADMIN', 'MANAGER', 'SALES'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const challan = await prisma.challan.findUnique({
      where: { id },
      include: {
        items: true,
        customer: true,
      },
    });

    if (!challan) {
      return res.status(404).json({ error: 'Sales challan not found' });
    }

    if (challan.status !== 'DRAFT') {
      return res.status(400).json({
        error: `Only DRAFT challans can be confirmed. Current status: ${challan.status}`,
      });
    }

    if (challan.items.length === 0) {
      return res.status(400).json({ error: 'Cannot confirm a sales challan with no line items' });
    }

    // Execute ATOMIC TRANSACTION for stock check & stock deduction
    const confirmedChallan = await prisma.$transaction(async (tx) => {
      // Step A: Fetch latest product stock levels inside transaction
      const productIds = challan.items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      const productMap = new Map(products.map((p) => [p.id, p]));

      // Step B: Validate stock availability for EVERY item
      for (const item of challan.items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new Error(`Product '${item.productName}' no longer exists`);
        }

        if (product.stockQuantity < item.quantity) {
          throw new Error(
            `INSUFFICIENT_STOCK: Product '${product.name}' (SKU: ${product.sku}) has insufficient stock. Available: ${product.stockQuantity}, Required: ${item.quantity}`
          );
        }
      }

      // Step C: Deduct stock and log StockMovement records
      for (const item of challan.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: {
              decrement: item.quantity,
            },
          },
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: -item.quantity, // Negative for stock reduction
            type: 'OUT',
            reference: challan.challanNumber,
            note: `Sales Challan Confirmation (${challan.challanNumber})`,
            createdById: req.user?.id,
          },
        });
      }

      // Step D: Mark Challan as CONFIRMED
      const updated = await tx.challan.update({
        where: { id },
        data: {
          status: 'CONFIRMED',
          confirmedAt: new Date(),
        },
        include: {
          customer: true,
          items: {
            include: {
              product: {
                select: { id: true, sku: true, name: true, stockQuantity: true },
              },
            },
          },
        },
      });

      return updated;
    });

    return res.json({
      message: `Sales Challan ${confirmedChallan.challanNumber} confirmed successfully`,
      challan: confirmedChallan,
    });
  } catch (error: any) {
    console.error('Confirm challan error:', error);
    if (error.message && error.message.startsWith('INSUFFICIENT_STOCK:')) {
      return res.status(400).json({ error: error.message.replace('INSUFFICIENT_STOCK: ', '') });
    }
    return res.status(400).json({ error: error.message || 'Failed to confirm sales challan' });
  }
});

// 6. CANCEL Sales Challan (Restore Stock if Confirmed)
challansRouter.post('/:id/cancel', requireRole('ADMIN', 'MANAGER'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const challan = await prisma.challan.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!challan) {
      return res.status(404).json({ error: 'Sales challan not found' });
    }

    if (challan.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Sales challan is already cancelled' });
    }

    const cancelledChallan = await prisma.$transaction(async (tx) => {
      // If challan was CONFIRMED, restore product inventory stock
      if (challan.status === 'CONFIRMED') {
        for (const item of challan.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: {
                increment: item.quantity,
              },
            },
          });

          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              quantity: item.quantity, // Positive for stock restoration
              type: 'IN',
              reference: challan.challanNumber,
              note: `Challan Cancellation Stock Restoration (${challan.challanNumber})`,
              createdById: req.user?.id,
            },
          });
        }
      }

      const updated = await tx.challan.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
        },
        include: {
          customer: true,
          items: true,
        },
      });

      return updated;
    });

    return res.json({
      message: `Sales Challan ${cancelledChallan.challanNumber} cancelled successfully`,
      challan: cancelledChallan,
    });
  } catch (error) {
    console.error('Cancel challan error:', error);
    return res.status(500).json({ error: 'Failed to cancel sales challan' });
  }
});

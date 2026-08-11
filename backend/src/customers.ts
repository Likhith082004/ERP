import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { customerSchema, customerFollowupSchema } from './validation.js';
import { authenticateToken, requireRole, AuthenticatedRequest } from './middleware.js';

const prisma = new PrismaClient();
export const customersRouter = Router();

// All customer endpoints require authentication
customersRouter.use(authenticateToken);

// 1. List Customers (Search, Filter, Pagination)
customersRouter.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string || '1', 10);
    const limit = parseInt(req.query.limit as string || '10', 10);
    const search = (req.query.search as string || req.query.q as string || '').trim();
    const status = (req.query.status as string || '').trim();

    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { company: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }
    if (status) {
      where.status = status;
    }

    const [total, customers] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { followups: true, challans: true },
          },
        },
      }),
    ]);

    return res.json({
      customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('List customers error:', error);
    return res.status(500).json({ error: 'Failed to retrieve customers' });
  }
});

// 2. Get Single Customer by ID
customersRouter.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        followups: {
          orderBy: { date: 'desc' },
          include: {
            createdBy: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
        },
        challans: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            challanNumber: true,
            status: true,
            totalAmount: true,
            createdAt: true,
          },
        },
      },
    });

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    return res.json({ customer });
  } catch (error) {
    console.error('Get customer error:', error);
    return res.status(500).json({ error: 'Failed to retrieve customer details' });
  }
});

// 3. Create Customer
customersRouter.post('/', requireRole('ADMIN', 'SALES', 'MANAGER'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parseResult = customerSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.errors[0].message });
    }

    const customer = await prisma.customer.create({
      data: parseResult.data,
    });

    return res.status(201).json({ customer });
  } catch (error) {
    console.error('Create customer error:', error);
    return res.status(500).json({ error: 'Failed to create customer' });
  }
});

// 4. Update Customer
customersRouter.put('/:id', requireRole('ADMIN', 'SALES', 'MANAGER'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const parseResult = customerSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.errors[0].message });
    }

    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const customer = await prisma.customer.update({
      where: { id },
      data: parseResult.data,
    });

    return res.json({ customer });
  } catch (error) {
    console.error('Update customer error:', error);
    return res.status(500).json({ error: 'Failed to update customer' });
  }
});

// 5. Delete Customer (Admin only)
customersRouter.delete('/:id', requireRole('ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.customer.findUnique({
      where: { id },
      include: { _count: { select: { challans: true } } },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    if (existing._count.challans > 0) {
      return res.status(400).json({
        error: 'Cannot delete customer with existing sales challans',
      });
    }

    await prisma.customer.delete({ where: { id } });
    return res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    console.error('Delete customer error:', error);
    return res.status(500).json({ error: 'Failed to delete customer' });
  }
});

// 6. Add Follow-up Note for Customer
customersRouter.post('/:id/followups', requireRole('ADMIN', 'SALES', 'MANAGER'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const parseResult = customerFollowupSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.errors[0].message });
    }

    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const followup = await prisma.customerFollowup.create({
      data: {
        customerId: id,
        note: parseResult.data.note,
        date: parseResult.data.date ? new Date(parseResult.data.date) : new Date(),
        createdById: req.user?.id,
      },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    return res.status(201).json({ followup });
  } catch (error) {
    console.error('Add followup error:', error);
    return res.status(500).json({ error: 'Failed to record customer follow-up' });
  }
});

// 7. Get Customer Follow-ups
customersRouter.get('/:id/followups', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const followups = await prisma.customerFollowup.findMany({
      where: { customerId: id },
      orderBy: { date: 'desc' },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    return res.json({ followups });
  } catch (error) {
    console.error('Get followups error:', error);
    return res.status(500).json({ error: 'Failed to retrieve follow-up history' });
  }
});

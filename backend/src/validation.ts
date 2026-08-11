import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const customerSchema = z.object({
  name: z.string().min(1, 'Customer name is required'),
  company: z.string().optional().nullable(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  status: z.enum(['LEAD', 'ACTIVE', 'INACTIVE']).default('LEAD'),
});

export const customerFollowupSchema = z.object({
  note: z.string().min(1, 'Follow-up note is required'),
  date: z.string().optional(),
});

export const productSchema = z.object({
  sku: z.string().min(1, 'SKU is required'),
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional().nullable(),
  price: z.number().min(0, 'Price must be non-negative'),
  stockQuantity: z.number().int().min(0, 'Stock quantity cannot be negative'),
  minStockLevel: z.number().int().min(0, 'Min stock level cannot be negative').default(5),
});

export const stockMovementSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int().refine((val) => val !== 0, 'Quantity cannot be 0'),
  type: z.enum(['IN', 'OUT', 'ADJUSTMENT']),
  reference: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
});

export const challanItemSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int().positive('Quantity must be greater than 0'),
  unitPrice: z.number().min(0).optional(),
});

export const createChallanSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  notes: z.string().optional().nullable(),
  items: z.array(challanItemSchema).min(1, 'At least one item is required'),
});

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding ERP Database...');

  // Hash passwords
  const adminPassword = await bcrypt.hash('admin123', 10);
  const salesPassword = await bcrypt.hash('sales123', 10);
  const managerPassword = await bcrypt.hash('manager123', 10);
  const warehousePassword = await bcrypt.hash('warehouse123', 10);

  // Seed Users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@erp.com' },
    update: { passwordHash: adminPassword, role: 'ADMIN' },
    create: {
      email: 'admin@erp.com',
      name: 'System Admin',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  });

  const sales = await prisma.user.upsert({
    where: { email: 'sales@erp.com' },
    update: { passwordHash: salesPassword, role: 'SALES' },
    create: {
      email: 'sales@erp.com',
      name: 'Sales Representative',
      passwordHash: salesPassword,
      role: 'SALES',
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@erp.com' },
    update: { passwordHash: managerPassword, role: 'MANAGER' },
    create: {
      email: 'manager@erp.com',
      name: 'Operations Manager',
      passwordHash: managerPassword,
      role: 'MANAGER',
    },
  });

  const warehouse = await prisma.user.upsert({
    where: { email: 'warehouse@erp.com' },
    update: { passwordHash: warehousePassword, role: 'WAREHOUSE' },
    create: {
      email: 'warehouse@erp.com',
      name: 'Warehouse Specialist',
      passwordHash: warehousePassword,
      role: 'WAREHOUSE',
    },
  });

  console.log('Created Users:', { admin: admin.email, sales: sales.email, manager: manager.email, warehouse: warehouse.email });

  // Seed Sample Customers
  const customer1 = await prisma.customer.create({
    data: {
      name: 'Acme Corporation',
      company: 'Acme Corp',
      email: 'contact@acme.com',
      phone: '+1 555-0199',
      address: '100 Industrial Parkway, Tech City',
      status: 'ACTIVE',
      followups: {
        create: [
          {
            note: 'Initial discovery call completed. Client interested in bulk order.',
            createdById: sales.id,
          },
        ],
      },
    },
  });

  const customer2 = await prisma.customer.create({
    data: {
      name: 'Starlight Retailers',
      company: 'Starlight Inc',
      email: 'purchasing@starlight.io',
      phone: '+1 555-0244',
      address: '450 Commercial Ave, Suite 300',
      status: 'LEAD',
    },
  });

  console.log('Created Customers:', [customer1.name, customer2.name]);

  // Seed Sample Products
  const prod1 = await prisma.product.create({
    data: {
      sku: 'PROD-LAPTOP-01',
      name: 'ProBook Enterprise Laptop 15"',
      description: 'High performance laptop with 32GB RAM and 1TB SSD',
      price: 1299.99,
      stockQuantity: 45,
      minStockLevel: 10,
    },
  });

  const prod2 = await prisma.product.create({
    data: {
      sku: 'PROD-MONITOR-4K',
      name: 'UltraSharp 27" 4K Monitor',
      description: 'IPS Display with USB-C Hub and HDR Support',
      price: 499.50,
      stockQuantity: 3, // Low stock for dashboard alert!
      minStockLevel: 5,
    },
  });

  const prod3 = await prisma.product.create({
    data: {
      sku: 'PROD-DOCK-HUB',
      name: 'Thunderbolt 4 Docking Station',
      description: 'Dual 4K display output with 90W power delivery',
      price: 219.00,
      stockQuantity: 28,
      minStockLevel: 8,
    },
  });

  console.log('Created Products:', [prod1.sku, prod2.sku, prod3.sku]);

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';
import { env } from '../config/env';
import { handleSuccess, handleError } from '../utils/helpers';

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, name, businessName, phone } = req.body;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Create business
    const slug = businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const business = await prisma.business.create({
      data: {
        name: businessName,
        slug,
        email,
        phone,
      },
    });

    // Create default roles
    const adminRole = await prisma.role.create({
      data: {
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

    const mozoRole = await prisma.role.create({
      data: {
        name: 'mozo',
        description: 'Mozo/Waiter',
        businessId: business.id,
        permissions: {
          orders: { read: true, write: true },
          clients: { read: true },
        },
      },
    });

    const cajeroRole = await prisma.role.create({
      data: {
        name: 'cajero',
        description: 'Cajero/Cashier',
        businessId: business.id,
        permissions: {
          orders: { read: true, write: true },
          payments: { read: true, write: true },
          clients: { read: true },
        },
      },
    });

    const cocineroRole = await prisma.role.create({
      data: {
        name: 'cocinero',
        description: 'Cocinero/Cook',
        businessId: business.id,
        permissions: {
          orders: { read: true },
          products: { read: true },
        },
      },
    });

    // Create user
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone,
        businessId: business.id,
        roleId: adminRole.id,
      },
      include: { role: true },
    });

    // Create default cash register
    await prisma.cashRegister.create({
      data: {
        name: 'Caja Principal',
        businessId: business.id,
      },
    });

    // Create default payment methods
    const paymentMethods = ['Efectivo', 'Tarjeta de Débito', 'Tarjeta de Crédito', 'Mercado Pago', 'Transferencia'];
    for (const method of paymentMethods) {
      await prisma.paymentMethod.create({
        data: {
          name: method,
          businessId: business.id,
        },
      });
    }

    // Create default expense category
    const expenseCategories = ['Insumos', 'Servicios', 'Alquiler', 'Sueldos', 'Mantenimiento', 'Otros'];
    for (const category of expenseCategories) {
      await prisma.expenseCategory.create({
        data: {
          name: category,
          businessId: business.id,
        },
      });
    }

    // Generate token
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        businessId: business.id,
        roleId: user.roleId,
        role: user.role.name,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );

    handleSuccess(res, {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role.name,
      },
      business: {
        id: business.id,
        name: business.name,
        slug: business.slug,
      },
      token,
    }, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true, business: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ error: 'Account is disabled' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        businessId: user.businessId,
        roleId: user.roleId,
        role: user.role.name,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );

    handleSuccess(res, {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role.name,
        avatar: user.avatar,
      },
      business: {
        id: user.business.id,
        name: user.business.name,
        slug: user.business.slug,
        logo: user.business.logo,
      },
      token,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const me = async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: { select: { name: true, permissions: true } },
        business: { select: { id: true, name: true, slug: true, logo: true } },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    handleSuccess(res, user);
  } catch (error) {
    handleError(res, error);
  }
};

export const loginWithPin = async (req: Request, res: Response) => {
  try {
    const { email, pin } = req.body;

    if (!email || !pin) {
      return res.status(400).json({ error: 'Email y PIN son requeridos' });
    }

    const user = await prisma.user.findFirst({
      where: { email: email.toLowerCase(), pin, isActive: true },
      include: { role: true, business: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Email o PIN incorrecto' });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        businessId: user.businessId,
        roleId: user.roleId,
        role: user.role.name,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );

    handleSuccess(res, {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role.name,
        avatar: user.avatar,
      },
      business: {
        id: user.business.id,
        name: user.business.name,
        slug: user.business.slug,
        logo: user.business.logo,
      },
      token,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const getUsersForPinLogin = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.query;
    if (!businessId) {
      return res.status(400).json({ error: 'businessId is required' });
    }
    const where: any = { isActive: true, pin: { not: null }, businessId: businessId as string };

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        avatar: true,
        role: { select: { name: true } },
      },
      orderBy: { name: 'asc' },
    });

    handleSuccess(res, users);
  } catch (error) {
    handleError(res, error);
  }
};

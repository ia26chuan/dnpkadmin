import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { handleSuccess, handleError, handlePaginated, getPaginationParams, getSearchFilter } from '../utils/helpers';

export const getRoles = async (req: Request, res: Response) => {
  try {
    const roles = await prisma.role.findMany({
      where: { businessId: req.user!.businessId },
      orderBy: { name: 'asc' },
    });
    handleSuccess(res, roles);
  } catch (error) {
    handleError(res, error);
  }
};

export const createRole = async (req: Request, res: Response) => {
  try {
    const { name, description, permissions } = req.body;

    const existing = await prisma.role.findFirst({
      where: { name, businessId: req.user!.businessId },
    });

    if (existing) {
      return res.status(400).json({ success: false, error: 'Ya existe un rol con ese nombre' });
    }

    const role = await prisma.role.create({
      data: {
        name,
        description,
        permissions: permissions || {},
        businessId: req.user!.businessId,
      },
    });

    handleSuccess(res, role, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateRole = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, permissions } = req.body;

    const role = await prisma.role.update({
      where: { id },
      data: { name, description, permissions },
    });

    handleSuccess(res, role);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteRole = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const usersWithRole = await prisma.user.count({
      where: { roleId: id },
    });

    if (usersWithRole > 0) {
      return res.status(400).json({ success: false, error: 'No se puede eliminar: hay usuarios con este rol' });
    }

    await prisma.role.delete({ where: { id } });
    handleSuccess(res, { message: 'Rol eliminado' });
  } catch (error) {
    handleError(res, error);
  }
};

export const getUsers = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const search = req.query.search as string;

    const where = {
      businessId: req.user!.businessId,
      ...getSearchFilter(search, ['name', 'email']),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          avatar: true,
          isActive: true,
          createdAt: true,
          role: { select: { id: true, name: true } },
        },
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      prisma.user.count({ where }),
    ]);

    handlePaginated(res, users, total, page, limit);
  } catch (error) {
    handleError(res, error);
  }
};

export const getUser = async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        isActive: true,
        createdAt: true,
        role: { select: { id: true, name: true, permissions: true } },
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

export const createUser = async (req: Request, res: Response) => {
  try {
    const { email, password, name, phone, roleId, pin } = req.body;

    const existingUser = await prisma.user.findFirst({
      where: { email, businessId: req.user!.businessId },
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone,
        pin,
        businessId: req.user!.businessId,
        roleId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        isActive: true,
        role: { select: { id: true, name: true } },
      },
    });

    handleSuccess(res, user, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { name, phone, roleId, pin, isActive } = req.body;

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        name,
        phone,
        roleId,
        pin,
        isActive,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        isActive: true,
        role: { select: { id: true, name: true } },
      },
    });

    handleSuccess(res, user);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    await prisma.user.delete({
      where: { id: req.params.id },
    });

    handleSuccess(res, { message: 'User deleted' });
  } catch (error) {
    handleError(res, error);
  }
};

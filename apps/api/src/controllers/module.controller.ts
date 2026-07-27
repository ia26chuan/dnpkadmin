import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

const DEFAULT_MODULES = [
  { code: 'pos', name: 'Punto de Venta', group: 'OPERATIONS', icon: 'ShoppingCart', sortOrder: 1 },
  { code: 'products', name: 'Productos', group: 'OPERATIONS', icon: 'Package', sortOrder: 2 },
  { code: 'stock', name: 'Stock', group: 'OPERATIONS', icon: 'Package', sortOrder: 3 },
  { code: 'cash-register', name: 'Caja', group: 'OPERATIONS', icon: 'Wallet', sortOrder: 4 },
  { code: 'tables', name: 'Mesas', group: 'SALON', icon: 'Grid3X3', sortOrder: 1 },
  { code: 'kitchen', name: 'Cocina', group: 'SALON', icon: 'ChefHat', sortOrder: 2 },
  { code: 'bar', name: 'Barra', group: 'SALON', icon: 'Wine', sortOrder: 3 },
  { code: 'reservations', name: 'Reservas', group: 'SALON', icon: 'Calendar', sortOrder: 4 },
  { code: 'clients', name: 'Clientes', group: 'PEOPLE', icon: 'Users', sortOrder: 1 },
  { code: 'suppliers', name: 'Proveedores', group: 'PEOPLE', icon: 'Truck', sortOrder: 2 },
  { code: 'users', name: 'Usuarios', group: 'PEOPLE', icon: 'UserCog', sortOrder: 3 },
  { code: 'events', name: 'Eventos', group: 'MANAGEMENT', icon: 'Calendar', sortOrder: 1 },
  { code: 'coupons', name: 'Cupones', group: 'MANAGEMENT', icon: 'Tag', sortOrder: 2 },
  { code: 'tasks', name: 'Tareas', group: 'MANAGEMENT', icon: 'ClipboardCheck', sortOrder: 3 },
  { code: 'loyalty', name: 'Fidelización', group: 'MANAGEMENT', icon: 'Award', sortOrder: 4 },
  { code: 'expenses', name: 'Gastos', group: 'MANAGEMENT', icon: 'Receipt', sortOrder: 5 },
  { code: 'settings', name: 'Configuración', group: 'SYSTEM', icon: 'Settings', sortOrder: 1 },
];

// Admin: get all modules for the business
export const getModules = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;

    let modules = await prisma.module.findMany({
      where: { businessId },
      orderBy: [{ group: 'asc' }, { sortOrder: 'asc' }],
    });

    if (modules.length === 0) {
      await prisma.module.createMany({
        data: DEFAULT_MODULES.map((m) => ({
          ...m,
          businessId,
          isActive: true,
        })),
      });
      modules = await prisma.module.findMany({
        where: { businessId },
        orderBy: [{ group: 'asc' }, { sortOrder: 'asc' }],
      });
    }

    handleSuccess(res, modules);
  } catch (error) {
    handleError(res, error);
  }
};

// Admin: get modules assigned to a role
export const getRoleModules = async (req: Request, res: Response) => {
  try {
    const { roleId } = req.params;
    const businessId = req.user!.businessId;

    const role = await prisma.role.findFirst({
      where: { id: roleId, businessId },
    });
    if (!role) {
      return res.status(404).json({ success: false, error: 'Rol no encontrado' });
    }

    const roleModules = await prisma.roleModule.findMany({
      where: { roleId },
      include: { module: true },
    });

    handleSuccess(res, roleModules.map((rm) => rm.module));
  } catch (error) {
    handleError(res, error);
  }
};

// Admin: assign modules to a role (replaces all)
export const assignRoleModules = async (req: Request, res: Response) => {
  try {
    const { roleId } = req.params;
    const { moduleIds } = req.body; // string[] of module IDs
    const businessId = req.user!.businessId;

    const role = await prisma.role.findFirst({
      where: { id: roleId, businessId },
    });
    if (!role) {
      return res.status(404).json({ success: false, error: 'Rol no encontrado' });
    }

    // Delete existing
    await prisma.roleModule.deleteMany({ where: { roleId } });

    // Create new assignments
    if (moduleIds && moduleIds.length > 0) {
      await prisma.roleModule.createMany({
        data: moduleIds.map((moduleId: string) => ({ roleId, moduleId })),
      });
    }

    handleSuccess(res, { success: true });
  } catch (error) {
    handleError(res, error);
  }
};

// Current user: get my active modules (based on my role)
export const getMyActiveModules = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const businessId = req.user!.businessId;

    // Ensure modules exist
    let modules = await prisma.module.findMany({
      where: { businessId },
    });

    if (modules.length === 0) {
      await prisma.module.createMany({
        data: DEFAULT_MODULES.map((m) => ({
          ...m,
          businessId,
          isActive: true,
        })),
      });
      modules = await prisma.module.findMany({ where: { businessId } });
    }

    // Get user's role
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { roleId: true },
    });

    if (!user) {
      return handleSuccess(res, []);
    }

    // Check if role has any RoleModule records
    const roleModuleCount = await prisma.roleModule.count({
      where: { roleId: user.roleId },
    });

    if (roleModuleCount === 0) {
      // No role assignments = all active modules (backwards compatible)
      const activeCodes = modules.filter((m) => m.isActive).map((m) => m.code);
      return handleSuccess(res, activeCodes);
    }

    // Return only assigned + active modules
    const roleModules = await prisma.roleModule.findMany({
      where: { roleId: user.roleId },
      include: { module: true },
    });

    const activeCodes = roleModules
      .filter((rm) => rm.module.isActive)
      .map((rm) => rm.module.code);

    handleSuccess(res, activeCodes);
  } catch (error) {
    handleError(res, error);
  }
};

// Admin: toggle module active state globally
export const toggleModule = async (req: Request, res: Response) => {
  try {
    const { code } = req.params;
    const businessId = req.user!.businessId;

    const module = await prisma.module.findFirst({
      where: { code, businessId },
    });

    if (!module) {
      return res.status(404).json({ success: false, error: 'Módulo no encontrado' });
    }

    const updated = await prisma.module.update({
      where: { id: module.id },
      data: { isActive: !module.isActive },
    });

    handleSuccess(res, updated);
  } catch (error) {
    handleError(res, error);
  }
};

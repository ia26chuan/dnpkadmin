import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

const todayStr = () => new Date().toISOString().split('T')[0];

// ==================== EMPLOYEE ROUTES ====================

export const getMyTasks = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const today = todayStr();

    const userGroups = await prisma.userTaskGroup.findMany({
      where: { userId },
      include: {
        group: {
          include: {
            tasks: {
              where: { isActive: true },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    const taskIds = userGroups.flatMap((ug) => ug.group.tasks.map((t) => t.id));

    const existingHistory = await prisma.taskHistory.findMany({
      where: {
        userId,
        date: today,
        taskId: { in: taskIds },
      },
    });

    const historyMap = new Map(existingHistory.map((h) => [h.taskId, h]));

    const groups = userGroups.map((ug) => ({
      id: ug.group.id,
      name: ug.group.name,
      tasks: ug.group.tasks.map((task) => {
        const history = historyMap.get(task.id);
        return {
          id: task.id,
          text: task.text,
          type: task.type,
          order: task.order,
          completed: history?.completed ?? false,
          completedAt: history?.completedAt ?? null,
        };
      }),
    }));

    const totalTasks = groups.flatMap((g) => g.tasks).length;
    const completedTasks = groups.flatMap((g) => g.tasks).filter((t) => t.completed).length;

    handleSuccess(res, {
      date: today,
      groups,
      totalTasks,
      completedTasks,
      percentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const toggleTask = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const taskId = req.params.id;
    const today = todayStr();

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { group: true },
    });

    if (!task) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    if (task.type === 'SALIDA') {
      const userGroups = await prisma.userTaskGroup.findMany({
        where: { userId },
        include: {
          group: {
            include: {
              tasks: {
                where: { isActive: true, type: 'ENTRADA' },
              },
            },
          },
        },
      });

      const entradaTaskIds = userGroups.flatMap((ug) => ug.group.tasks.map((t) => t.id));

      const entradaHistory = await prisma.taskHistory.findMany({
        where: {
          userId,
          date: today,
          taskId: { in: entradaTaskIds },
          completed: true,
        },
      });

      const allEntradaCompleted = entradaTaskIds.length === entradaHistory.length;

      if (!allEntradaCompleted) {
        return res.status(400).json({
          success: false,
          error: 'Debes completar todas las tareas de ingreso primero',
        });
      }
    }

    const existing = await prisma.taskHistory.findUnique({
      where: {
        userId_taskId_date: {
          userId,
          taskId,
          date: today,
        },
      },
    });

    let history;
    if (existing) {
      history = await prisma.taskHistory.update({
        where: { id: existing.id },
        data: {
          completed: !existing.completed,
          completedAt: !existing.completed ? new Date() : null,
        },
      });
    } else {
      history = await prisma.taskHistory.create({
        data: {
          userId,
          taskId,
          date: today,
          completed: true,
          completedAt: new Date(),
        },
      });
    }

    if (req.io) {
      req.io.to(`tasks:${req.user!.businessId}`).emit('task:updated', {
        userId: req.user!.userId,
        taskId,
        completed: history.completed,
      });
    }

    handleSuccess(res, {
      taskId,
      completed: history.completed,
      completedAt: history.completedAt,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const getMyHistory = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;

    const history = await prisma.taskHistory.findMany({
      where: { userId },
      include: {
        task: {
          include: { group: { select: { name: true } } },
        },
      },
      orderBy: { date: 'desc' },
      take: 30,
    });

    const groupedByDate: Record<string, any[]> = {};
    for (const h of history) {
      if (!groupedByDate[h.date]) groupedByDate[h.date] = [];
      groupedByDate[h.date].push({
        id: h.id,
        taskId: h.taskId,
        taskText: h.task.text,
        taskType: h.task.type,
        groupName: h.task.group.name,
        completed: h.completed,
        completedAt: h.completedAt,
      });
    }

    const result = Object.entries(groupedByDate).map(([date, tasks]) => {
      const total = tasks.length;
      const completed = tasks.filter((t) => t.completed).length;
      return {
        date,
        total,
        completed,
        percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
        tasks,
      };
    });

    handleSuccess(res, result);
  } catch (error) {
    handleError(res, error);
  }
};

// ==================== ADMIN/GERENTE ROUTES ====================

export const getTaskGroups = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;

    const groups = await prisma.taskGroup.findMany({
      where: { businessId, isActive: true },
      include: {
        tasks: {
          where: { isActive: true },
          orderBy: { order: 'asc' },
        },
        _count: {
          select: { userGroups: true, tasks: { where: { isActive: true } } },
        },
      },
      orderBy: { name: 'asc' },
    });

    handleSuccess(res, groups);
  } catch (error) {
    handleError(res, error);
  }
};

export const createTaskGroup = async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    const businessId = req.user!.businessId;

    const group = await prisma.taskGroup.create({
      data: { name, businessId },
    });

    handleSuccess(res, group, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateTaskGroup = async (req: Request, res: Response) => {
  try {
    const { name } = req.body;

    const group = await prisma.taskGroup.update({
      where: { id: req.params.id },
      data: { name },
    });

    handleSuccess(res, group);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteTaskGroup = async (req: Request, res: Response) => {
  try {
    const groupId = req.params.id;

    await prisma.taskHistory.deleteMany({
      where: { task: { groupId } },
    });

    await prisma.userTaskGroup.deleteMany({
      where: { groupId },
    });

    await prisma.task.deleteMany({
      where: { groupId },
    });

    await prisma.taskGroup.delete({
      where: { id: groupId },
    });

    handleSuccess(res, { deleted: true });
  } catch (error) {
    handleError(res, error);
  }
};

export const getGroupTasks = async (req: Request, res: Response) => {
  try {
    const tasks = await prisma.task.findMany({
      where: { groupId: req.params.groupId, isActive: true },
      orderBy: { order: 'asc' },
    });

    handleSuccess(res, tasks);
  } catch (error) {
    handleError(res, error);
  }
};

export const createTask = async (req: Request, res: Response) => {
  try {
    const { text, type, order } = req.body;
    const businessId = req.user!.businessId;

    const task = await prisma.task.create({
      data: {
        text,
        type,
        order: order ?? 0,
        groupId: req.params.groupId,
        businessId,
      },
    });

    handleSuccess(res, task, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateTask = async (req: Request, res: Response) => {
  try {
    const { text, type, order } = req.body;

    const task = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        ...(text !== undefined && { text }),
        ...(type !== undefined && { type }),
        ...(order !== undefined && { order }),
      },
    });

    handleSuccess(res, task);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteTask = async (req: Request, res: Response) => {
  try {
    const taskId = req.params.id;

    await prisma.taskHistory.deleteMany({
      where: { taskId },
    });

    await prisma.task.delete({
      where: { id: taskId },
    });

    handleSuccess(res, { deleted: true });
  } catch (error) {
    handleError(res, error);
  }
};

export const getMonitor = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const today = todayStr();

    const users = await prisma.user.findMany({
      where: { businessId, isActive: true },
      include: {
        role: { select: { name: true } },
        taskGroups: {
          include: {
            group: {
              include: {
                tasks: {
                  where: { isActive: true },
                  orderBy: { order: 'asc' },
                },
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    const result = await Promise.all(
      users.map(async (user) => {
        const taskIds = user.taskGroups.flatMap((ug) =>
          ug.group.tasks.map((t) => t.id)
        );

        const history = await prisma.taskHistory.findMany({
          where: {
            userId: user.id,
            date: today,
            taskId: { in: taskIds },
          },
        });

        const historyMap = new Map(history.map((h) => [h.taskId, h]));
        const totalTasks = taskIds.length;
        const completedTasks = history.filter((h) => h.completed).length;

        const entradaTasks = user.taskGroups.flatMap((ug) =>
          ug.group.tasks.filter((t) => t.type === 'ENTRADA')
        );
        const salidaTasks = user.taskGroups.flatMap((ug) =>
          ug.group.tasks.filter((t) => t.type === 'SALIDA')
        );

        const entradaCompleted = entradaTasks.filter((t) => {
          const h = historyMap.get(t.id);
          return h?.completed;
        }).length;

        const salidaCompleted = salidaTasks.filter((t) => {
          const h = historyMap.get(t.id);
          return h?.completed;
        }).length;

        let status: 'not-started' | 'in-progress' | 'complete' = 'not-started';
        if (completedTasks === totalTasks && totalTasks > 0) {
          status = 'complete';
        } else if (completedTasks > 0) {
          status = 'in-progress';
        }

        return {
          id: user.id,
          name: user.name,
          avatar: user.avatar,
          role: user.role.name,
          groups: user.taskGroups.map((ug) => ug.group.name),
          totalTasks,
          completedTasks,
          percentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
          status,
          entrada: { total: entradaTasks.length, completed: entradaCompleted },
          salida: { total: salidaTasks.length, completed: salidaCompleted },
          tasks: taskIds.map((taskId) => {
            let taskText = '';
            let taskType: string = 'ENTRADA';
            let groupName = '';
            for (const ug of user.taskGroups) {
              const found = ug.group.tasks.find((t) => t.id === taskId);
              if (found) {
                taskText = found.text;
                taskType = found.type;
                groupName = ug.group.name;
                break;
              }
            }
            const h = historyMap.get(taskId);
            return {
              id: taskId,
              text: taskText,
              type: taskType,
              groupName,
              completed: h?.completed ?? false,
              completedAt: h?.completedAt ?? null,
            };
          }),
        };
      })
    );

    handleSuccess(res, result);
  } catch (error) {
    handleError(res, error);
  }
};

export const getMonitorByDate = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const date = (req.query.date as string) || todayStr();

    const users = await prisma.user.findMany({
      where: { businessId, isActive: true },
      include: {
        role: { select: { name: true } },
        taskGroups: {
          include: {
            group: {
              include: {
                tasks: {
                  where: { isActive: true },
                  orderBy: { order: 'asc' },
                },
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    const result = await Promise.all(
      users.map(async (user) => {
        const taskIds = user.taskGroups.flatMap((ug) =>
          ug.group.tasks.map((t) => t.id)
        );

        const history = await prisma.taskHistory.findMany({
          where: {
            userId: user.id,
            date,
            taskId: { in: taskIds },
          },
        });

        const historyMap = new Map(history.map((h) => [h.taskId, h]));
        const totalTasks = taskIds.length;
        const completedTasks = history.filter((h) => h.completed).length;

        let status: 'not-started' | 'in-progress' | 'complete' = 'not-started';
        if (completedTasks === totalTasks && totalTasks > 0) {
          status = 'complete';
        } else if (completedTasks > 0) {
          status = 'in-progress';
        }

        return {
          id: user.id,
          name: user.name,
          role: user.role.name,
          groups: user.taskGroups.map((ug) => ug.group.name),
          totalTasks,
          completedTasks,
          percentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
          status,
          tasks: taskIds.map((taskId) => {
            let taskText = '';
            let taskType: string = 'ENTRADA';
            let groupName = '';
            for (const ug of user.taskGroups) {
              const found = ug.group.tasks.find((t) => t.id === taskId);
              if (found) {
                taskText = found.text;
                taskType = found.type;
                groupName = ug.group.name;
                break;
              }
            }
            const h = historyMap.get(taskId);
            return {
              id: taskId,
              text: taskText,
              type: taskType,
              groupName,
              completed: h?.completed ?? false,
              completedAt: h?.completedAt ?? null,
            };
          }),
        };
      })
    );

    handleSuccess(res, { date, users: result });
  } catch (error) {
    handleError(res, error);
  }
};

export const getEmployees = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const today = todayStr();

    const users = await prisma.user.findMany({
      where: { businessId, isActive: true },
      include: {
        role: { select: { id: true, name: true } },
        taskGroups: {
          include: {
            group: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    const result = await Promise.all(
      users.map(async (user) => {
        const taskArrays = await Promise.all(
          user.taskGroups.map((ug) =>
            prisma.task.findMany({
              where: { groupId: ug.group.id, isActive: true },
              select: { id: true },
            })
          )
        );
        const taskIds = taskArrays.flat().map((t) => t.id);

        const history = await prisma.taskHistory.findMany({
          where: {
            userId: user.id,
            date: today,
            taskId: { in: taskIds },
          },
        });

        const totalTasks = taskIds.length;
        const completedTasks = history.filter((h) => h.completed).length;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: user.role,
          groups: user.taskGroups.map((ug) => ({
            id: ug.group.id,
            name: ug.group.name,
          })),
          todayStats: {
            totalTasks,
            completedTasks,
            percentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
          },
        };
      })
    );

    handleSuccess(res, result);
  } catch (error) {
    handleError(res, error);
  }
};

export const resetUserTasks = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;
    const today = todayStr();

    await prisma.taskHistory.deleteMany({
      where: {
        userId,
        date: today,
      },
    });

    handleSuccess(res, { reset: true, date: today });
  } catch (error) {
    handleError(res, error);
  }
};

export const assignGroup = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;
    const { groupId } = req.body;

    await prisma.userTaskGroup.deleteMany({
      where: { userId },
    });

    if (groupId) {
      await prisma.userTaskGroup.create({
        data: { userId, groupId },
      });
    }

    handleSuccess(res, { assigned: true, groupId });
  } catch (error) {
    handleError(res, error);
  }
};

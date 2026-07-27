import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';

export const handleSuccess = <T>(res: Response, data: T, statusCode = 200) => {
  return res.status(statusCode).json({ success: true, data });
};

export const handleError = (res: Response, error: any, statusCode = 500) => {
  console.error('API Error:', error);

  // Handle Prisma known errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case 'P2025':
        return res.status(404).json({ success: false, error: 'Record not found' });
      case 'P2002':
        return res.status(409).json({ success: false, error: 'Record already exists' });
      case 'P2003':
        return res.status(400).json({ success: false, error: 'Related record not found' });
      default:
        return res.status(400).json({ success: false, error: 'Database error' });
    }
  }

  // Don't leak internal error messages in production
  const message = process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : error.message || 'Internal server error';

  return res.status(statusCode).json({ success: false, error: message });
};

export const handlePaginated = <T>(
  res: Response,
  data: T[],
  total: number,
  page: number,
  limit: number
) => {
  return res.status(200).json({
    success: true,
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getPaginationParams = (query: any) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;
  
  return { page, limit, skip };
};

export const getSearchFilter = (search: string, fields: string[]) => {
  if (!search) return {};
  
  return {
    OR: fields.map((field) => ({
      [field]: { contains: search, mode: 'insensitive' },
    })),
  };
};

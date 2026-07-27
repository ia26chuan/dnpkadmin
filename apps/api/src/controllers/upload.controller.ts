import { Request, Response } from 'express';
import { handleSuccess, handleError } from '../utils/helpers';
import path from 'path';
import fs from 'fs';

const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

export const uploadFile = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    handleSuccess(res, { url: fileUrl, filename: req.file.filename });
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteFile = async (req: Request, res: Response) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(UPLOADS_DIR, filename);
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    handleSuccess(res, { deleted: true });
  } catch (error) {
    handleError(res, error);
  }
};

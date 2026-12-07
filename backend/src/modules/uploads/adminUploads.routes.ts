import { Router } from 'express';
import { badRequest } from '../../lib/errors';
import { imageUpload } from '../../middlewares/upload';

export const adminUploadsRouter = Router();

adminUploadsRouter.post('/', imageUpload.single('file'), (req, res, next) => {
  try {
    if (!req.file) {
      throw badRequest('VALIDATION_ERROR', 'Aucun fichier image fourni.');
    }

    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      filename: req.file.filename,
      size: req.file.size,
      mimeType: req.file.mimetype,
    });
  } catch (err) {
    next(err);
  }
});

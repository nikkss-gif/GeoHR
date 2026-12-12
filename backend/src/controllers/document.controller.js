import fs from 'fs';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import * as documentService from '../services/document.service.js';

export const list = asyncHandler(async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    if (!req.user.employee) {
      throw new ApiError(400, 'Employee profile required.');
    }
    const items = await documentService.listMyDocuments(req.user.employee.id);
    return res.json({ success: true, data: { items, pagination: { page: 1, limit: items.length, total: items.length, totalPages: 1 } } });
  }

  const { category = '', employeeId = '', search = '', page = '1', limit = '20' } = req.query;
  const data = await documentService.listDocuments({
    category,
    employeeId,
    search,
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20)),
  });
  res.json({ success: true, data });
});

export const upload = asyncHandler(async (req, res) => {
  const doc = await documentService.createDocumentRecord({
    file: req.file,
    body: req.body,
    actor: req.user,
  });
  res.status(201).json({ success: true, data: doc });
});

export const download = asyncHandler(async (req, res) => {
  const doc = await documentService.getDocumentForDownload(req.params.id, req.user);
  if (!doc.filePath || !fs.existsSync(doc.filePath)) {
    throw new ApiError(404, 'Stored document file is no longer available on disk.');
  }
  res.download(doc.filePath, doc.originalName);
});

export const remove = asyncHandler(async (req, res) => {
  const result = await documentService.deleteDocument(req.params.id, req.user);
  res.json({ success: true, ...result });
});

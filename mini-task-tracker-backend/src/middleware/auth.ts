import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
  };
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authorization header missing or malformed.' });
    return;
  }

  const token = authHeader.substring('Bearer '.length);

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId?: string } | undefined;
    if (!decoded?.userId) {
      res.status(401).json({ message: 'Invalid token.' });
      return;
    }

    req.user = { id: decoded.userId };
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token.' });
  }
}


// /src/middleware/authorisation.ts

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export const authenticateToken = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

    if (!token) {
        return res.status(401).json({ error: "No token provided." }); // Unauthorized
    }

    jwt.verify(token, process.env.JWT_SECRET as string, (err: any, player: any) => {
        if (err) {
            return res.status(403).json({ error: "Token is not valid." }); // Forbidden
        }
        req.player = player;
        next();
    });
};

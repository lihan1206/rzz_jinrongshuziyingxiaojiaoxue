import { type Request, type Response, type NextFunction } from 'express'
import jwt from 'jsonwebtoken'

const JWT_SECRET = 'jinrong_digital_marketing_secret_key_2024'

export interface JwtPayload {
  id: number
  username: string
  role: string
  realName: string
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ code: 1, message: '未登录或登录已过期' })
    return
  }

  const token = authHeader.substring(7)
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload
    req.user = decoded
    next()
  } catch {
    res.status(401).json({ code: 1, message: '登录已过期，请重新登录' })
  }
}

export function roleCheck(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ code: 1, message: '未登录' })
      return
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ code: 1, message: '无权限访问' })
      return
    }
    next()
  }
}

export { JWT_SECRET }

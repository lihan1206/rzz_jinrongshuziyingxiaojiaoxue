import { Router, type Request, type Response } from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { getDb, saveDb } from '../db.js'
import { authMiddleware, JWT_SECRET } from '../middleware/auth.js'

const router = Router()

router.post('/login', (req: Request, res: Response): void => {
  const { username, password } = req.body
  if (!username || !password) {
    res.json({ code: 1, message: '用户名和密码不能为空' })
    return
  }

  const db = getDb()
  const rows = db.exec('SELECT * FROM users WHERE username = ? AND status = \'active\'', [username])

  if (!rows[0]?.values?.length) {
    res.json({ code: 1, message: '用户名或密码错误' })
    return
  }

  const cols = rows[0].columns
  const vals = rows[0].values[0]
  const user: Record<string, unknown> = {}
  cols.forEach((col, i) => { user[col] = vals[i] })

  if (!bcrypt.compareSync(password, user.password as string)) {
    res.json({ code: 1, message: '用户名或密码错误' })
    return
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role, realName: user.real_name },
    JWT_SECRET,
    { expiresIn: '7d' }
  )

  res.json({
    code: 0,
    message: 'success',
    data: {
      token,
      user: {
        id: user.id,
        username: user.username,
        realName: user.real_name,
        role: user.role,
      }
    }
  })
})

router.get('/profile', authMiddleware, (req: Request, res: Response): void => {
  const db = getDb()
  const rows = db.exec('SELECT id, username, real_name, role, status, created_at FROM users WHERE id = ?', [req.user!.id])

  if (!rows[0]?.values?.length) {
    res.json({ code: 1, message: '用户不存在' })
    return
  }

  const cols = rows[0].columns
  const vals = rows[0].values[0]
  const user: Record<string, unknown> = {}
  cols.forEach((col, i) => { user[col] = vals[i] })

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: user.id,
      username: user.username,
      realName: user.real_name,
      role: user.role,
      status: user.status,
      createdAt: user.created_at,
    }
  })
})

export default router

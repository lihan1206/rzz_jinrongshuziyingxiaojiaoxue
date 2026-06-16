import { Router, type Request, type Response } from 'express'
import bcrypt from 'bcryptjs'
import { getDb, saveDb } from '../db.js'
import { authMiddleware, roleCheck } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

function rowToObject(columns: string[], values: unknown[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {}
  columns.forEach((col, i) => { obj[col] = values[i] })
  return obj
}

router.get('/', (req: Request, res: Response): void => {
  const db = getDb()
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.max(1, Number(req.query.pageSize) || 10)
  const search = (req.query.keyword as string || '') || (req.query.search as string || '')
  const role = req.query.role as string || ''

  let where = 'WHERE 1=1'
  const params: unknown[] = []

  if (search) {
    where += ' AND (username LIKE ? OR real_name LIKE ?)'
    params.push(`%${search}%`, `%${search}%`)
  }
  if (role) {
    where += ' AND role = ?'
    params.push(role)
  }

  const countRows = db.exec(`SELECT COUNT(*) as total FROM users ${where}`, params)
  const total = (countRows[0]?.values[0]?.[0] as number) || 0

  const offset = (page - 1) * pageSize
  const rows = db.exec(
    `SELECT id, username, real_name, role, status, created_at FROM users ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  )

  const list = (rows[0]?.values || []).map(v => {
    const obj = rowToObject(rows[0].columns, v)
    return {
      id: obj.id,
      username: obj.username,
      realName: obj.real_name,
      role: obj.role,
      status: obj.status,
      createdAt: obj.created_at,
    }
  })

  res.json({ code: 0, message: 'success', data: { list, total, page, pageSize } })
})

router.post('/', roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const { username, password, realName, role } = req.body

  if (!username || !password || !realName || !role) {
    res.json({ code: 1, message: '缺少必要字段' })
    return
  }

  if (!['admin', 'teacher', 'student'].includes(role)) {
    res.json({ code: 1, message: '无效的角色类型' })
    return
  }

  const db = getDb()
  const existing = db.exec('SELECT id FROM users WHERE username = ?', [username])
  if (existing[0]?.values?.length) {
    res.json({ code: 1, message: '用户名已存在' })
    return
  }

  const hashedPwd = bcrypt.hashSync(password, 10)
  db.run(
    'INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)',
    [username, hashedPwd, realName, role]
  )
  saveDb()

  const newUser = db.exec('SELECT id, username, real_name, role, status, created_at FROM users WHERE username = ?', [username])
  const obj = rowToObject(newUser[0].columns, newUser[0].values[0])

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      username: obj.username,
      realName: obj.real_name,
      role: obj.role,
      status: obj.status,
      createdAt: obj.created_at,
    }
  })
})

router.put('/:id', (req: Request, res: Response): void => {
  const userId = req.params.id
  const { realName, role, password, status } = req.body

  const db = getDb()
  const existing = db.exec('SELECT id FROM users WHERE id = ?', [userId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '用户不存在' })
    return
  }

  const updates: string[] = []
  const params: unknown[] = []

  if (realName !== undefined) { updates.push('real_name = ?'); params.push(realName) }
  if (role !== undefined) {
    if (!['admin', 'teacher', 'student'].includes(role)) {
      res.json({ code: 1, message: '无效的角色类型' })
      return
    }
    updates.push('role = ?'); params.push(role)
  }
  if (password !== undefined) { updates.push('password = ?'); params.push(bcrypt.hashSync(password, 10)) }
  if (status !== undefined) {
    if (!['active', 'disabled'].includes(status)) {
      res.json({ code: 1, message: '无效的状态' })
      return
    }
    updates.push('status = ?'); params.push(status)
  }

  if (!updates.length) {
    res.json({ code: 1, message: '没有需要更新的字段' })
    return
  }

  params.push(userId)
  db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params)
  saveDb()

  const updated = db.exec('SELECT id, username, real_name, role, status, created_at FROM users WHERE id = ?', [userId])
  const obj = rowToObject(updated[0].columns, updated[0].values[0])

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      username: obj.username,
      realName: obj.real_name,
      role: obj.role,
      status: obj.status,
      createdAt: obj.created_at,
    }
  })
})

router.delete('/:id', (req: Request, res: Response): void => {
  const userId = req.params.id
  const db = getDb()

  const existing = db.exec('SELECT id FROM users WHERE id = ?', [userId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '用户不存在' })
    return
  }

  db.run('UPDATE users SET status = ? WHERE id = ?', ['disabled', userId])
  saveDb()

  res.json({ code: 0, message: 'success' })
})

export default router

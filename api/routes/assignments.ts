import { Router, type Request, type Response } from 'express'
import { getDb, saveDb } from '../db.js'
import { authMiddleware, roleCheck } from '../middleware/auth.js'

const router = Router()

function rowToObject(columns: string[], values: unknown[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {}
  columns.forEach((col, i) => { obj[col] = values[i] })
  return obj
}

router.get('/', authMiddleware, (req: Request, res: Response): void => {
  const db = getDb()
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.max(1, Number(req.query.pageSize) || 10)
  const courseId = req.query.courseId as string || ''
  const status = req.query.status as string || ''

  let where = 'WHERE 1=1'
  const params: unknown[] = []

  if (courseId) {
    where += ' AND a.course_id = ?'
    params.push(courseId)
  }

  if (req.user!.role === 'student') {
    where += ' AND a.course_id IN (SELECT id FROM courses)'
  }

  const countRows = db.exec(`SELECT COUNT(*) as total FROM assignments a ${where}`, params)
  const total = (countRows[0]?.values[0]?.[0] as number) || 0

  const offset = (page - 1) * pageSize
  const rows = db.exec(
    `SELECT a.*, c.title as course_title, u.real_name as teacher_name FROM assignments a
     LEFT JOIN courses c ON a.course_id = c.id
     LEFT JOIN users u ON a.teacher_id = u.id
     ${where} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  )

  const list = (rows[0]?.values || []).map(v => {
    const obj = rowToObject(rows[0].columns, v)
    return {
      id: obj.id,
      title: obj.title,
      description: obj.description,
      courseId: obj.course_id,
      courseTitle: obj.course_title,
      teacherId: obj.teacher_id,
      teacherName: obj.teacher_name,
      deadline: obj.deadline,
      createdAt: obj.created_at,
    }
  })

  if (status === 'pending' && req.user!.role === 'student') {
    const filtered = list.filter(item => {
      const subRows = db.exec(
        'SELECT id FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?',
        [item.id, req.user!.id]
      )
      return !subRows[0]?.values?.length
    })
    res.json({ code: 0, message: 'success', data: { list: filtered, total: filtered.length, page, pageSize } })
    return
  }

  if (status === 'submitted' && req.user!.role === 'student') {
    const filtered = list.filter(item => {
      const subRows = db.exec(
        'SELECT id FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?',
        [item.id, req.user!.id]
      )
      return subRows[0]?.values?.length > 0
    })
    res.json({ code: 0, message: 'success', data: { list: filtered, total: filtered.length, page, pageSize } })
    return
  }

  res.json({ code: 0, message: 'success', data: { list, total, page, pageSize } })
})

router.get('/:id', authMiddleware, (req: Request, res: Response): void => {
  const db = getDb()
  const assignmentId = req.params.id

  const rows = db.exec(
    `SELECT a.*, c.title as course_title, u.real_name as teacher_name FROM assignments a
     LEFT JOIN courses c ON a.course_id = c.id
     LEFT JOIN users u ON a.teacher_id = u.id
     WHERE a.id = ?`,
    [assignmentId]
  )
  if (!rows[0]?.values?.length) {
    res.json({ code: 1, message: '作业不存在' })
    return
  }

  const obj = rowToObject(rows[0].columns, rows[0].values[0])

  const subRows = db.exec(
    `SELECT s.*, u.real_name as student_name FROM assignment_submissions s
     JOIN users u ON s.student_id = u.id
     WHERE s.assignment_id = ? ORDER BY s.submitted_at DESC`,
    [assignmentId]
  )
  const submissions = (subRows[0]?.values || []).map(v => {
    const sObj = rowToObject(subRows[0].columns, v)
    return {
      id: sObj.id,
      assignmentId: sObj.assignment_id,
      studentId: sObj.student_id,
      studentName: sObj.student_name,
      content: sObj.content,
      attachment: sObj.attachment,
      submittedAt: sObj.submitted_at,
      score: sObj.score,
      feedback: sObj.feedback,
      gradedAt: sObj.graded_at,
    }
  })

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      title: obj.title,
      description: obj.description,
      courseId: obj.course_id,
      courseTitle: obj.course_title,
      teacherId: obj.teacher_id,
      teacherName: obj.teacher_name,
      deadline: obj.deadline,
      createdAt: obj.created_at,
      submissions,
    }
  })
})

router.post('/', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const { title, description, courseId, deadline } = req.body

  if (!title || !description || !courseId) {
    res.json({ code: 1, message: '作业名称、描述和课程不能为空' })
    return
  }

  const db = getDb()
  db.run(
    'INSERT INTO assignments (title, description, course_id, teacher_id, deadline) VALUES (?, ?, ?, ?, ?)',
    [title, description, courseId, req.user!.id, deadline || null]
  )
  saveDb()

  const newAssignment = db.exec('SELECT * FROM assignments WHERE id = last_insert_rowid()')
  const obj = rowToObject(newAssignment[0].columns, newAssignment[0].values[0])

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      title: obj.title,
      description: obj.description,
      courseId: obj.course_id,
      teacherId: obj.teacher_id,
      deadline: obj.deadline,
      createdAt: obj.created_at,
    }
  })
})

router.put('/:id', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const assignmentId = req.params.id
  const { title, description, deadline } = req.body

  const db = getDb()
  const existing = db.exec('SELECT id, teacher_id FROM assignments WHERE id = ?', [assignmentId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '作业不存在' })
    return
  }

  const owner = existing[0].values[0][1] as number
  if (req.user!.role !== 'admin' && owner !== req.user!.id) {
    res.json({ code: 1, message: '无权限修改此作业' })
    return
  }

  const updates: string[] = []
  const params: unknown[] = []

  if (title !== undefined) { updates.push('title = ?'); params.push(title) }
  if (description !== undefined) { updates.push('description = ?'); params.push(description) }
  if (deadline !== undefined) { updates.push('deadline = ?'); params.push(deadline) }

  if (!updates.length) {
    res.json({ code: 1, message: '没有需要更新的字段' })
    return
  }

  params.push(assignmentId)
  db.run(`UPDATE assignments SET ${updates.join(', ')} WHERE id = ?`, params)
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.delete('/:id', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const assignmentId = req.params.id
  const db = getDb()

  db.run('DELETE FROM assignment_submissions WHERE assignment_id = ?', [assignmentId])
  db.run('DELETE FROM assignments WHERE id = ?', [assignmentId])
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.post('/:id/submit', authMiddleware, roleCheck('student'), (req: Request, res: Response): void => {
  const assignmentId = req.params.id
  const { content, attachment } = req.body

  if (!content) {
    res.json({ code: 1, message: '提交内容不能为空' })
    return
  }

  const db = getDb()
  const existing = db.exec('SELECT id FROM assignments WHERE id = ?', [assignmentId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '作业不存在' })
    return
  }

  const alreadySubmitted = db.exec(
    'SELECT id FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?',
    [assignmentId, req.user!.id]
  )
  if (alreadySubmitted[0]?.values?.length) {
    res.json({ code: 1, message: '已提交过作业' })
    return
  }

  db.run(
    'INSERT INTO assignment_submissions (assignment_id, student_id, content, attachment) VALUES (?, ?, ?, ?)',
    [assignmentId, req.user!.id, content, attachment || null]
  )
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.post('/:id/grade', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const assignmentId = req.params.id
  const { studentId, score, feedback } = req.body

  if (!studentId || score === undefined) {
    res.json({ code: 1, message: '学生ID和分数不能为空' })
    return
  }

  const db = getDb()
  const existing = db.exec(
    'SELECT id FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?',
    [assignmentId, studentId]
  )
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '未找到该学生的提交记录' })
    return
  }

  db.run(
    `UPDATE assignment_submissions SET score = ?, feedback = ?, graded_at = datetime('now','localtime')
     WHERE assignment_id = ? AND student_id = ?`,
    [score, feedback || null, assignmentId, studentId]
  )
  saveDb()

  res.json({ code: 0, message: 'success' })
})

export default router

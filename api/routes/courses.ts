import { Router, type Request, type Response } from 'express'
import { getDb, saveDb } from '../db.js'
import { authMiddleware, roleCheck } from '../middleware/auth.js'

const router = Router()

function rowToObject(columns: string[], values: unknown[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {}
  columns.forEach((col, i) => { obj[col] = values[i] })
  return obj
}

router.get('/', (req: Request, res: Response): void => {
  const db = getDb()
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.max(1, Number(req.query.pageSize) || 10)
  const category = req.query.category as string || ''
  const search = (req.query.keyword as string || '') || (req.query.search as string || '')

  let where = 'WHERE 1=1'
  const params: unknown[] = []

  if (category) {
    where += ' AND c.category = ?'
    params.push(category)
  }
  if (search) {
    where += ' AND (c.title LIKE ? OR c.description LIKE ?)'
    params.push(`%${search}%`, `%${search}%`)
  }

  const countRows = db.exec(`SELECT COUNT(*) as total FROM courses c ${where}`, params)
  const total = (countRows[0]?.values[0]?.[0] as number) || 0

  const offset = (page - 1) * pageSize
  const rows = db.exec(
    `SELECT c.*, u.real_name as teacher_name FROM courses c LEFT JOIN users u ON c.teacher_id = u.id ${where} ORDER BY c.sort_order ASC, c.id DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  )

  const list = (rows[0]?.values || []).map(v => {
    const obj = rowToObject(rows[0].columns, v)
    return {
      id: obj.id,
      title: obj.title,
      description: obj.description,
      category: obj.category,
      teacherId: obj.teacher_id,
      teacherName: obj.teacher_name,
      coverImage: obj.cover_image,
      sortOrder: obj.sort_order,
      createdAt: obj.created_at,
    }
  })

  res.json({ code: 0, message: 'success', data: { list, total, page, pageSize } })
})

router.get('/:id', (req: Request, res: Response): void => {
  const db = getDb()
  const courseId = req.params.id

  const courseRows = db.exec(
    'SELECT c.*, u.real_name as teacher_name FROM courses c LEFT JOIN users u ON c.teacher_id = u.id WHERE c.id = ?',
    [courseId]
  )
  if (!courseRows[0]?.values?.length) {
    res.json({ code: 1, message: '课程不存在' })
    return
  }

  const cObj = rowToObject(courseRows[0].columns, courseRows[0].values[0])

  const chapterRows = db.exec(
    'SELECT * FROM course_chapters WHERE course_id = ? ORDER BY sort_order ASC',
    [courseId]
  )
  const chapters = (chapterRows[0]?.values || []).map(v => {
    const obj = rowToObject(chapterRows[0].columns, v)
    return {
      id: obj.id,
      courseId: obj.course_id,
      title: obj.title,
      contentType: obj.content_type,
      content: obj.content,
      sortOrder: obj.sort_order,
    }
  })

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: cObj.id,
      title: cObj.title,
      description: cObj.description,
      category: cObj.category,
      teacherId: cObj.teacher_id,
      teacherName: cObj.teacher_name,
      coverImage: cObj.cover_image,
      sortOrder: cObj.sort_order,
      createdAt: cObj.created_at,
      chapters,
    }
  })
})

router.post('/', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const { title, description, category, coverImage, sortOrder, chapters } = req.body

  if (!title || !category) {
    res.json({ code: 1, message: '课程名称和分类不能为空' })
    return
  }

  const db = getDb()
  db.run(
    'INSERT INTO courses (title, description, category, teacher_id, cover_image, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [title, description || null, category, req.user!.id, coverImage || null, sortOrder || 0]
  )
  saveDb()

  const newCourse = db.exec('SELECT * FROM courses WHERE id = last_insert_rowid()')
  const obj = rowToObject(newCourse[0].columns, newCourse[0].values[0])

  // 保存章节
  if (chapters && Array.isArray(chapters)) {
    chapters.forEach((chapter: any, index: number) => {
      db.run(
        'INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)',
        [obj.id, chapter.title || '', chapter.contentType || 'text', chapter.content || '', index]
      )
    })
    saveDb()
  }

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      title: obj.title,
      description: obj.description,
      category: obj.category,
      teacherId: obj.teacher_id,
      coverImage: obj.cover_image,
      sortOrder: obj.sort_order,
      createdAt: obj.created_at,
    }
  })
})

router.put('/:id', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const courseId = req.params.id
  const { title, description, category, coverImage, sortOrder } = req.body

  const db = getDb()
  const existing = db.exec('SELECT id, teacher_id FROM courses WHERE id = ?', [courseId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '课程不存在' })
    return
  }

  const courseOwner = existing[0].values[0][1] as number
  if (req.user!.role !== 'admin' && courseOwner !== req.user!.id) {
    res.json({ code: 1, message: '无权限修改此课程' })
    return
  }

  const updates: string[] = []
  const params: unknown[] = []

  if (title !== undefined) { updates.push('title = ?'); params.push(title) }
  if (description !== undefined) { updates.push('description = ?'); params.push(description) }
  if (category !== undefined) { updates.push('category = ?'); params.push(category) }
  if (coverImage !== undefined) { updates.push('cover_image = ?'); params.push(coverImage) }
  if (sortOrder !== undefined) { updates.push('sort_order = ?'); params.push(sortOrder) }

  if (!updates.length) {
    res.json({ code: 1, message: '没有需要更新的字段' })
    return
  }

  params.push(courseId)
  db.run(`UPDATE courses SET ${updates.join(', ')} WHERE id = ?`, params)
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.delete('/:id', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const courseId = req.params.id
  const db = getDb()

  const existing = db.exec('SELECT id, teacher_id FROM courses WHERE id = ?', [courseId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '课程不存在' })
    return
  }

  const courseOwner = existing[0].values[0][1] as number
  if (req.user!.role !== 'admin' && courseOwner !== req.user!.id) {
    res.json({ code: 1, message: '无权限删除此课程' })
    return
  }

  db.run('DELETE FROM learning_progress WHERE chapter_id IN (SELECT id FROM course_chapters WHERE course_id = ?)', [courseId])
  db.run('DELETE FROM notes WHERE chapter_id IN (SELECT id FROM course_chapters WHERE course_id = ?)', [courseId])
  db.run('DELETE FROM course_chapters WHERE course_id = ?', [courseId])
  db.run('DELETE FROM courses WHERE id = ?', [courseId])
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.post('/:id/progress', authMiddleware, (req: Request, res: Response): void => {
  const courseId = req.params.id
  const { chapterId, progress } = req.body

  if (!chapterId || progress === undefined) {
    res.json({ code: 1, message: '缺少必要参数' })
    return
  }

  const clampedProgress = Math.max(0, Math.min(100, Number(progress)))
  const db = getDb()

  db.run(
    `INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, datetime('now','localtime'))
     ON CONFLICT(user_id, chapter_id) DO UPDATE SET progress = ?, last_study_at = datetime('now','localtime')`,
    [req.user!.id, chapterId, clampedProgress, clampedProgress]
  )
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.get('/:id/progress', authMiddleware, (req: Request, res: Response): void => {
  const courseId = req.params.id
  const db = getDb()

  const rows = db.exec(
    `SELECT lp.chapter_id, lp.progress, lp.last_study_at FROM learning_progress lp
     JOIN course_chapters cc ON lp.chapter_id = cc.id
     WHERE cc.course_id = ? AND lp.user_id = ?`,
    [courseId, req.user!.id]
  )

  const list = (rows[0]?.values || []).map(v => {
    const obj = rowToObject(rows[0].columns, v)
    return {
      chapterId: obj.chapter_id,
      progress: obj.progress,
      lastStudyAt: obj.last_study_at,
    }
  })

  res.json({ code: 0, message: 'success', data: list })
})

router.post('/:id/chapters', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const courseId = req.params.id
  const { title, contentType, content, sortOrder } = req.body

  if (!title || !contentType || !content) {
    res.json({ code: 1, message: '章节名称、类型和内容不能为空' })
    return
  }

  if (!['text', 'video', 'document'].includes(contentType)) {
    res.json({ code: 1, message: '无效的内容类型' })
    return
  }

  const db = getDb()
  const existing = db.exec('SELECT id FROM courses WHERE id = ?', [courseId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '课程不存在' })
    return
  }

  db.run(
    'INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)',
    [courseId, title, contentType, content, sortOrder || 0]
  )
  saveDb()

  const newChapter = db.exec('SELECT * FROM course_chapters WHERE id = last_insert_rowid()')
  const obj = rowToObject(newChapter[0].columns, newChapter[0].values[0])

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      courseId: obj.course_id,
      title: obj.title,
      contentType: obj.content_type,
      content: obj.content,
      sortOrder: obj.sort_order,
    }
  })
})

router.put('/:id/chapters/:chapterId', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const { chapterId } = req.params
  const { title, contentType, content, sortOrder } = req.body

  const db = getDb()
  const existing = db.exec('SELECT id FROM course_chapters WHERE id = ?', [chapterId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '章节不存在' })
    return
  }

  const updates: string[] = []
  const params: unknown[] = []

  if (title !== undefined) { updates.push('title = ?'); params.push(title) }
  if (contentType !== undefined) {
    if (!['text', 'video', 'document'].includes(contentType)) {
      res.json({ code: 1, message: '无效的内容类型' })
      return
    }
    updates.push('content_type = ?'); params.push(contentType)
  }
  if (content !== undefined) { updates.push('content = ?'); params.push(content) }
  if (sortOrder !== undefined) { updates.push('sort_order = ?'); params.push(sortOrder) }

  if (!updates.length) {
    res.json({ code: 1, message: '没有需要更新的字段' })
    return
  }

  params.push(chapterId)
  db.run(`UPDATE course_chapters SET ${updates.join(', ')} WHERE id = ?`, params)
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.delete('/:id/chapters/:chapterId', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const { chapterId } = req.params
  const db = getDb()

  db.run('DELETE FROM learning_progress WHERE chapter_id = ?', [chapterId])
  db.run('DELETE FROM notes WHERE chapter_id = ?', [chapterId])
  db.run('DELETE FROM course_chapters WHERE id = ?', [chapterId])
  saveDb()

  res.json({ code: 0, message: 'success' })
})

export default router

import { Router, type Request, type Response } from 'express'
import { getDb, saveDb } from '../db.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

function rowToObject(columns: string[], values: unknown[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {}
  columns.forEach((col, i) => { obj[col] = values[i] })
  return obj
}

router.get('/', authMiddleware, (req: Request, res: Response): void => {
  const db = getDb()
  const chapterId = req.query.chapterId as string || ''

  let where = 'WHERE n.user_id = ?'
  const params: unknown[] = [req.user!.id]

  if (chapterId) {
    where += ' AND n.chapter_id = ?'
    params.push(chapterId)
  }

  const rows = db.exec(
    `SELECT n.*, cc.title as chapter_title, c.title as course_title
     FROM notes n
     JOIN course_chapters cc ON n.chapter_id = cc.id
     JOIN courses c ON cc.course_id = c.id
     ${where} ORDER BY n.created_at DESC`,
    params
  )

  const list = (rows[0]?.values || []).map(v => {
    const obj = rowToObject(rows[0].columns, v)
    return {
      id: obj.id,
      userId: obj.user_id,
      chapterId: obj.chapter_id,
      chapterTitle: obj.chapter_title,
      courseTitle: obj.course_title,
      content: obj.content,
      createdAt: obj.created_at,
    }
  })

  res.json({ code: 0, message: 'success', data: list })
})

router.post('/', authMiddleware, (req: Request, res: Response): void => {
  const { chapterId, content } = req.body

  if (!chapterId || !content) {
    res.json({ code: 1, message: '章节和内容不能为空' })
    return
  }

  const db = getDb()
  const chapterExists = db.exec('SELECT id FROM course_chapters WHERE id = ?', [chapterId])
  if (!chapterExists[0]?.values?.length) {
    res.json({ code: 1, message: '章节不存在' })
    return
  }

  db.run(
    'INSERT INTO notes (user_id, chapter_id, content) VALUES (?, ?, ?)',
    [req.user!.id, chapterId, content]
  )
  saveDb()

  const newNote = db.exec('SELECT * FROM notes WHERE id = last_insert_rowid()')
  const obj = rowToObject(newNote[0].columns, newNote[0].values[0])

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      userId: obj.user_id,
      chapterId: obj.chapter_id,
      content: obj.content,
      createdAt: obj.created_at,
    }
  })
})

router.put('/:id', authMiddleware, (req: Request, res: Response): void => {
  const noteId = req.params.id
  const { content } = req.body

  if (!content) {
    res.json({ code: 1, message: '内容不能为空' })
    return
  }

  const db = getDb()
  const existing = db.exec('SELECT id, user_id FROM notes WHERE id = ?', [noteId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '笔记不存在' })
    return
  }

  if (existing[0].values[0][1] !== req.user!.id) {
    res.json({ code: 1, message: '无权限修改此笔记' })
    return
  }

  db.run('UPDATE notes SET content = ? WHERE id = ?', [content, noteId])
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.delete('/:id', authMiddleware, (req: Request, res: Response): void => {
  const noteId = req.params.id
  const db = getDb()

  const existing = db.exec('SELECT id, user_id FROM notes WHERE id = ?', [noteId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '笔记不存在' })
    return
  }

  if (existing[0].values[0][1] !== req.user!.id && req.user!.role !== 'admin') {
    res.json({ code: 1, message: '无权限删除此笔记' })
    return
  }

  db.run('DELETE FROM notes WHERE id = ?', [noteId])
  saveDb()

  res.json({ code: 0, message: 'success' })
})

export default router

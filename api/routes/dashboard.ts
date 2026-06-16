import { Router, type Request, type Response } from 'express'
import { getDb } from '../db.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

function rowToObject(columns: string[], values: unknown[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {}
  columns.forEach((col, i) => { obj[col] = values[i] })
  return obj
}

router.get('/overview', authMiddleware, (req: Request, res: Response): void => {
  const db = getDb()
  const userId = req.user!.id
  const role = req.user!.role

  const userCount = db.exec("SELECT COUNT(*) FROM users WHERE status = 'active'")
  const courseCount = db.exec('SELECT COUNT(*) FROM courses')
  const assignmentCount = db.exec('SELECT COUNT(*) FROM assignments')
  const simulationCount = db.exec('SELECT COUNT(*) FROM simulations')
  const studentCount = db.exec("SELECT COUNT(*) FROM users WHERE role = 'student' AND status = 'active'")
  const teacherCount = db.exec("SELECT COUNT(*) FROM users WHERE role = 'teacher' AND status = 'active'")

  const data: Record<string, unknown> = {
    userCount: (userCount[0]?.values[0]?.[0] as number) || 0,
    courseCount: (courseCount[0]?.values[0]?.[0] as number) || 0,
    assignmentCount: (assignmentCount[0]?.values[0]?.[0] as number) || 0,
    simulationCount: (simulationCount[0]?.values[0]?.[0] as number) || 0,
    studentCount: (studentCount[0]?.values[0]?.[0] as number) || 0,
    teacherCount: (teacherCount[0]?.values[0]?.[0] as number) || 0,
  }

  if (role === 'student') {
    const submittedCount = db.exec(
      'SELECT COUNT(*) FROM assignment_submissions WHERE student_id = ?',
      [userId]
    )
    data.pendingAssignments = (assignmentCount[0]?.values[0]?.[0] as number) - (submittedCount[0]?.values[0]?.[0] as number)
    if ((data.pendingAssignments as number) < 0) data.pendingAssignments = 0

    const avgScoreRows = db.exec(
      `SELECT AVG(score) FROM (
        SELECT score FROM assignment_submissions WHERE student_id = ? AND score IS NOT NULL
        UNION ALL
        SELECT score FROM simulation_records WHERE user_id = ? AND score IS NOT NULL
      )`,
      [userId, userId]
    )
    data.avgScore = avgScoreRows[0]?.values[0]?.[0] ? Math.round(Number(avgScoreRows[0].values[0][0])) : 0

    const simRecordCount = db.exec(
      'SELECT COUNT(*) FROM simulation_records WHERE user_id = ?',
      [userId]
    )
    data.simulationCount = (simRecordCount[0]?.values[0]?.[0] as number) || 0
  }

  if (role === 'teacher') {
    const pendingGrading = db.exec(
      'SELECT COUNT(*) FROM assignment_submissions WHERE score IS NULL'
    )
    data.pendingGrading = (pendingGrading[0]?.values[0]?.[0] as number) || 0

    const avgScoreRows = db.exec(
      'SELECT AVG(score) FROM assignment_submissions WHERE score IS NOT NULL'
    )
    data.avgScore = avgScoreRows[0]?.values[0]?.[0] ? Math.round(Number(avgScoreRows[0].values[0][0])) : 0
  }

  res.json({ code: 0, message: 'success', data })
})

router.get('/learning', authMiddleware, (req: Request, res: Response): void => {
  const db = getDb()
  const userId = req.user!.id

  const progressRows = db.exec(
    `SELECT c.title, AVG(lp.progress) as avg_progress
     FROM courses c
     LEFT JOIN course_chapters cc ON cc.course_id = c.id
     LEFT JOIN learning_progress lp ON lp.chapter_id = cc.id AND lp.user_id = ?
     GROUP BY c.id
     ORDER BY c.sort_order ASC`,
    [userId]
  )

  const list = (progressRows[0]?.values || []).map(v => {
    const obj = rowToObject(progressRows[0].columns, v)
    return {
      name: obj.title as string,
      progress: Math.round(Number(obj.avg_progress || 0)),
    }
  })

  res.json({ code: 0, message: 'success', data: list })
})

router.get('/training', authMiddleware, (req: Request, res: Response): void => {
  const db = getDb()
  const userId = req.user!.id

  const scoreRows = db.exec(
    `SELECT s.type, AVG(sr.score) as avg_score
     FROM simulations s
     LEFT JOIN simulation_records sr ON sr.simulation_id = s.id AND sr.user_id = ?
     WHERE sr.score IS NOT NULL
     GROUP BY s.type
     ORDER BY s.type ASC`,
    [userId]
  )

  const typeLabels: Record<string, string> = {
    promotion: '理财推广',
    content: '内容创作',
    advertising: '广告投放',
  }

  const list = (scoreRows[0]?.values || []).map(v => {
    const obj = rowToObject(scoreRows[0].columns, v)
    return {
      label: typeLabels[obj.type as string] || (obj.type as string),
      score: Math.round(Number(obj.avg_score || 0)),
    }
  })

  res.json({ code: 0, message: 'success', data: list })
})

export default router

import { Router, type Request, type Response } from 'express'
import { getDb } from '../db.js'
import { authMiddleware, roleCheck } from '../middleware/auth.js'
import { calculateAbilityRadar, analyzeWeakKnowledgePoints, predictGradeTrend } from '../services/grade-analysis.js'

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
  const type = req.query.type as string || ''

  let where = 'WHERE 1=1'
  const params: unknown[] = []

  if (courseId) {
    where += ' AND (a.course_id = ? OR s.course_id = ?)'
    params.push(courseId, courseId)
  }

  const assignmentGrades = db.exec(
    `SELECT s.id as student_id, u.real_name as student_name, a.id as source_id, a.title as title, 'assignment' as type,
            sub.score, sub.feedback, sub.graded_at, a.course_id
     FROM assignment_submissions sub
     JOIN assignments a ON sub.assignment_id = a.id
     JOIN users s ON sub.student_id = s.id
     JOIN users u ON s.id = u.id
     WHERE sub.score IS NOT NULL`
  )

  const simulationGrades = db.exec(
    `SELECT u.id as student_id, u.real_name as student_name, sim.id as source_id, sim.title as title, 'simulation' as type,
            sr.score, NULL as feedback, sr.created_at as graded_at, sim.course_id
     FROM simulation_records sr
     JOIN simulations sim ON sr.simulation_id = sim.id
     JOIN users u ON sr.user_id = u.id
     WHERE sr.score IS NOT NULL`
  )

  const allGrades: Record<string, unknown>[] = []

  if (assignmentGrades[0]?.values?.length) {
    assignmentGrades[0].values.forEach(v => {
      const obj = rowToObject(assignmentGrades[0].columns, v)
      allGrades.push({
        studentId: obj.student_id,
        studentName: obj.student_name,
        sourceId: obj.source_id,
        title: obj.title,
        type: obj.type,
        score: obj.score,
        feedback: obj.feedback,
        gradedAt: obj.graded_at,
        courseId: obj.course_id,
      })
    })
  }

  if (simulationGrades[0]?.values?.length) {
    simulationGrades[0].values.forEach(v => {
      const obj = rowToObject(simulationGrades[0].columns, v)
      allGrades.push({
        studentId: obj.student_id,
        studentName: obj.student_name,
        sourceId: obj.source_id,
        title: obj.title,
        type: obj.type,
        score: obj.score,
        feedback: obj.feedback,
        gradedAt: obj.graded_at,
        courseId: obj.course_id,
      })
    })
  }

  let filtered = allGrades
  if (courseId) {
    filtered = filtered.filter(g => g.courseId == courseId)
  }
  if (type) {
    filtered = filtered.filter(g => g.type === type)
  }

  if (req.user!.role === 'student') {
    filtered = filtered.filter(g => g.studentId == req.user!.id)
  }

  const total = filtered.length
  const offset = (page - 1) * pageSize
  const list = filtered.slice(offset, offset + pageSize)

  res.json({ code: 0, message: 'success', data: { list, total, page, pageSize } })
})

router.get('/statistics', authMiddleware, (req: Request, res: Response): void => {
  const db = getDb()

  const assignmentStats = db.exec(
    `SELECT AVG(score) as avg_score, MAX(score) as max_score, MIN(score) as min_score, COUNT(*) as count
     FROM assignment_submissions WHERE score IS NOT NULL`
  )
  const aStats = assignmentStats[0]?.values?.length
    ? rowToObject(assignmentStats[0].columns, assignmentStats[0].values[0])
    : { avg_score: 0, max_score: 0, min_score: 0, count: 0 }

  const simStats = db.exec(
    `SELECT AVG(score) as avg_score, MAX(score) as max_score, MIN(score) as min_score, COUNT(*) as count
     FROM simulation_records WHERE score IS NOT NULL`
  )
  const sStats = simStats[0]?.values?.length
    ? rowToObject(simStats[0].columns, simStats[0].values[0])
    : { avg_score: 0, max_score: 0, min_score: 0, count: 0 }

  const allScores: number[] = []

  const aScores = db.exec('SELECT score FROM assignment_submissions WHERE score IS NOT NULL')
  if (aScores[0]?.values) {
    aScores[0].values.forEach(v => allScores.push(v[0] as number))
  }

  const sScores = db.exec('SELECT score FROM simulation_records WHERE score IS NOT NULL')
  if (sScores[0]?.values) {
    sScores[0].values.forEach(v => allScores.push(v[0] as number))
  }

  const ranges = [
    { range: '90-100', min: 90, max: 100 },
    { range: '80-89', min: 80, max: 89 },
    { range: '70-79', min: 70, max: 79 },
    { range: '60-69', min: 60, max: 69 },
    { range: '0-59', min: 0, max: 59 },
  ]

  const distribution = ranges.map(r => ({
    range: r.range,
    count: allScores.filter(s => s >= r.min && s <= r.max).length,
  }))

  const avgScore = allScores.length ? (allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(2) : '0.00'
  const maxScore = allScores.length ? Math.max(...allScores) : 0
  const minScore = allScores.length ? Math.min(...allScores) : 0

  const passCount = allScores.filter(s => s >= 60).length
  const passRate = allScores.length ? ((passCount / allScores.length) * 100).toFixed(1) : '0.0'

  const studentRows = db.exec('SELECT COUNT(*) as cnt FROM users WHERE role = ?', ['student'])
  const studentCount = (studentRows[0]?.values[0]?.[0] as number) || 0

  res.json({
    code: 0,
    message: 'success',
    data: {
      avgScore,
      maxScore,
      minScore,
      passRate,
      studentCount,
      assignmentCount: aStats.count || 0,
      simulationCount: sStats.count || 0,
      distribution,
    }
  })
})

router.get('/ability-radar/:studentId', authMiddleware, (req: Request, res: Response): void => {
  const studentId = parseInt(req.params.studentId);
  const db = getDb();

  // 获取该学生的所有成绩
  const grades: { type: string; score: number; sourceId: number; title?: string }[] = [];

  const assignmentRows = db.exec(
    `SELECT sub.score, a.id as source_id, a.title
     FROM assignment_submissions sub
     JOIN assignments a ON sub.assignment_id = a.id
     WHERE sub.student_id = ? AND sub.score IS NOT NULL`,
    [studentId]
  );

  if (assignmentRows[0]?.values) {
    assignmentRows[0].values.forEach(v => {
      grades.push({
        type: 'assignment',
        score: v[0] as number,
        sourceId: v[1] as number,
        title: v[2] as string,
      });
    });
  }

  const simRows = db.exec(
    `SELECT sr.score, sim.id as source_id, sim.title
     FROM simulation_records sr
     JOIN simulations sim ON sr.simulation_id = sim.id
     WHERE sr.user_id = ? AND sr.score IS NOT NULL`,
    [studentId]
  );

  if (simRows[0]?.values) {
    simRows[0].values.forEach(v => {
      grades.push({
        type: 'simulation',
        score: v[0] as number,
        sourceId: v[1] as number,
        title: v[2] as string,
      });
    });
  }

  const radarData = calculateAbilityRadar(studentId, grades);

  res.json({ code: 0, message: 'success', data: radarData });
});

router.get('/weak-points/:studentId', authMiddleware, (req: Request, res: Response): void => {
  const studentId = parseInt(req.params.studentId);
  const db = getDb();

  const grades: { type: string; score: number; sourceId: number; title?: string }[] = [];

  const assignmentRows = db.exec(
    `SELECT sub.score, a.id as source_id, a.title
     FROM assignment_submissions sub
     JOIN assignments a ON sub.assignment_id = a.id
     WHERE sub.student_id = ? AND sub.score IS NOT NULL`,
    [studentId]
  );

  if (assignmentRows[0]?.values) {
    assignmentRows[0].values.forEach(v => {
      grades.push({
        type: 'assignment',
        score: v[0] as number,
        sourceId: v[1] as number,
        title: v[2] as string,
      });
    });
  }

  const simRows = db.exec(
    `SELECT sr.score, sim.id as source_id, sim.title
     FROM simulation_records sr
     JOIN simulations sim ON sr.simulation_id = sim.id
     WHERE sr.user_id = ? AND sr.score IS NOT NULL`,
    [studentId]
  );

  if (simRows[0]?.values) {
    simRows[0].values.forEach(v => {
      grades.push({
        type: 'simulation',
        score: v[0] as number,
        sourceId: v[1] as number,
        title: v[2] as string,
      });
    });
  }

  const weakPointsData = analyzeWeakKnowledgePoints(studentId, grades);

  res.json({ code: 0, message: 'success', data: weakPointsData });
});

router.get('/trend/:studentId', authMiddleware, (req: Request, res: Response): void => {
  const studentId = parseInt(req.params.studentId);
  const db = getDb();

  const scores: { score: number; gradedAt: string }[] = [];

  const rows = db.exec(
    `SELECT 'assignment' as type, sub.score, sub.graded_at
     FROM assignment_submissions sub WHERE sub.student_id = ? AND sub.score IS NOT NULL
     UNION ALL
     SELECT 'simulation' as type, sr.score, sr.created_at
     FROM simulation_records sr WHERE sr.user_id = ? AND sr.score IS NOT NULL
     ORDER BY graded_at`,
    [studentId, studentId]
  );

  if (rows[0]?.values) {
    rows[0].values.forEach(v => {
      scores.push({ score: v[0] as number, gradedAt: v[1] as string });
    });
  }

  const trendData = predictGradeTrend(scores, 3);

  res.json({ code: 0, message: 'success', data: trendData });
});

router.get('/export', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const db = getDb()

  const rows = db.exec(
    `SELECT u.real_name, u.username, '作业' as type, a.title, sub.score, sub.graded_at
     FROM assignment_submissions sub
     JOIN assignments a ON sub.assignment_id = a.id
     JOIN users u ON sub.student_id = u.id
     WHERE sub.score IS NOT NULL
     UNION ALL
     SELECT u.real_name, u.username, '实训' as type, sim.title, sr.score, sr.created_at
     FROM simulation_records sr
     JOIN simulations sim ON sr.simulation_id = sim.id
     JOIN users u ON sr.user_id = u.id
     WHERE sr.score IS NOT NULL
     ORDER BY real_name`
  )

  const csvLines = ['姓名,账号,类型,名称,分数,日期']
  if (rows[0]?.values) {
    rows[0].values.forEach(v => {
      csvLines.push(`${v[0]},${v[1]},${v[2]},${v[3]},${v[4]},${v[5]}`)
    })
  }

  const csvContent = '\uFEFF' + csvLines.join('\n')
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename=grades.csv')
  res.send(csvContent)
})

export default router

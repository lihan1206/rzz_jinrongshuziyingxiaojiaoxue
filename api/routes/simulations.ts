import { Router, type Request, type Response } from 'express'
import { getDb, saveDb } from '../db.js'
import { authMiddleware, roleCheck } from '../middleware/auth.js'
import { calculateAdPrediction, calculateSimulationScore, generateSimulationReport } from '../services/simulation-scoring.js'

const router = Router()

function rowToObject(columns: string[], values: unknown[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {}
  columns.forEach((col, i) => { obj[col] = values[i] })
  return obj
}

router.get('/', (req: Request, res: Response): void => {
  const db = getDb()
  const type = req.query.type as string || ''

  let where = 'WHERE 1=1'
  const params: unknown[] = []

  if (type) {
    where += ' AND s.type = ?'
    params.push(type)
  }

  const rows = db.exec(
    `SELECT s.*, c.title as course_title FROM simulations s LEFT JOIN courses c ON s.course_id = c.id ${where} ORDER BY s.id ASC`,
    params
  )

  const list = (rows[0]?.values || []).map(v => {
    const obj = rowToObject(rows[0].columns, v)
    return {
      id: obj.id,
      title: obj.title,
      type: obj.type,
      description: obj.description,
      config: obj.config ? JSON.parse(obj.config as string) : null,
      courseId: obj.course_id,
      courseTitle: obj.course_title,
    }
  })

  res.json({ code: 0, message: 'success', data: list })
})

router.get('/:id', (req: Request, res: Response): void => {
  const db = getDb()
  const simId = req.params.id

  const rows = db.exec(
    'SELECT s.*, c.title as course_title FROM simulations s LEFT JOIN courses c ON s.course_id = c.id WHERE s.id = ?',
    [simId]
  )
  if (!rows[0]?.values?.length) {
    res.json({ code: 1, message: '实训不存在' })
    return
  }

  const obj = rowToObject(rows[0].columns, rows[0].values[0])

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      title: obj.title,
      type: obj.type,
      description: obj.description,
      config: obj.config ? JSON.parse(obj.config as string) : null,
      courseId: obj.course_id,
      courseTitle: obj.course_title,
    }
  })
})

router.post('/', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const { title, type, description, config, courseId } = req.body

  if (!title || !type || !config) {
    res.json({ code: 1, message: '实训名称、类型和配置不能为空' })
    return
  }

  if (!['promotion', 'content', 'advertising'].includes(type)) {
    res.json({ code: 1, message: '无效的实训类型' })
    return
  }

  const db = getDb()
  db.run(
    'INSERT INTO simulations (title, type, description, config, course_id) VALUES (?, ?, ?, ?, ?)',
    [title, type, description || null, JSON.stringify(config), courseId || null]
  )
  saveDb()

  const newSim = db.exec('SELECT * FROM simulations WHERE id = last_insert_rowid()')
  const obj = rowToObject(newSim[0].columns, newSim[0].values[0])

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      title: obj.title,
      type: obj.type,
      description: obj.description,
      config: obj.config ? JSON.parse(obj.config as string) : null,
      courseId: obj.course_id,
    }
  })
})

router.put('/:id', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const simId = req.params.id
  const { title, type, description, config, courseId } = req.body

  const db = getDb()
  const existing = db.exec('SELECT id FROM simulations WHERE id = ?', [simId])
  if (!existing[0]?.values?.length) {
    res.json({ code: 1, message: '实训不存在' })
    return
  }

  const updates: string[] = []
  const params: unknown[] = []

  if (title !== undefined) { updates.push('title = ?'); params.push(title) }
  if (type !== undefined) {
    if (!['promotion', 'content', 'advertising'].includes(type)) {
      res.json({ code: 1, message: '无效的实训类型' })
      return
    }
    updates.push('type = ?'); params.push(type)
  }
  if (description !== undefined) { updates.push('description = ?'); params.push(description) }
  if (config !== undefined) { updates.push('config = ?'); params.push(JSON.stringify(config)) }
  if (courseId !== undefined) { updates.push('course_id = ?'); params.push(courseId) }

  if (!updates.length) {
    res.json({ code: 1, message: '没有需要更新的字段' })
    return
  }

  params.push(simId)
  db.run(`UPDATE simulations SET ${updates.join(', ')} WHERE id = ?`, params)
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.delete('/:id', authMiddleware, roleCheck('admin', 'teacher'), (req: Request, res: Response): void => {
  const simId = req.params.id
  const db = getDb()

  db.run('DELETE FROM simulation_records WHERE simulation_id = ?', [simId])
  db.run('DELETE FROM simulations WHERE id = ?', [simId])
  saveDb()

  res.json({ code: 0, message: 'success' })
})

router.post('/:id/submit', authMiddleware, roleCheck('student'), (req: Request, res: Response): void => {
  const simId = req.params.id
  const { inputData, resultData } = req.body

  if (!inputData) {
    res.json({ code: 1, message: '提交数据不能为空' })
    return
  }

  const db = getDb()
  const simRows = db.exec('SELECT * FROM simulations WHERE id = ?', [simId])
  if (!simRows[0]?.values?.length) {
    res.json({ code: 1, message: '实训不存在' })
    return
  }

  const simObj = rowToObject(simRows[0].columns, simRows[0].values[0])

  // 广告投放实训：计算效果预测和评分
  let finalResultData = resultData;
  let finalScore: number | null = null;

  if (simObj.type === 'advertising' && inputData.plan && inputData.channels && inputData.budgetAllocation) {
    // 使用算法计算效果预测
    const prediction = calculateAdPrediction(inputData.plan, inputData.channels, inputData.budgetAllocation);
    finalResultData = prediction;

    // 计算评分
    const scoreResult = calculateSimulationScore(inputData, prediction, 'advertising');
    finalScore = scoreResult.totalScore;

    // 生成报告
    const report = generateSimulationReport(inputData, prediction, scoreResult);

    // 保存评分报告到resultData
    finalResultData = { ...prediction, report };
  }

  db.run(
    'INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score) VALUES (?, ?, ?, ?, ?)',
    [req.user!.id, simId, JSON.stringify(inputData), finalResultData ? JSON.stringify(finalResultData) : null, finalScore]
  )
  saveDb()

  const newRecord = db.exec('SELECT * FROM simulation_records WHERE id = last_insert_rowid()')
  const obj = rowToObject(newRecord[0].columns, newRecord[0].values[0])

  res.json({
    code: 0,
    message: 'success',
    data: {
      id: obj.id,
      userId: obj.user_id,
      simulationId: obj.simulation_id,
      inputData: obj.input_data ? JSON.parse(obj.input_data as string) : null,
      resultData: obj.result_data ? JSON.parse(obj.result_data as string) : null,
      score: obj.score,
      createdAt: obj.created_at,
    }
  })
})

router.get('/:id/records', authMiddleware, (req: Request, res: Response): void => {
  const simId = req.params.id
  const db = getDb()

  let rows
  if (req.user!.role === 'student') {
    rows = db.exec(
      `SELECT sr.*, u.real_name FROM simulation_records sr JOIN users u ON sr.user_id = u.id
       WHERE sr.simulation_id = ? AND sr.user_id = ? ORDER BY sr.created_at DESC`,
      [simId, req.user!.id]
    )
  } else {
    rows = db.exec(
      `SELECT sr.*, u.real_name FROM simulation_records sr JOIN users u ON sr.user_id = u.id
       WHERE sr.simulation_id = ? ORDER BY sr.created_at DESC`,
      [simId]
    )
  }

  const list = (rows[0]?.values || []).map(v => {
    const obj = rowToObject(rows[0].columns, v)
    return {
      id: obj.id,
      userId: obj.user_id,
      simulationId: obj.simulation_id,
      inputData: obj.input_data ? JSON.parse(obj.input_data as string) : null,
      resultData: obj.result_data ? JSON.parse(obj.result_data as string) : null,
      score: obj.score,
      createdAt: obj.created_at,
      realName: obj.real_name,
    }
  })

  res.json({ code: 0, message: 'success', data: list })
})

router.get('/:id/report', authMiddleware, (req: Request, res: Response): void => {
  const simId = req.params.id
  const db = getDb()

  const simRows = db.exec('SELECT * FROM simulations WHERE id = ?', [simId])
  if (!simRows[0]?.values?.length) {
    res.json({ code: 1, message: '实训不存在' })
    return
  }

  const simObj = rowToObject(simRows[0].columns, simRows[0].values[0])

  const statsRows = db.exec(
    `SELECT COUNT(*) as total, AVG(score) as avg_score, MAX(score) as max_score, MIN(score) as min_score
     FROM simulation_records WHERE simulation_id = ? AND score IS NOT NULL`,
    [simId]
  )

  const stats = statsRows[0]?.values?.length
    ? rowToObject(statsRows[0].columns, statsRows[0].values[0])
    : { total: 0, avg_score: 0, max_score: 0, min_score: 0 }

  const distRows = db.exec(
    `SELECT
      CASE
        WHEN score >= 90 THEN '90-100'
        WHEN score >= 80 THEN '80-89'
        WHEN score >= 70 THEN '70-79'
        WHEN score >= 60 THEN '60-69'
        ELSE '0-59'
      END as range,
      COUNT(*) as count
    FROM simulation_records WHERE simulation_id = ? AND score IS NOT NULL GROUP BY range ORDER BY range DESC`,
    [simId]
  )

  const distribution = (distRows[0]?.values || []).map(v => {
    const obj = rowToObject(distRows[0].columns, v)
    return { range: obj.range, count: obj.count }
  })

  res.json({
    code: 0,
    message: 'success',
    data: {
      simulation: {
        id: simObj.id,
        title: simObj.title,
        type: simObj.type,
      },
      totalRecords: stats.total,
      averageScore: stats.avg_score ? Number(stats.avg_score).toFixed(2) : '0.00',
      maxScore: stats.max_score || 0,
      minScore: stats.min_score || 0,
      distribution,
    }
  })
})

export default router

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import courseRoutes from './routes/courses.js'
import simulationRoutes from './routes/simulations.js'
import assignmentRoutes from './routes/assignments.js'
import gradeRoutes from './routes/grades.js'
import dashboardRoutes from './routes/dashboard.js'
import noteRoutes from './routes/notes.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/courses', courseRoutes)
app.use('/api/simulations', simulationRoutes)
app.use('/api/assignments', assignmentRoutes)
app.use('/api/grades', gradeRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/notes', noteRoutes)

app.use('/api/health', (_req: Request, res: Response): void => {
  res.json({ code: 0, message: 'ok' })
})

app.use('/api', (_req: Request, res: Response): void => {
  res.status(404).json({ code: 1, message: '接口不存在' })
})

app.use((error: Error, _req: Request, res: Response, _next: NextFunction): void => {
  console.error(error.message)
  res.status(500).json({ code: 1, message: '服务器内部错误' })
})

export default app

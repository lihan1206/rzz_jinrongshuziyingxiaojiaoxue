import initSqlJs, { type Database } from 'sql.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import bcrypt from 'bcryptjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_PATH = path.join(__dirname, '..', 'data', 'database.db')
let db: Database

const TABLE_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  real_name VARCHAR(50) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK(role IN ('admin','teacher','student')),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK(status IN ('active','disabled')),
  created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL,
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  cover_image VARCHAR(255),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS course_chapters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  content_type VARCHAR(20) NOT NULL CHECK(content_type IN ('text','video','document')),
  content TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS learning_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  chapter_id INTEGER NOT NULL REFERENCES course_chapters(id),
  progress INTEGER NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
  last_study_at DATETIME,
  UNIQUE(user_id, chapter_id)
);

CREATE TABLE IF NOT EXISTS simulations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title VARCHAR(100) NOT NULL,
  type VARCHAR(30) NOT NULL CHECK(type IN ('promotion','content','advertising')),
  description TEXT,
  config TEXT NOT NULL,
  course_id INTEGER REFERENCES courses(id)
);

CREATE TABLE IF NOT EXISTS simulation_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  simulation_id INTEGER NOT NULL REFERENCES simulations(id),
  input_data TEXT NOT NULL,
  result_data TEXT,
  score DECIMAL(5,2),
  created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  course_id INTEGER NOT NULL REFERENCES courses(id),
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  deadline DATETIME,
  created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assignment_id INTEGER NOT NULL REFERENCES assignments(id),
  student_id INTEGER NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  attachment VARCHAR(255),
  submitted_at DATETIME NOT NULL DEFAULT (datetime('now','localtime')),
  score DECIMAL(5,2),
  feedback TEXT,
  graded_at DATETIME,
  UNIQUE(assignment_id, student_id)
);

CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  chapter_id INTEGER NOT NULL REFERENCES course_chapters(id),
  content TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
);
`

const INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_courses_teacher ON courses(teacher_id);
CREATE INDEX IF NOT EXISTS idx_courses_category ON courses(category);
CREATE INDEX IF NOT EXISTS idx_progress_user ON learning_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_chapter ON learning_progress(chapter_id);
CREATE INDEX IF NOT EXISTS idx_simulation_records_user ON simulation_records(user_id);
CREATE INDEX IF NOT EXISTS idx_simulation_records_sim ON simulation_records(simulation_id);
CREATE INDEX IF NOT EXISTS idx_assignments_course ON assignments(course_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON assignment_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_chapter ON notes(chapter_id);
`

function ensureDataDir() {
  const dir = path.dirname(DB_PATH)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

export function saveDb() {
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

function seedData() {
  const userCount = db.exec('SELECT COUNT(*) as cnt FROM users')
  if (userCount[0]?.values[0]?.[0] as number > 0) return

  const adminPwd = bcrypt.hashSync('admin123', 10)
  const teacherPwd = bcrypt.hashSync('123456', 10)
  const studentPwd = bcrypt.hashSync('123456', 10)

  // 用户数据：1管理员 + 2教师 + 5学生
  db.run(`INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)`,
    ['admin', adminPwd, '系统管理员', 'admin'])
  db.run(`INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)`,
    ['teacher1', teacherPwd, '张明辉', 'teacher'])
  db.run(`INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)`,
    ['teacher2', teacherPwd, '刘雅琴', 'teacher'])
  db.run(`INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)`,
    ['student1', studentPwd, '李思远', 'student'])
  db.run(`INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)`,
    ['student2', studentPwd, '王雨涵', 'student'])
  db.run(`INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)`,
    ['student3', studentPwd, '陈志豪', 'student'])
  db.run(`INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)`,
    ['student4', studentPwd, '赵晓婷', 'student'])
  db.run(`INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)`,
    ['student5', studentPwd, '周文博', 'student'])

  // 课程数据：4门课程
  db.run(`INSERT INTO courses (title, description, category, teacher_id, cover_image, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
    ['理财基础知识', '系统学习个人理财的基本概念、方法和工具，掌握资产配置与风险管理核心技能，为后续专业课程打下坚实基础', '理财基础', 2, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=professional%20finance%20course%20cover%20with%20calculator%20and%20charts%20on%20desk%2C%20blue%20tone%2C%20clean%20design&image_size=landscape_16_9', 1])
  db.run(`INSERT INTO courses (title, description, category, teacher_id, cover_image, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
    ['数字营销实战', '从策略制定到执行落地，全面掌握数字营销的核心方法与实战技巧，涵盖内容营销、社交运营与广告投放', '数字营销', 2, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=digital%20marketing%20strategy%20dashboard%20with%20social%20media%20icons%2C%20modern%20blue%20design&image_size=landscape_16_9', 2])
  db.run(`INSERT INTO courses (title, description, category, teacher_id, cover_image, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
    ['金融科技概论', '了解金融科技的发展趋势、核心技术及应用场景，把握行业变革机遇，探索区块链与人工智能在金融领域的应用', '金融科技', 3, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=fintech%20technology%20concept%20with%20blockchain%20and%20AI%20elements%2C%20dark%20blue%20background&image_size=landscape_16_9', 3])
  db.run(`INSERT INTO courses (title, description, category, teacher_id, cover_image, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
    ['保险与风险管理', '深入学习保险产品体系与风险管理方法，掌握家庭保障规划的核心技能，了解保险在资产配置中的作用', '理财基础', 3, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=insurance%20protection%20umbrella%20concept%20with%20family%20silhouette%2C%20warm%20blue%20tones&image_size=landscape_16_9', 4])

  // 课程1章节（理财基础知识）
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [1, '个人理财概述', 'text', '个人理财是指根据个人的财务状况和目标，制定合理的财务规划。本章将介绍理财的基本概念、原则和步骤，帮助建立正确的理财观念。理财的核心在于平衡当下的消费与未来的储蓄，通过科学的规划实现财务自由。', 1])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [1, '资产配置策略', 'text', '资产配置是投资成功的关键。本章讲解股票、债券、基金等主要资产类别的特点，以及如何根据风险偏好进行合理配置。合理的资产配置能有效降低投资风险，提高长期收益的稳定性。', 2])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [1, '风险管理基础', 'text', '风险管理是理财的核心环节。本章介绍保险规划、应急储备、风险识别与评估等关键内容。良好的风险管理能够在意外发生时保障家庭财务安全，是理财规划中不可或缺的一环。', 3])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [1, '基金投资入门', 'text', '基金是最适合普通投资者的理财工具之一。本章介绍基金的分类、选择方法和投资策略，帮助投资者建立科学的基金投资框架。', 4])

  // 课程2章节（数字营销实战）
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [2, '数字营销概述', 'text', '数字营销是利用数字技术和平台进行营销活动的方式。本章介绍数字营销的发展历程、核心概念和主要渠道，帮助理解数字营销与传统营销的区别和联系。', 1])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [2, '内容营销策略', 'text', '内容营销通过创造和分发有价值的内容来吸引和留住目标受众。本章讲解内容策划、创作、分发和效果评估的方法，掌握从零搭建内容营销体系的核心能力。', 2])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [2, '社交媒体运营', 'text', '社交媒体已成为数字营销的重要阵地。本章介绍主流社交平台的特点、运营策略和数据分析方法，帮助制定有效的社交媒体营销方案。', 3])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [2, '广告投放与优化', 'text', '数字广告是获取客户的重要手段。本章讲解主流广告平台的投放策略、数据分析和效果优化方法，帮助实现精准投放和成本控制。', 4])

  // 课程3章节（金融科技概论）
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [3, '金融科技发展历程', 'text', '金融科技从支付清算起步，逐步渗透到借贷、财富管理、保险等各个领域。本章梳理金融科技的发展脉络和关键节点，理解技术驱动金融变革的内在逻辑。', 1])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [3, '区块链与数字货币', 'text', '区块链技术是金融科技的重要基础设施。本章介绍区块链原理、数字货币生态及其在金融领域的应用前景，深入理解去中心化金融的核心理念。', 2])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [3, '人工智能在金融中的应用', 'text', '人工智能正在重塑金融服务的各个环节。本章探讨智能投顾、风控建模、反欺诈等典型应用场景，了解AI如何提升金融服务的效率和精准度。', 3])

  // 课程4章节（保险与风险管理）
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [4, '保险基础知识', 'text', '保险是风险管理的重要工具。本章介绍保险的基本原理、主要险种和条款解读方法，帮助理解保险在家庭财务规划中的核心作用。', 1])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [4, '家庭保障规划', 'text', '家庭保障规划需要综合考虑家庭成员结构、收入状况和风险承受能力。本章讲解如何制定科学合理的家庭保险方案，实现全面的风险覆盖。', 2])
  db.run(`INSERT INTO course_chapters (course_id, title, content_type, content, sort_order) VALUES (?, ?, ?, ?, ?)`,
    [4, '保险产品分析', 'text', '市场上保险产品种类繁多，如何选择适合自己的产品是关键。本章分析主流保险产品的优劣势和适用场景，培养独立评估保险产品价值的能力。', 3])

  // 学习进度数据
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [4, 1, 100, '2025-05-10 09:30:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [4, 2, 80, '2025-05-12 14:20:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [4, 3, 45, '2025-05-13 16:00:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [4, 4, 20, '2025-05-14 10:15:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [5, 1, 100, '2025-05-08 11:00:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [5, 2, 100, '2025-05-09 15:30:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [5, 3, 90, '2025-05-11 09:45:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [6, 1, 100, '2025-05-07 08:20:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [6, 2, 60, '2025-05-10 13:00:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [7, 1, 100, '2025-05-06 10:00:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [7, 2, 100, '2025-05-08 14:30:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [7, 3, 100, '2025-05-10 11:00:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [7, 4, 70, '2025-05-12 16:45:00'])
  db.run(`INSERT INTO learning_progress (user_id, chapter_id, progress, last_study_at) VALUES (?, ?, ?, ?)`, [8, 1, 30, '2025-05-14 09:00:00'])

  // 实训项目数据
  db.run(`INSERT INTO simulations (title, type, description, config, course_id) VALUES (?, ?, ?, ?, ?)`,
    ['理财产品推广方案', 'promotion', '设计一套完整的理财产品线上推广方案，包括目标客群分析、渠道选择和预算分配，提升产品市场认知度和客户转化率',
      JSON.stringify({ budget: 50000, channels: ['微信', '抖音', '小红书'], targetAudience: '25-40岁白领', duration: '30天' }), 1])
  db.run(`INSERT INTO simulations (title, type, description, config, course_id) VALUES (?, ?, ?, ?, ?)`,
    ['金融知识内容营销', 'content', '策划并执行金融知识科普内容营销活动，提升品牌影响力和用户信任度，实现从内容到转化的完整闭环',
      JSON.stringify({ platforms: ['公众号', '知乎', 'B站'], contentTypes: ['文章', '短视频', '直播'], kpi: '阅读量10万+' }), 2])
  db.run(`INSERT INTO simulations (title, type, description, config, course_id) VALUES (?, ?, ?, ?, ?)`,
    ['金融产品广告投放', 'advertising', '制定数字广告投放策略，优化广告效果并控制获客成本，实现精准触达目标客群',
      JSON.stringify({ platforms: ['百度', '腾讯广告', '巨量引擎'], dailyBudget: 5000, targetCPA: 200, optimizationGoal: '转化率' }), 2])
  db.run(`INSERT INTO simulations (title, type, description, config, course_id) VALUES (?, ?, ?, ?, ?)`,
    ['保险产品推广策划', 'promotion', '针对年轻家庭群体，策划保险产品的线上推广方案，包括传播策略、渠道组合和效果评估',
      JSON.stringify({ budget: 30000, channels: ['微信', '小红书', '微博'], targetAudience: '28-35岁已婚人群', duration: '15天' }), 4])
  db.run(`INSERT INTO simulations (title, type, description, config, course_id) VALUES (?, ?, ?, ?, ?)`,
    ['金融科技品牌内容运营', 'content', '为金融科技品牌制定内容运营方案，通过专业内容建立行业权威性和用户信任',
      JSON.stringify({ platforms: ['公众号', '知乎', '36氪'], contentTypes: ['深度文章', '行业报告', '案例解析'], kpi: '粉丝增长5万' }), 3])

  // 作业数据
  db.run(`INSERT INTO assignments (title, description, course_id, teacher_id, deadline) VALUES (?, ?, ?, ?, ?)`,
    ['个人理财规划书', '根据所学知识，为自己或指定案例人物制定一份完整的个人理财规划书，包含收支分析、目标设定、资产配置方案和风险保障计划。要求不少于2000字，数据详实，方案可执行。', 1, 2, '2025-06-15 23:59:59'])
  db.run(`INSERT INTO assignments (title, description, course_id, teacher_id, deadline) VALUES (?, ?, ?, ?, ?)`,
    ['数字营销方案设计', '选择一个金融产品，设计一套完整的数字营销方案，包含市场分析、目标设定、策略制定、执行计划和效果评估指标。要求方案具有可操作性，预算分配合理。', 2, 2, '2025-06-20 23:59:59'])
  db.run(`INSERT INTO assignments (title, description, course_id, teacher_id, deadline) VALUES (?, ?, ?, ?, ?)`,
    ['金融科技应用分析报告', '选择一个金融科技应用场景，分析其技术原理、商业模式和社会影响，提出改进建议。要求结合实际案例，分析深入，观点明确。', 3, 3, '2025-06-25 23:59:59'])
  db.run(`INSERT INTO assignments (title, description, course_id, teacher_id, deadline) VALUES (?, ?, ?, ?, ?)`,
    ['家庭保险保障方案', '为一个三口之家设计完整的保险保障方案，包含险种选择、保额测算和保费预算。要求方案覆盖主要风险，保费支出不超过家庭年收入的10%。', 4, 3, '2025-06-30 23:59:59'])
  db.run(`INSERT INTO assignments (title, description, course_id, teacher_id, deadline) VALUES (?, ?, ?, ?, ?)`,
    ['基金投资组合构建', '根据不同风险偏好，构建三组基金投资组合（保守型、平衡型、进取型），说明选基逻辑和调仓策略。要求每组包含至少5只基金。', 1, 2, '2025-07-05 23:59:59'])

  // 作业提交和批改数据
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [1, 4, '根据自身情况，我制定了以下理财规划：一、收支分析：月收入12000元，月支出7500元，月结余4500元。二、理财目标：3年内积累20万应急储备金，5年内购房首付50万。三、资产配置：货币基金30%、债券基金30%、指数基金25%、银行定期15%。四、风险保障：配置重疾险和意外险，年保费控制在6000元以内。', 85, '方案分析到位，资产配置建议合理，应急储备金目标可行。建议增加对收入增长预期的分析，以及通胀对购买力的影响。', '2025-06-01 10:30:00', '2025-06-02 14:20:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [1, 5, '根据案例人物情况，我制定了以下理财规划：一、收支分析：月收入15000元，月支出8000元，月结余7000元。二、理财目标：2年内积累15万应急储备金，5年内积累60万投资本金。三、资产配置：债券基金20%、指数基金40%、混合基金25%、黄金ETF15%。四、风险保障：配置重疾险、寿险和医疗险，年保费8000元。', 92, '非常优秀的规划书！风险评估详细，资产配置方案兼顾了收益性和安全性，保险配置也很全面。建议补充定期复盘机制。', '2025-05-30 15:45:00', '2025-06-01 09:10:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [1, 6, '理财规划方案：月收入10000元，支出6500元，结余3500元。目标：3年攒够10万应急金。配置：货币基金50%、债券基金30%、股票基金20%。', 72, '方案框架完整，但资产配置偏保守，在年轻阶段可以适当提高权益类资产比例。建议补充保险规划部分。', '2025-06-03 09:00:00', '2025-06-04 11:30:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [1, 7, '个人理财规划：月收入18000元，支出9000元，结余9000元。目标：2年积累30万投资本金。配置：指数基金50%、混合基金30%、债券基金20%。保险：重疾险+意外险+医疗险。', 88, '规划思路清晰，目标设定合理，资产配置积极但不冒进。保险方案覆盖全面，保费控制得当。', '2025-05-28 16:20:00', '2025-05-30 10:00:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [2, 4, '为某银行理财产品设计数字营销方案：一、市场分析：目标客群为25-40岁白领，理财意识觉醒但缺乏专业指导。二、营销目标：3个月内获取5000名新客户。三、策略：以内容营销为主，社交传播为辅，精准广告投放为补充。四、执行计划：第1月内容铺垫，第2月社交裂变，第3月广告冲刺。五、预算：总预算8万元，内容制作3万、社交推广2万、广告投放3万。', 78, '方案框架完整，执行节奏清晰。建议加强数据监测指标的设定，以及各渠道ROI的预估。', '2025-06-05 11:20:00', '2025-06-06 16:30:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [2, 5, '针对金融App的推广方案：一、市场定位：面向年轻白领的一站式理财平台。二、目标：6个月新增注册用户2万，活跃用户5000。三、策略组合：知乎专业内容建立信任、抖音短视频引流、微信私域运营转化。四、创意方案：理财知识挑战赛+邀请有礼活动。五、预算分配：总预算12万，内容制作4万、广告投放5万、活动运营3万。', 88, '渠道选择合理，预算分配得当，创意方案有新意！建议补充用户生命周期运营策略。', '2025-06-04 09:15:00', '2025-06-05 10:45:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [2, 7, '数字营销方案：以微信生态为核心，结合公众号内容+小程序工具+社群运营的闭环模式。预算6万，重点投入内容制作和社群运营。', 82, '微信生态闭环思路很好，但渠道过于单一，建议增加短视频渠道覆盖。', '2025-06-06 14:00:00', '2025-06-07 09:30:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [3, 5, '金融科技应用分析：以智能投顾为例，分析其技术原理（机器学习+大数据）、商业模式（AUM收费+增值服务）和社会影响（降低理财门槛、促进普惠金融）。建议：加强风险提示机制，提升模型可解释性。', 90, '分析深入，案例选择恰当，建议具有建设性。技术原理部分可以更详细地阐述算法逻辑。', '2025-06-10 10:00:00', '2025-06-11 15:20:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [3, 8, '区块链在供应链金融中的应用分析：技术原理基于联盟链和智能合约，商业模式为平台服务费+数据增值，社会影响包括提升融资效率和降低欺诈风险。', 86, '选题新颖，分析角度独特。建议增加与传统供应链金融的对比分析。', '2025-06-12 16:30:00', '2025-06-13 10:00:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [4, 4, '三口之家保险方案：丈夫30岁IT从业者，妻子28岁教师，孩子2岁。重疾险：夫妻各50万保额；定期寿险：丈夫100万；医疗险：全家百万医疗；意外险：夫妻各50万；教育金：孩子年交2万交10年。年总保费约2.1万，占家庭年收入8%。', 91, '方案设计全面，保额测算合理，保费占比适当。教育金规划很有前瞻性！', '2025-06-15 11:00:00', '2025-06-16 14:30:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [4, 6, '家庭保险方案：重疾险夫妻各30万，医疗险全家配置，意外险夫妻各20万。年保费1.5万。', 65, '方案过于简单，缺乏保额测算依据，未考虑家庭负债情况。建议补充详细的需求分析过程。', '2025-06-16 09:00:00', '2025-06-17 10:00:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [5, 5, '基金投资组合方案：保守型组合（货币基金40%+纯债基金30%+二级债基20%+黄金ETF10%），平衡型组合（纯债基金20%+二级债基20%+沪深300指数25%+中证500指数20%+QDII基金15%），进取型组合（沪深300指数30%+中证500指数25%+创业板指数20%+港股通基金15%+QDII基金10%）。', 94, '三组组合设计科学，风险梯度分明，选基逻辑清晰。调仓策略建议补充具体触发条件。非常优秀！', '2025-06-18 15:00:00', '2025-06-19 09:30:00'])
  db.run(`INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, submitted_at, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [5, 7, '基金组合方案：保守型以债基为主，平衡型股债各半，进取型以股基为主。每组5-6只基金。', 70, '方案过于笼统，缺乏具体的基金选择和配置比例说明。建议补充详细的选基逻辑和调仓规则。', '2025-06-19 10:00:00', '2025-06-20 11:00:00'])

  // 实训记录数据
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [4, 1, JSON.stringify({ targetAudience: '25-35岁白领', channels: ['微信', '小红书'], budget: 40000, duration: '30天' }), JSON.stringify({ reach: 50000, conversion: 800, costPerAcquisition: 50 }), 82, '2025-05-20 14:00:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [5, 1, JSON.stringify({ targetAudience: '30-45岁中产', channels: ['微信', '抖音', '知乎'], budget: 55000, duration: '30天' }), JSON.stringify({ reach: 80000, conversion: 1200, costPerAcquisition: 45 }), 95, '2025-05-19 10:00:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [6, 1, JSON.stringify({ targetAudience: '25-40岁白领', channels: ['抖音'], budget: 20000, duration: '15天' }), JSON.stringify({ reach: 30000, conversion: 300, costPerAcquisition: 66 }), 68, '2025-05-22 09:30:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [7, 1, JSON.stringify({ targetAudience: '28-40岁企业主', channels: ['微信', '知乎'], budget: 48000, duration: '30天' }), JSON.stringify({ reach: 65000, conversion: 950, costPerAcquisition: 50 }), 88, '2025-05-21 16:00:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [4, 2, JSON.stringify({ platforms: ['公众号', '知乎'], contentTypes: ['文章', '直播'], kpi: '阅读量5万+' }), JSON.stringify({ totalReads: 65000, newFollowers: 3000, engagement: 8.5 }), 90, '2025-05-22 16:30:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [5, 2, JSON.stringify({ platforms: ['公众号', 'B站', '知乎'], contentTypes: ['文章', '短视频', '直播'], kpi: '阅读量10万+' }), JSON.stringify({ totalReads: 120000, newFollowers: 8000, engagement: 12 }), 93, '2025-05-21 15:20:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [7, 2, JSON.stringify({ platforms: ['公众号', '小红书'], contentTypes: ['文章', '短视频'], kpi: '阅读量8万+' }), JSON.stringify({ totalReads: 85000, newFollowers: 4500, engagement: 9.2 }), 85, '2025-05-23 11:00:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [4, 3, JSON.stringify({ platforms: ['百度', '腾讯广告'], dailyBudget: 4000, targetCPA: 180 }), JSON.stringify({ impressions: 200000, clicks: 8000, conversions: 400, actualCPA: 175 }), 76, '2025-05-23 11:00:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [5, 3, JSON.stringify({ platforms: ['百度', '腾讯广告', '巨量引擎'], dailyBudget: 6000, targetCPA: 150 }), JSON.stringify({ impressions: 350000, clicks: 15000, conversions: 900, actualCPA: 142 }), 91, '2025-05-22 09:30:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [6, 3, JSON.stringify({ platforms: ['巨量引擎'], dailyBudget: 3000, targetCPA: 200 }), JSON.stringify({ impressions: 100000, clicks: 4000, conversions: 150, actualCPA: 210 }), 72, '2025-05-24 14:00:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [8, 4, JSON.stringify({ targetAudience: '28-35岁已婚人群', channels: ['微信', '小红书'], budget: 25000, duration: '15天' }), JSON.stringify({ reach: 35000, conversion: 500, costPerAcquisition: 50 }), 80, '2025-05-25 10:00:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [7, 4, JSON.stringify({ targetAudience: '30-40岁家庭', channels: ['微信', '小红书', '微博'], budget: 30000, duration: '15天' }), JSON.stringify({ reach: 55000, conversion: 850, costPerAcquisition: 35 }), 89, '2025-05-24 15:30:00'])
  db.run(`INSERT INTO simulation_records (user_id, simulation_id, input_data, result_data, score, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [5, 5, JSON.stringify({ platforms: ['公众号', '知乎', '36氪'], contentTypes: ['深度文章', '行业报告'], kpi: '粉丝增长3万' }), JSON.stringify({ totalReads: 90000, newFollowers: 28000, engagement: 10.5 }), 87, '2025-05-26 14:00:00'])

  // 学习笔记数据
  db.run(`INSERT INTO notes (user_id, chapter_id, content, created_at) VALUES (?, ?, ?, ?)`,
    [4, 1, '理财三步走：明确目标→评估现状→制定方案。核心是量入为出，先储蓄后消费。', '2025-05-10 09:45:00'])
  db.run(`INSERT INTO notes (user_id, chapter_id, content, created_at) VALUES (?, ?, ?, ?)`,
    [4, 2, '资产配置黄金法则：不要把鸡蛋放在一个篮子里。根据风险承受能力选择不同比例的股债组合。', '2025-05-12 14:40:00'])
  db.run(`INSERT INTO notes (user_id, chapter_id, content, created_at) VALUES (?, ?, ?, ?)`,
    [5, 1, '理财规划的核心原则：安全性、流动性、收益性，三者需要平衡取舍。', '2025-05-08 11:15:00'])
  db.run(`INSERT INTO notes (user_id, chapter_id, content, created_at) VALUES (?, ?, ?, ?)`,
    [5, 3, '风险管理四步法：风险识别→风险评估→风险控制→风险监测。应急储备金至少6个月生活费。', '2025-05-11 10:00:00'])
  db.run(`INSERT INTO notes (user_id, chapter_id, content, created_at) VALUES (?, ?, ?, ?)`,
    [7, 5, '内容营销的核心是提供价值，不是硬推销。好的内容自带传播力。', '2025-05-13 16:00:00'])

  saveDb()
}

export async function initDb() {
  ensureDataDir()

  const SQL = await initSqlJs()

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
    db.run(TABLE_SQL)
    db.run(INDEX_SQL)
    saveDb()
  }

  seedData()
  console.log('Database initialized')
}

export function getDb(): Database {
  return db
}

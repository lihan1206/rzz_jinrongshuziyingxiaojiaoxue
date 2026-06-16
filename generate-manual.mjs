import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
} from 'docx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const heading1 = (text) => new Paragraph({
  children: [new TextRun({ text, bold: true, size: 32 })],
  spacing: { before: 480, after: 240 },
  pageBreakBefore: true,
});

const heading2 = (text) => new Paragraph({
  children: [new TextRun({ text, bold: true, size: 26 })],
  spacing: { before: 320, after: 160 },
});

const heading3 = (text) => new Paragraph({
  children: [new TextRun({ text, bold: true, size: 24 })],
  spacing: { before: 240, after: 120 },
});

const para = (text) => new Paragraph({
  children: [new TextRun({ text, size: 21 })],
  spacing: { after: 160 },
  alignment: AlignmentType.JUSTIFIED,
});

const paraBold = (main, note) => new Paragraph({
  children: [
    new TextRun({ text: main, size: 21, bold: true }),
    new TextRun({ text: '：' + note, size: 21 }),
  ],
  spacing: { after: 120 },
  alignment: AlignmentType.JUSTIFIED,
});

const step = (num, text) => new Paragraph({
  children: [new TextRun({ text: `${num}. ${text}`, size: 21 })],
  spacing: { after: 100 },
  indent: { left: 360 },
});

const emptyLine = () => new Paragraph({ children: [new TextRun({ text: '' })], spacing: { after: 80 } });

const createTable = (headers, rows) => {
  const headerCells = headers.map(h => new TableCell({
    children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 20 })], spacing: { after: 0 } })],
    shading: { fill: 'E8E8E8' },
    borders: { top: { style: BorderStyle.SINGLE, size: 1 }, bottom: { style: BorderStyle.SINGLE, size: 1 }, left: { style: BorderStyle.SINGLE, size: 1 }, right: { style: BorderStyle.SINGLE, size: 1 } },
  }));
  const dataRows = rows.map(row => new TableRow({
    children: row.map(cell => new TableCell({
      children: [new Paragraph({ children: [new TextRun({ text: cell, size: 20 })], spacing: { after: 0 } })],
      borders: { top: { style: BorderStyle.SINGLE, size: 1 }, bottom: { style: BorderStyle.SINGLE, size: 1 }, left: { style: BorderStyle.SINGLE, size: 1 }, right: { style: BorderStyle.SINGLE, size: 1 } },
    })),
  }));
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({ children: headerCells }), ...dataRows],
  });
};

const doc = new Document({
  sections: [{
    properties: {},
    children: [
      new Paragraph({
        children: [new TextRun({ text: '金融数字营销教学实训系统', bold: true, size: 52 })],
        alignment: AlignmentType.CENTER,
        spacing: { before: 600, after: 200 },
      }),
      new Paragraph({
        children: [new TextRun({ text: '操作手册', size: 40 })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 600 },
      }),
      new Paragraph({
        children: [new TextRun({ text: '面向高等院校金融营销专业的教学实训平台', size: 24, color: '666666' })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 1000 },
      }),

      heading1('一、系统概述'),
      para('本系统是面向高校金融营销专业课程的教学实训平台，涵盖课程学习、实训操作、作业管理、成绩分析四大核心模块。系统以金融产品营销为实战场景，学生通过模拟真实业务环节，掌握数字营销的核心技能。'),
      emptyLine(),

      heading1('二、角色与登录'),
      para('系统内置三种角色，初始账号如下：'),
      createTable(['角色', '账号', '密码', '主要功能'], [
        ['管理员', 'admin', 'admin123', '用户管理、系统配置'],
        ['教师', 'teacher1', '123456', '课程管理、作业批改、成绩分析'],
        ['学生', 'student1', '123456', '课程学习、实训操作、作业提交'],
      ]),
      emptyLine(),
      para('登录地址：系统首页。首次登录后请修改密码。'),
      emptyLine(),

      heading1('三、首页看板'),
      heading2('学生视图'),
      para('我的课程数量、待完成作业数、实训完成率、最近成绩概览。'),
      heading2('教师视图'),
      para('班级学生总数、课程开设数量、待批改作业、成绩分布统计。'),
      emptyLine(),

      heading1('四、课程中心'),
      heading2('4.1 课程列表'),
      para('课程按分类展示，包括理财基础、数字营销、金融科技等方向。每门课程显示封面图、名称、简介、所属教师、章节数量。'),
      heading2('4.2 课程详情'),
      para('课程详情页展示完整章节结构：章节标题、内容类型（图文/视频/文档）、学习进度条、章节内容在线阅读。学生按章节顺序学习，可记录学习笔记。'),
      emptyLine(),

      heading1('五、实训模块'),
      heading2('实训模块是本系统的核心特色，围绕金融营销三大场景设计。'),
      emptyLine(),

      heading2('5.1 理财推广实训'),
      paraBold('场景背景', '为理财产品设计线上推广方案'),
      heading3('核心功能：目标人群画像模型'),
      para('系统内置金融产品目标人群画像模板，学生需完成以下参数配置：'),
      createTable(['参数', '说明', '示例'], [
        ['年龄区间', '目标用户年龄范围', '25-40岁'],
        ['职业特征', '目标用户职业类型', '白领、企业主'],
        ['收入水平', '月收入或年收入区间', '8000-20000元'],
        ['风险偏好', '保守/平衡/进取', '平衡型'],
        ['投资经验', '1年以下/1-3年/3年以上', '1-3年'],
        ['关注领域', '理财/保险/基金/股票', '理财、基金'],
      ]),
      emptyLine(),
      heading3('操作流程'),
      step(1, '选择推广渠道（微信/抖音/小红书/知乎等）'),
      step(2, '填写各渠道预算分配比例'),
      step(3, '设置推广周期（15天/30天/60天）'),
      step(4, '输入总预算金额'),
      step(5, '提交方案获取效果预测'),
      emptyLine(),
      para('系统根据输入参数，结合预设的转化率模型，输出预测结果：预计触达人数、预计转化客户数、预计获客成本、投资回报率估算。'),
      emptyLine(),

      heading2('5.2 内容创作实训'),
      paraBold('场景背景', '策划金融知识科普内容营销'),
      heading3('核心功能：内容营销效果评估模型'),
      para('学生需制定完整的内容营销计划：'),
      createTable(['配置项', '说明'], [
        ['平台选择', '公众号/知乎/B站/小红书等'],
        ['内容形式', '图文文章/短视频/直播/互动活动'],
        ['发布频次', '每周发布次数'],
        ['预期KPI', '阅读量/粉丝增长/互动率目标'],
      ]),
      emptyLine(),
      para('系统根据平台特性和内容类型，预测内容总触达量、新增粉丝数、用户互动指数、转化为潜在客户的比例。'),
      emptyLine(),

      heading2('5.3 广告投放实训'),
      paraBold('场景背景', '制定数字广告投放策略'),
      heading3('核心功能：预算分配与ROI预测逻辑'),
      para('这是实训模块中最具技术含量的部分，学生需要理解广告投放的核心逻辑。'),
      heading3('步骤一：平台选择与预算分配'),
      createTable(['平台', '特点', '适用场景'], [
        ['百度推广', '搜索意图明确', '产品对比、问题解答'],
        ['腾讯广告', '社交数据精准', '品牌曝光、朋友圈推广'],
        ['巨量引擎', '内容推荐算法', '短视频、信息流广告'],
      ]),
      emptyLine(),
      para('学生需为各平台分配预算比例，系统实时计算综合成本。'),
      heading3('步骤二：关键指标设定'),
      createTable(['指标', '说明', '示例值'], [
        ['日预算', '每日投放上限', '5000元'],
        ['目标CPA', '单个客户获取成本上限', '200元'],
        ['优化目标', '转化/点击/曝光', '转化'],
        ['投放周期', '计划总时长', '30天'],
      ]),
      emptyLine(),
      heading3('步骤三：ROI预测模型'),
      para('系统根据以下公式计算预期ROI：'),
      new Paragraph({
        children: [new TextRun({ text: '预期ROI = (预期转化客户数 × 平均客户价值) / 总投入成本', size: 21, bold: true })],
        spacing: { before: 120, after: 120 },
        alignment: AlignmentType.CENTER,
      }),
      para('其中：转化客户数 = 曝光量 × 点击率 × 转化率。平均客户价值根据历史数据设定，点击率和转化率根据平台和行业基准值估算。'),
      heading3('步骤四：效果模拟输出'),
      para('提交后显示预测报表：预计总曝光量、预计总点击量、预计转化人数、实际CPA（成本/转化人数）、预计ROI、与目标的差距分析。'),
      emptyLine(),

      heading2('5.4 实训成绩计算'),
      para('实训成绩由系统根据以下维度自动评定：'),
      createTable(['维度', '权重', '评分逻辑'], [
        ['方案完整性', '20%', '是否填写所有必填项'],
        ['参数合理性', '30%', '预算分配、渠道选择是否符合业务逻辑'],
        ['效果预测', '30%', '预测结果与行业基准的偏差'],
        ['成本控制', '20%', 'CPA是否在合理范围内'],
      ]),
      emptyLine(),

      heading1('六、作业管理'),
      heading2('6.1 作业列表'),
      para('教师可创建作业，填写作业标题、作业要求描述、所属课程、截止时间。学生查看待提交/已提交/已批改状态的作业。'),
      heading2('6.2 作业提交'),
      para('学生提交作业时，在文本框输入作业内容，可上传附件（选填），点击提交按钮。提交后状态变为"已提交"，等待教师批改。'),
      heading2('6.3 作业批改'),
      para('教师批改作业时，查看学生提交的作业内容，填写评分（0-100分）和评语反馈，提交批改结果。学生可在成绩管理中查看得分和评语。'),
      emptyLine(),

      heading1('七、成绩分析'),
      heading2('7.1 学生成绩视图'),
      para('学生登录后查看"我的成绩"页面：'),
      createTable(['类型', '名称', '分数', '评语'], [
        ['作业', '个人理财规划书', '92', '非常优秀的规划书'],
        ['实训', '理财产品推广方案', '88', '方案创意新颖'],
      ]),
      emptyLine(),

      heading2('7.2 教师成绩分析视图'),
      createTable(['指标', '数值'], [
        ['班级平均分', '85.6'],
        ['及格率', '92.5%'],
        ['学生人数', '5'],
      ]),
      emptyLine(),
      para('成绩分布柱状图直观展示各分数段学生人数，便于教师了解班级整体水平。'),
      heading2('7.3 能力雷达图（设计说明）'),
      para('系统预留能力雷达图接口，未来可扩展显示学生在各维度的能力分布：'),
      createTable(['能力维度', '说明'], [
        ['理财规划', '资产配置、风险评估能力'],
        ['数字营销', '渠道选择、预算分配能力'],
        ['内容创作', '文案策划、视觉表达能力'],
        ['数据分析', '效果评估、优化调整能力'],
        ['创新思维', '方案创意、差异化思考能力'],
      ]),
      emptyLine(),
      para('雷达图以五边形展示，直观呈现学生的能力长短板。'),
      heading2('7.4 薄弱知识点分析（设计说明）'),
      para('系统预留薄弱知识点分析接口：'),
      createTable(['分析逻辑', '输出样式'], [
        ['统计每道题/每个知识点的错误率', '薄弱知识点列表'],
        ['识别错误率超过30%的知识点', '相关章节推荐'],
        ['生成个性化学习建议', '提升建议描述'],
      ]),
      emptyLine(),
      para('教师可根据分析结果调整教学重点。'),
      emptyLine(),

      heading1('八、课程管理'),
      heading2('8.1 创建课程'),
      para('教师创建新课程需填写课程名称、课程描述、课程分类（理财基础/数字营销/金融科技）、封面图URL（选填）。'),
      heading2('8.2 章节管理'),
      para('课程创建后可添加章节：章节标题、内容类型（图文/视频/文档）、章节内容、排序顺序。章节可上下移动调整顺序，也可删除。'),
      emptyLine(),

      heading1('九、用户管理'),
      para('管理员可在后台管理所有用户：查看用户列表、添加新用户、编辑用户信息、禁用/启用用户。'),
      emptyLine(),

      heading1('十、系统配置'),
      para('管理员可修改系统基础配置：网站名称、联系方式、其他系统参数。'),
      emptyLine(),

      heading1('附录：功能索引'),
      createTable(['功能模块', '功能点', '位置'], [
        ['首页', '数据看板', '/dashboard'],
        ['课程', '课程列表、详情、学习', '/courses'],
        ['实训', '推广、内容、广告实训', '/simulation/*'],
        ['作业', '列表、详情、提交、批改', '/assignments'],
        ['成绩', '学生成绩、教师分析', '/grades'],
        ['管理', '用户管理、系统配置', '/admin/*'],
      ]),
      emptyLine(),
      emptyLine(),
      new Paragraph({
        children: [new TextRun({ text: '（注：手册中的截图需要用户根据实际系统界面自行截取并插入到对应位置）', size: 18, color: '999999' })],
        spacing: { before: 400 },
      }),
    ],
  }],
});

const outputPath = path.join(__dirname, '操作手册-金融数字营销教学实训系统.docx');
Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(outputPath, buffer);
  console.log('操作手册已生成:', outputPath);
}).catch(err => {
  console.error('生成失败:', err);
});

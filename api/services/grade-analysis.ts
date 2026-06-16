/**
 * 成绩分析服务 - 能力雷达图与薄弱知识点分析
 */

export const ABILITY_DIMENSIONS = [
  { id: 'financial_planning', name: '理财规划' },
  { id: 'digital_marketing', name: '数字营销' },
  { id: 'content_creation', name: '内容创作' },
  { id: 'data_analysis', name: '数据分析' },
  { id: 'innovation', name: '创新思维' },
];

const KNOWLEDGE_POINTS = [
  { id: 'promotion_target_audience', name: '目标人群画像' },
  { id: 'promotion_budget_allocation', name: '预算分配' },
  { id: 'promotion_roi_calculation', name: 'ROI计算' },
  { id: 'content_platform_selection', name: '平台选择' },
  { id: 'advertising_channel_mix', name: '渠道组合' },
  { id: 'advertising_cpa', name: 'CPA优化' },
  { id: 'assignment_financial_plan', name: '理财规划' },
  { id: 'assignment_market', name: '市场分析' },
];

/** 计算能力雷达图数据 */
export function calculateAbilityRadar(studentId: number, grades: { type: string; score: number; sourceId: number }[]) {
  const dimensionScores: Record<string, { total: number; count: number }> = {};
  ABILITY_DIMENSIONS.forEach(d => { dimensionScores[d.id] = { total: 0, count: 0 }; });

  grades.forEach(grade => {
    const dimMap: Record<string, string[]> = {
      simulation_1: ['digital_marketing', 'data_analysis'],
      simulation_2: ['content_creation', 'digital_marketing'],
      simulation_3: ['digital_marketing', 'data_analysis', 'financial_planning'],
      assignment: ['financial_planning', 'data_analysis'],
    };
    const dims = dimMap[`${grade.type}_${grade.sourceId}`] || ['digital_marketing'];
    dims.forEach(dimId => {
      if (dimensionScores[dimId]) {
        dimensionScores[dimId].total += grade.score;
        dimensionScores[dimId].count++;
      }
    });
  });

  return {
    studentId,
    dimensions: ABILITY_DIMENSIONS.map(dim => {
      const data = dimensionScores[dim.id];
      const avgScore = data.count > 0 ? Math.round(data.total / data.count) : 0;
      return { dimension: dim.name, score: avgScore, level: avgScore >= 80 ? '优秀' : avgScore >= 60 ? '良好' : '待提升' };
    }),
    overallScore: Math.round(ABILITY_DIMENSIONS.reduce((sum, d) => {
      const data = dimensionScores[d.id];
      return sum + (data.count > 0 ? data.total / data.count : 0);
    }, 0) / ABILITY_DIMENSIONS.length),
  };
}

/** 分析薄弱知识点 */
export function analyzeWeakKnowledgePoints(studentId: number, grades: { type: string; score: number; sourceId: number; title?: string }[]) {
  const kpStats: Record<string, { totalScore: number; count: number }> = {};

  grades.forEach(grade => {
    const kpId = identifyKnowledgePoint(grade);
    if (!kpId) return;
    if (!kpStats[kpId]) kpStats[kpId] = { totalScore: 0, count: 0 };
    kpStats[kpId].totalScore += grade.score;
    kpStats[kpId].count++;
  });

  const weakPoints = Object.entries(kpStats).map(([kpId, stats]) => {
    const avgScore = stats.totalScore / stats.count;
    const kp = KNOWLEDGE_POINTS.find(k => k.id === kpId);
    return { knowledgePoint: kp?.name || kpId, avgScore: Math.round(avgScore), suggestion: getSuggestion(kpId, avgScore) };
  }).filter(w => w.avgScore < 60).sort((a, b) => a.avgScore - b.avgScore);

  return { studentId, weakPoints, totalWeakCount: weakPoints.length };
}

function identifyKnowledgePoint(grade: { type: string; sourceId: number; title?: string }): string | null {
  const t = grade.title?.toLowerCase() || '';
  if (grade.type === 'assignment') return t.includes('理财') ? 'assignment_financial_plan' : 'assignment_market';
  if (grade.type === 'simulation') {
    if (t.includes('推广') || t.includes('人群')) return 'promotion_target_audience';
    if (t.includes('预算')) return 'promotion_budget_allocation';
    if (t.includes('ROI')) return 'promotion_roi_calculation';
    if (t.includes('内容')) return 'content_platform_selection';
    if (t.includes('广告')) return 'advertising_channel_mix';
    if (t.includes('CPA')) return 'advertising_cpa';
  }
  return null;
}

function getSuggestion(kpId: string, avgScore: number): string {
  const suggestions: Record<string, string> = {
    'promotion_target_audience': '建议深入学习目标人群画像模型',
    'promotion_budget_allocation': '建议学习预算分配原则',
    'promotion_roi_calculation': '建议掌握ROI计算公式',
    'content_platform_selection': '建议研究各平台用户特征',
    'advertising_channel_mix': '建议学习多渠道组合策略',
    'advertising_cpa': '建议研究CPA优化技巧',
    'assignment_financial_plan': '建议参考优质理财规划案例',
    'assignment_market': '建议加强数据分析能力',
  };
  return suggestions[kpId] || '建议复习相关章节内容';
}

/** 预测成绩趋势 */
export function predictGradeTrend(historicalScores: { score: number; gradedAt: string }[], periods: number = 3) {
  if (historicalScores.length < 2) return { trend: '数据不足', prediction: [], confidence: 0 };

  const n = historicalScores.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  historicalScores.forEach((s, i) => {
    sumX += i; sumY += s.score; sumXY += i * s.score; sumX2 += i * i;
  });

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  const recent = historicalScores.slice(-3).map(s => s.score);
  const trend = recent[2] > recent[1] ? '上升' : recent[2] < recent[1] ? '下降' : '平稳';

  const predictions = Array.from({ length: periods }, (_, i) => ({
    period: i + 1,
    predictedScore: Math.max(0, Math.min(100, Math.round(intercept + slope * (n + i)))),
    trend,
  }));

  return { trend, slope: Number(slope.toFixed(2)), predictions, confidence: Math.min(90, 50 + n * 5) };
}

/**
 * 实训评分算法 - 广告投放预算分配与ROI预测
 */

const CHANNEL_RATES = {
  social: { ctr: 0.015, cvr: 0.035, cpc: 1.2 },
  search: { ctr: 0.045, cvr: 0.055, cpc: 2.8 },
  feed: { ctr: 0.025, cvr: 0.040, cpc: 1.5 },
  video: { ctr: 0.020, cvr: 0.030, cpc: 1.8 },
};

const CHANNEL_REACH = { social: 0.85, search: 0.60, feed: 0.75, video: 0.70 };
const OBJECTIVE_FACTORS = { brand: { iw: 1.5, cw: 0.5 }, lead: { iw: 0.8, cw: 1.2 }, conversion: { iw: 0.6, cw: 1.5 }, retention: { iw: 0.7, cw: 1.3 } };
const AVG_CUSTOMER_VALUE = 5000;

/** 计算广告投放效果预测 */
export function calculateAdPrediction(plan: { budget: number; objective: string }, channels: string[], budgetAllocation: Record<string, number>) {
  const { budget, objective } = plan;
  const factor = OBJECTIVE_FACTORS[objective as keyof typeof OBJECTIVE_FACTORS] || OBJECTIVE_FACTORS.conversion;
  let totalImpressions = 0, totalClicks = 0, totalConversions = 0, totalCost = 0;

  for (const channel of channels) {
    const channelBudget = budgetAllocation[channel] || 0;
    const rate = CHANNEL_RATES[channel as keyof typeof CHANNEL_RATES];
    if (!rate || channelBudget <= 0) continue;

    const impressions = Math.round((channelBudget / rate.cpc) * 1000 * (CHANNEL_REACH[channel as keyof typeof CHANNEL_REACH] || 0.7));
    const clicks = Math.round(impressions * rate.ctr);
    const conversions = Math.round(clicks * rate.cvr);

    totalImpressions += impressions;
    totalClicks += clicks;
    totalConversions += conversions;
    totalCost += channelBudget;
  }

  const cpa = totalConversions > 0 ? totalCost / totalConversions : budget;
  const roi = totalCost > 0 ? (totalConversions * AVG_CUSTOMER_VALUE / totalCost) * 100 : 0;

  return {
    impressions: Math.round(totalImpressions * factor.iw),
    clicks: totalClicks,
    conversions: Math.round(totalConversions * factor.cw),
    cpa: Math.round(cpa),
    roi: Math.round(roi),
    cost: totalCost,
  };
}

/** 计算实训评分 */
export function calculateSimulationScore(inputData: any, resultData: any, simType: string) {
  const scores: { dimension: string; score: number; weight: number; reason: string }[] = [];

  // 方案完整性 20%
  let completenessScore = 100;
  if (!inputData.plan?.name) completenessScore -= 30;
  if (!inputData.plan?.objective) completenessScore -= 20;
  if (!inputData.plan?.budget || inputData.plan.budget <= 0) completenessScore -= 30;
  if (!inputData.channels?.length) completenessScore -= 20;
  scores.push({ dimension: '方案完整性', score: Math.max(0, completenessScore), weight: 0.20, reason: completenessScore >= 100 ? '完整' : '部分缺失' });

  // 参数合理性 30%
  let allocationScore = 100;
  const totalBudget = inputData.plan?.budget || 0;
  const allocatedBudget = Object.values(inputData.budgetAllocation || {}).reduce((a: number, b: number) => a + b, 0);
  if (allocatedBudget === 0) allocationScore = 0;
  else if (Math.abs(allocatedBudget - totalBudget) / totalBudget > 0.1) allocationScore -= 40;
  scores.push({ dimension: '参数合理性', score: Math.max(0, allocationScore), weight: 0.30, reason: allocationScore >= 100 ? '合理' : '分配异常' });

  // 效果预测 30%
  let effectScore = 100;
  if (resultData.roi < 100) effectScore -= 30;
  else if (resultData.roi > 500) effectScore -= 20;
  if (resultData.cpa > 800) effectScore -= 25;
  if (resultData.conversions === 0 && totalBudget > 0) effectScore -= 30;
  scores.push({ dimension: '效果预测', score: Math.max(0, effectScore), weight: 0.30, reason: effectScore >= 100 ? '合理' : '预测偏差大' });

  // 成本控制 20%
  let costScore = 100;
  if (resultData.cpa > 600) costScore -= 40;
  else if (resultData.cpa > 450) costScore -= 20;
  scores.push({ dimension: '成本控制', score: Math.max(0, costScore), weight: 0.20, reason: costScore >= 100 ? '得当' : '成本偏高' });

  const totalScore = scores.reduce((sum, s) => sum + s.score * s.weight, 0);
  const suggestions = scores.filter(s => s.score < 70).map(s => `${s.dimension}待改进`).concat(scores.every(s => s.score >= 70) ? ['整体表现良好'] : []);

  return { totalScore: Math.round(totalScore), dimensionScores: scores, suggestions };
}

/** 生成实训报告 */
export function generateSimulationReport(inputData: any, resultData: any, scoreResult: any) {
  return {
    overview: { totalScore: scoreResult.totalScore, grade: scoreResult.totalScore >= 90 ? '优秀' : scoreResult.totalScore >= 80 ? '良好' : scoreResult.totalScore >= 70 ? '中等' : '及格' },
    inputSummary: { planName: inputData.plan?.name || '未命名', objective: inputData.plan?.objective || '未设置', totalBudget: inputData.plan?.budget || 0, channels: inputData.channels?.join('、') || '未选择' },
    resultSummary: { impressions: resultData.impressions, clicks: resultData.clicks, conversions: resultData.conversions, cpa: resultData.cpa, roi: resultData.roi },
    scoreBreakdown: scoreResult.dimensionScores.map((s: any) => ({ dimension: s.dimension, score: s.score, weight: `${s.weight * 100}%` })),
    suggestions: scoreResult.suggestions,
  };
}

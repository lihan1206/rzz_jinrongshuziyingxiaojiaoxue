/**
 * 目标人群画像模型服务
 * 对应手册第五章 5.1 理财推广实训
 *
 * 目标人群画像参数：
 * - 年龄区间：25-40岁
 * - 职业特征：白领、企业主
 * - 收入水平：8000-20000元
 * - 风险偏好：保守/平衡/进取
 * - 投资经验：1年以下/1-3年/3年以上
 * - 关注领域：理财/保险/基金/股票
 */

/** 目标人群画像配置 */
export interface TargetPersonaConfig {
  ageRange: string;        // 年龄区间
  occupation: string;     // 职业特征
  incomeLevel: string;    // 收入水平
  riskPreference: string;  // 风险偏好
  investmentExperience: string; // 投资经验
  focusAreas: string[];    // 关注领域
}

/** 渠道匹配度评估 */
export interface ChannelFitScore {
  channel: string;
  channelName: string;
  fitScore: number;      // 匹配度 0-100
  reasoning: string;
}

/** 推广效果预测 */
export interface PromotionPrediction {
  reachCount: number;         // 预计触达人数
  conversionCount: number;    // 预计转化客户数
  costPerAcquisition: number; // 预计获客成本
  roiEstimate: number;        // 投资回报率估算
  channelDistribution: Record<string, number>; // 渠道分布
}

// 各渠道在不同人群特征下的匹配度
const CHANNEL_FIT_MATRIX: Record<string, Record<string, Record<string, number>>> = {
  social: {
    ageRange: { '25-35': 90, '35-45': 75, '45-55': 50 },
    incomeLevel: { '8000-15000': 85, '15000-25000': 90, '25000以上': 80 },
    riskPreference: { '保守': 60, '平衡': 85, '进取': 80 },
  },
  search: {
    ageRange: { '25-35': 70, '35-45': 85, '45-55': 90 },
    incomeLevel: { '8000-15000': 70, '15000-25000': 80, '25000以上': 90 },
    riskPreference: { '保守': 80, '平衡': 75, '进取': 70 },
  },
  feed: {
    ageRange: { '25-35': 85, '35-45': 80, '45-55': 60 },
    incomeLevel: { '8000-15000': 85, '15000-25000': 80, '25000以上': 70 },
    riskPreference: { '保守': 70, '平衡': 80, '进取': 85 },
  },
  video: {
    ageRange: { '25-35': 80, '35-45': 70, '45-55': 45 },
    incomeLevel: { '8000-15000': 75, '15000-25000': 80, '25000以上': 85 },
    riskPreference: { '保守': 75, '平衡': 80, '进取': 85 },
  },
};

// 金融产品转化率基准
const BASE_CONVERSION_RATES: Record<string, { impressionRate: number; conversionRate: number }> = {
  social: { impressionRate: 0.03, conversionRate: 0.015 },
  search: { impressionRate: 0.05, conversionRate: 0.025 },
  feed: { impressionRate: 0.025, conversionRate: 0.012 },
  video: { impressionRate: 0.02, conversionRate: 0.01 },
};

// 渠道成本基准（元/千次展示）
const CHANNEL_COSTS: Record<string, number> = {
  social: 15,
  search: 25,
  feed: 18,
  video: 20,
};

/** 平均客户价值（金融产品） */
const AVG_CUSTOMER_VALUE = 5000;

/**
 * 评估渠道与目标人群的匹配度
 * @param persona 目标人群画像
 * @returns 各渠道匹配度评分
 */
export function evaluateChannelFit(persona: TargetPersonaConfig): ChannelFitScore[] {
  const channels = ['social', 'search', 'feed', 'video'];
  const channelNames: Record<string, string> = {
    social: '社交媒体',
    search: '搜索引擎',
    feed: '信息流',
    video: '视频平台',
  };

  return channels.map(channel => {
    let totalScore = 0;
    let factorCount = 0;
    const reasons: string[] = [];

    // 年龄匹配度
    const ageScores = CHANNEL_FIT_MATRIX[channel].ageRange;
    for (const [range, score] of Object.entries(ageScores)) {
      if (persona.ageRange.includes(range.replace('-', ''))) {
        totalScore += score;
        factorCount++;
        if (score >= 85) reasons.push(`${range}岁人群匹配度高`);
      }
    }

    // 收入匹配度
    const incomeScores = CHANNEL_FIT_MATRIX[channel].incomeLevel;
    for (const [range, score] of Object.entries(incomeScores)) {
      if (persona.incomeLevel.includes(range.split('-')[0])) {
        totalScore += score;
        factorCount++;
        if (score >= 85) reasons.push(`${range}收入群体活跃`);
      }
    }

    // 风险偏好匹配度
    const riskScores = CHANNEL_FIT_MATRIX[channel].riskPreference;
    const riskScore = riskScores[persona.riskPreference] || 70;
    totalScore += riskScore;
    factorCount++;

    const avgScore = Math.round(totalScore / factorCount);
    const reasoning = reasons.length > 0 ? reasons.join('；') : `${channelNames[channel]}适合此类人群`;

    return {
      channel,
      channelName: channelNames[channel],
      fitScore: avgScore,
      reasoning,
    };
  }).sort((a, b) => b.fitScore - a.fitScore);
}

/**
 * 计算推广效果预测
 * @param persona 目标人群画像
 * @param selectedChannels 选择的渠道
 * @param budget 总预算
 * @param duration 推广周期（天）
 * @returns 推广效果预测
 */
export function calculatePromotionPrediction(
  persona: TargetPersonaConfig,
  selectedChannels: string[],
  budget: number,
  duration: number
): PromotionPrediction {
  let totalReach = 0;
  let totalConversions = 0;
  let totalCost = 0;
  const channelDistribution: Record<string, number> = {};

  // 职业特征影响系数
  const occupationFactor: Record<string, number> = {
    '白领': 1.2,
    '企业主': 1.5,
    '自由职业': 1.0,
    '退休': 0.6,
  };
  const occFactor = occupationFactor[persona.occupation] || 1.0;

  // 投资经验影响系数
  const experienceFactor: Record<string, number> = {
    '1年以下': 0.7,
    '1-3年': 1.0,
    '3年以上': 1.3,
  };
  const expFactor = experienceFactor[persona.investmentExperience] || 1.0;

  // 风险偏好影响系数
  const riskFactor: Record<string, number> = {
    '保守': 0.8,
    '平衡': 1.0,
    '进取': 1.2,
  };
  const riskF = riskFactor[persona.riskPreference] || 1.0;

  // 综合系数
  const combinedFactor = occFactor * expFactor * riskF;

  // 计算各渠道效果
  for (const channel of selectedChannels) {
    const baseRates = BASE_CONVERSION_RATES[channel];
    const channelCost = CHANNEL_COSTS[channel];

    // 渠道基础触达量
    const baseReach = (budget / selectedChannels.length / channelCost) * 1000;

    // 根据人群特征调整触达量
    const adjustedReach = Math.round(baseReach * combinedFactor);

    // 触达转化的漏斗计算
    const clicks = Math.round(adjustedReach * baseRates.impressionRate);
    const conversions = Math.round(clicks * baseRates.conversionRate * expFactor);

    const channelCostTotal = (adjustedReach / 1000) * channelCost;

    totalReach += adjustedReach;
    totalConversions += conversions;
    totalCost += channelCostTotal;
    channelDistribution[channel] = adjustedReach;
  }

  // 考虑推广周期调整
  const durationFactor = Math.sqrt(duration / 30); // 以30天为基准
  totalReach = Math.round(totalReach * durationFactor);
  totalConversions = Math.round(totalConversions * durationFactor);

  // 计算获客成本和ROI
  const cpa = totalConversions > 0 ? Math.round(totalCost / totalConversions) : budget;
  const totalValue = totalConversions * AVG_CUSTOMER_VALUE;
  const roi = totalCost > 0 ? Math.round((totalValue / totalCost) * 100) : 0;

  return {
    reachCount: totalReach,
    conversionCount: totalConversions,
    costPerAcquisition: cpa,
    roiEstimate: roi,
    channelDistribution,
  };
}

/**
 * 生成人群画像标签
 * @param persona 目标人群画像
 * @returns 画像标签描述
 */
export function generatePersonaTags(persona: TargetPersonaConfig): string[] {
  const tags: string[] = [];

  // 年龄标签
  tags.push(`${persona.ageRange}岁`);

  // 职业标签
  tags.push(persona.occupation);

  // 收入标签
  if (persona.incomeLevel.includes('8000')) tags.push('中等收入');
  if (persona.incomeLevel.includes('25000')) tags.push('高收入');

  // 风险偏好标签
  const riskTags: Record<string, string> = { '保守': '稳健型', '平衡': '平衡型', '进取': '进取型' };
  tags.push(riskTags[persona.riskPreference] || persona.riskPreference);

  // 投资经验标签
  if (persona.investmentExperience.includes('3年')) tags.push('有经验');

  // 关注领域标签
  persona.focusAreas.forEach(area => {
    const areaTags: Record<string, string> = {
      '理财': '关注理财',
      '保险': '关注保险',
      '基金': '基民',
      '股票': '股民',
    };
    if (areaTags[area]) tags.push(areaTags[area]);
  });

  return tags;
}

/**
 * 评估方案合理性
 * @param persona 人群画像
 * @param channels 选择的渠道
 * @param budget 预算
 * @returns 评估结果
 */
export function evaluatePlan合理性(persona: TargetPersonaConfig, channels: string[], budget: number): { score: number; issues: string[]; suggestions: string[] } {
  const issues: string[] = [];
  const suggestions: string[] = [];
  let score = 100;

  // 检查渠道选择
  if (channels.length === 0) {
    issues.push('未选择任何渠道');
    suggestions.push('建议至少选择2个以上渠道进行组合推广');
    score -= 40;
  } else if (channels.length === 1) {
    issues.push('单一渠道覆盖有限');
    suggestions.push('建议增加渠道组合以扩大覆盖面');
    score -= 15;
  }

  // 检查预算合理性（按目标人群规模估算）
  const minBudgetPerThousand = 50; // 每触达千人最少预算
  const expectedReach = 50000; // 预期基础触达量
  const minBudget = (expectedReach / 1000) * minBudgetPerThousand;

  if (budget < minBudget) {
    issues.push(`预算偏低，可能无法达到预期效果`);
    suggestions.push(`建议预算不低于${minBudget}元`);
    score -= 30;
  } else if (budget > 100000) {
    issues.push('预算较高，注意控制成本');
    suggestions.push('可适当考虑精准投放以提高ROI');
    score -= 10;
  }

  // 检查人群配置完整性
  if (!persona.ageRange || !persona.occupation || !persona.incomeLevel) {
    issues.push('人群画像配置不完整');
    suggestions.push('请完整填写所有人群特征参数');
    score -= 25;
  }

  // 检查渠道与人选匹配
  const channelFits = evaluateChannelFit(persona);
  const lowFitChannels = channelFits.filter(c => c.fitScore < 60 && channels.includes(c.channel));
  if (lowFitChannels.length > 0) {
    issues.push(`${lowFitChannels.map(c => c.channelName).join('、')}与目标人群匹配度较低`);
    suggestions.push('建议选择匹配度更高的渠道');
    score -= 20;
  }

  return {
    score: Math.max(0, score),
    issues,
    suggestions,
  };
}

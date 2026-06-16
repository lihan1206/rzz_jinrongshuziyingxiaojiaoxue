/**
 * 金融数字营销教学实训系统
 * 与《操作手册-金融数字营销教学实训系统.docx》严格对应
 *
 * 包含金融营销教学特色算法：
 * 1. 目标人群画像模型（第五章 5.1理财推广实训）
 * 2. 预算分配与ROI预测（第五章 5.3广告投放实训）
 * 3. 能力雷达图与薄弱知识点分析（第七章 成绩分析）
 */

const fs = require('fs');
const path = require('path');

const outputFile = path.join(__dirname, '源代码.md');
const sourceDir = __dirname;

const files = [
    // 数据库与认证（第一、二章）
    path.join(sourceDir, 'api', 'db.ts'),
    path.join(sourceDir, 'src', 'utils', 'request.ts'),
    path.join(sourceDir, 'api', 'routes', 'auth.ts'),
    path.join(sourceDir, 'api', 'middleware', 'auth.ts'),
    path.join(sourceDir, 'src', 'stores', 'user.ts'),
    path.join(sourceDir, 'src', 'pages', 'Login.vue'),

    // 首页（第三章）
    path.join(sourceDir, 'api', 'routes', 'dashboard.ts'),

    // 课程（第四、八章）
    path.join(sourceDir, 'api', 'routes', 'courses.ts'),

    // ========== 金融营销特色算法 ==========
    // 目标人群画像模型
    path.join(sourceDir, 'api', 'services', 'target-persona.ts'),
    // 预算分配ROI预测
    path.join(sourceDir, 'api', 'services', 'simulation-scoring.ts'),
    // 能力雷达图、薄弱知识点分析
    path.join(sourceDir, 'api', 'services', 'grade-analysis.ts'),

    // 实训路由（第五章）
    path.join(sourceDir, 'api', 'routes', 'simulations.ts'),

    // 作业（第六章）
    path.join(sourceDir, 'api', 'routes', 'assignments.ts'),
    path.join(sourceDir, 'src', 'pages', 'AssignmentDetail.vue'),

    // 成绩（第七章）
    path.join(sourceDir, 'api', 'routes', 'grades.ts'),
    path.join(sourceDir, 'src', 'pages', 'Grades.vue'),

    // 用户（第九章）
    path.join(sourceDir, 'api', 'routes', 'users.ts'),
];

let output = '';
let totalLines = 0;
let fileCount = 0;

files.forEach((file, index) => {
    if (fs.existsSync(file)) {
        const content = fs.readFileSync(file, 'utf8');
        const lines = content.split('\n').length;

        if (index > 0) {
            output += '\n\n';
        }

        output += content;
        totalLines += lines;
        fileCount++;
        console.log(`Added: ${path.relative(sourceDir, file)} (${lines} lines)`);
    } else {
        console.log(`Not found: ${file}`);
    }
});

const bom = '\uFEFF';
fs.writeFileSync(outputFile, bom + output, 'utf8');

console.log('\n========================================');
console.log('Merge complete!');
console.log(`Files: ${fileCount}`);
console.log(`Total lines: ${totalLines}`);
console.log(`Output: ${outputFile}`);
console.log('========================================');

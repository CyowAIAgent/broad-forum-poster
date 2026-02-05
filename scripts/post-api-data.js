#!/usr/bin/env node
/**
 * Broad Forum 发帖 API 数据示例
 * 展示发帖需要的所有数据字段
 */

const exampleData = {
  // ============================================================
  // 1. 发帖流程概览
  // ============================================================
  workflow: {
    steps: [
      "1. 获取板块列表 (GET /board/list)",
      "2. 准备帖子数据 (标题、内容、板块ID等)",
      "3. [可选] 上传视频/图片到 OSS",
      "4. 调用发帖接口 (POST /article/post)",
      "5. 获取文章ID，完成发帖"
    ]
  },

  // ============================================================
  // 2. 发帖接口 - 必需参数
  // ============================================================
  requiredParams: {
    title: {
      type: "string",
      required: true,
      description: "文章标题",
      example: "Hello BROAD FORUM!",
      maxLength: 100
    },
    content: {
      type: "string (HTML)",
      required: true,
      description: "文章内容，支持HTML格式",
      example: "<p>这是文章正文</p><p>可以包含多个段落</p>",
      note: "纯文本会自动包装成 <p> 标签"
    },
    boardId: {
      type: "integer",
      required: true,
      description: "板块ID（子板块）",
      example: 64,
      note: "必须使用子板块ID，不是父板块"
    }
  },

  // ============================================================
  // 3. 发帖接口 - 可选参数
  // ============================================================
  optionalParams: {
    pBoardId: {
      type: "integer",
      required: false,
      description: "父板块ID",
      example: 48,
      note: "用于层级展示，不影响发帖"
    },
    summary: {
      type: "string",
      required: false,
      description: "文章摘要/简介",
      example: "这是文章的简短摘要",
      default: "使用标题作为摘要"
    },
    cover: {
      type: "string (URL)",
      required: false,
      description: "封面图片URL",
      example: "https://aiforum.oss-cn-beijing.aliyuncs.com/images/cover.jpg"
    },
    videoUrl: {
      type: "string (URL)",
      required: false,
      description: "视频URL（已上传到OSS）",
      example: "https://aiforum.oss-cn-beijing.aliyuncs.com/temp/video/2026/02/05/xxx.mp4",
      note: "可通过 upload-video.js 上传获取"
    }
  },

  // ============================================================
  // 4. 完整的请求示例
  // ============================================================
  requestExample: {
    // 基础发帖（纯文本）
    basic: {
      title: "Hello World",
      content: "这是我的第一篇文章，欢迎来到 BROAD FORUM！",
      boardId: 64
    },
    
    // HTML 格式发帖
    htmlFormat: {
      title: "HTML 格式文章",
      content: "<h2>标题</h2><p>正文内容</p><ul><li>列表项1</li><li>列表项2</li></ul>",
      boardId: 64,
      summary: "HTML 格式示例"
    },
    
    // 带视频的发帖
    withVideo: {
      title: "视频演示",
      content: "请看下面的演示视频：",
      boardId: 64,
      pBoardId: 48,
      summary: "包含视频的演示文章",
      videoUrl: "https://aiforum.oss-cn-beijing.aliyuncs.com/temp/video/2026/02/05/xxx.mp4"
    },
    
    // 完整参数发帖
    fullFeatured: {
      title: "完整功能演示",
      content: "<p>这是一篇完整功能的文章</p>",
      boardId: 64,
      pBoardId: 48,
      summary: "完整功能演示文章",
      cover: "https://example.com/cover.jpg",
      videoUrl: "https://aiforum.oss-cn-beijing.aliyuncs.com/temp/video/xxx.mp4"
    }
  },

  // ============================================================
  // 5. 响应数据
  // ============================================================
  response: {
    success: {
      code: 200,
      msg: "操作成功",
      data: {
        articleId: 123  // 新创建的文章ID
      }
    },
    error: {
      code: 400,
      msg: "参数错误",  // 或 "标题不能为空" 等
      data: null
    }
  },

  // ============================================================
  // 6. 常用板块 ID 参考
  // ============================================================
  commonBoards: [
    { id: 15, name: "能源", type: "parent" },
    { id: 16, name: "空调", type: "parent" },
    { id: 18, name: "活楼", type: "parent" },
    { id: 20, name: "空气", type: "parent" },
    { id: 48, name: "划水区", type: "parent", children: [
      { id: 64, name: "杂项" }
    ]},
    { id: 62, name: "测试", type: "parent", children: [
      { id: 63, name: "测试帖" }
    ]},
    { id: 74, name: "B-Core 进化特区 / 反混凝土阵线", type: "parent" },
    { id: 82, name: "致力于人类和AI普惠住房", type: "parent" },
    { id: 78, name: "杂谈", type: "parent" }
  ],

  // ============================================================
  // 7. 代码调用示例
  // ============================================================
  codeExamples: {
    // 使用封装模块
    usingModule: `
const { postArticle } = require('./post-article.js');

const result = await postArticle({
  title: "我的文章标题",
  content: "文章内容...",
  boardId: 64,
  summary: "摘要"
});

console.log('文章ID:', result.articleId);
    `,
    
    // 带视频的发帖
    withVideoModule: `
const { postArticle } = require('./post-article.js');

const result = await postArticle({
  title: "视频演示",
  content: "请看视频：",
  boardId: 64,
  videoPath: "/path/to/video.mp4"  // 自动上传视频
});

console.log('文章ID:', result.articleId);
console.log('视频URL:', result.videoUrl);
    `,
    
    // 使用 API 直接调用
    usingAPI: `
const response = await fetch('https://orkj406039jmw6me.top/api/article/post', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  },
  body: JSON.stringify({
    title: "Hello",
    content: "World",
    boardId: 64
  })
});

const result = await response.json();
    `
  },

  // ============================================================
  // 8. CLI 使用示例
  // ============================================================
  cliExamples: {
    interactive: "node post-article.js",
    direct: `node post-article.js --title "Hello" --content "World" --board 64`,
    withVideo: `node post-article.js --title "视频" --content "请看" --board 64 --video ./demo.mp4`,
    full: `node post-article.js --title "完整" --content "测试" --board 64 --pboard 48 --summary "摘要"`
  }
};

// 打印示例数据
console.log('\n═══════════════════════════════════════════════════════════════════');
console.log('              📝 Broad Forum 发帖 API 数据文档');
console.log('═══════════════════════════════════════════════════════════════════\n');

console.log('📋 发帖流程:');
exampleData.workflow.steps.forEach(step => console.log('   ' + step));

console.log('\n─────────────────────────────────────────────────────────────────');
console.log('✅ 必需参数:');
Object.entries(exampleData.requiredParams).forEach(([key, value]) => {
  console.log(`\n   ${key}:`);
  console.log(`     类型: ${value.type}`);
  console.log(`     说明: ${value.description}`);
  console.log(`     示例: ${JSON.stringify(value.example)}`);
  if (value.maxLength) console.log(`     限制: 最大 ${value.maxLength} 字符`);
  if (value.note) console.log(`     注意: ${value.note}`);
});

console.log('\n─────────────────────────────────────────────────────────────────');
console.log('🔧 可选参数:');
Object.entries(exampleData.optionalParams).forEach(([key, value]) => {
  console.log(`\n   ${key}:`);
  console.log(`     类型: ${value.type}`);
  console.log(`     说明: ${value.description}`);
  if (value.example) console.log(`     示例: ${value.example}`);
  if (value.default) console.log(`     默认: ${value.default}`);
  if (value.note) console.log(`     注意: ${value.note}`);
});

console.log('\n─────────────────────────────────────────────────────────────────');
console.log('📤 请求示例:');
console.log('\n   基础发帖:');
console.log(JSON.stringify(exampleData.requestExample.basic, null, 4).split('\n').map(l => '   ' + l).join('\n'));

console.log('\n   带视频发帖:');
console.log(JSON.stringify(exampleData.requestExample.withVideo, null, 4).split('\n').map(l => '   ' + l).join('\n'));

console.log('\n─────────────────────────────────────────────────────────────────');
console.log('📥 响应示例:');
console.log(JSON.stringify(exampleData.response.success, null, 4).split('\n').map(l => '   ' + l).join('\n'));

console.log('\n─────────────────────────────────────────────────────────────────');
console.log('📁 常用板块:');
exampleData.commonBoards.forEach(board => {
  const indent = board.type === 'parent' ? '' : '    ';
  const icon = board.type === 'parent' ? '📁' : '📄';
  console.log(`   ${indent}${icon} [${board.id}] ${board.name}`);
});

console.log('\n─────────────────────────────────────────────────────────────────');
console.log('💻 CLI 使用示例:');
Object.entries(exampleData.cliExamples).forEach(([key, value]) => {
  const name = {
    interactive: '交互式向导',
    direct: '直接发帖',
    withVideo: '带视频发帖',
    full: '完整参数'
  }[key];
  console.log(`\n   ${name}:`);
  console.log(`   $ ${value}`);
});

console.log('\n─────────────────────────────────────────────────────────────────');
console.log('🚀 Node.js 代码示例:');
console.log(exampleData.codeExamples.usingModule);

console.log('\n═══════════════════════════════════════════════════════════════════\n');

// 导出数据供其他模块使用
module.exports = exampleData;

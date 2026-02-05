#!/usr/bin/env node
/**
 * Broad Forum 发帖流程封装
 * 完整的端到端发帖流程
 */

const https = require('https');
const fs = require('fs');
const querystring = require('querystring');
const { uploadVideo } = require('./upload-video.js');

const TOKEN_PATH = '/tmp/broad_forum_token.json';
const API_HOST = 'orkj406039jmw6me.top';

// 颜色输出
const colors = {
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  blue: (s) => `\x1b[34m${s}\x1b[0m`,
  gray: (s) => `\x1b[90m${s}\x1b[0m`,
  cyan: (s) => `\x1b[36m${s}\x1b[0m`
};

// 读取 token
function readToken() {
  try {
    const data = fs.readFileSync(TOKEN_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    throw new Error('无法读取 token 文件，请先登录');
  }
}

// HTTP 请求封装
async function apiRequest(path, method = 'GET', body = null) {
  const tokenData = readToken();
  
  return new Promise((resolve, reject) => {
    const options = {
      hostname: API_HOST,
      path: '/api' + path,
      method: method,
      headers: {
        'Authorization': `Bearer ${tokenData.token}`,
        'Referer': 'https://forum.broad.com/',
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve({ raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ============ 1. 获取板块列表 ============
async function getBoards() {
  const result = await apiRequest('/board/list');
  if (result.code !== 200) {
    throw new Error('获取板块列表失败: ' + result.msg);
  }
  
  // 扁平化板块列表
  const boards = [];
  result.data.forEach(board => {
    boards.push({
      id: board.id,
      name: board.name,
      desc: board.desc,
      isParent: true
    });
    if (board.children) {
      board.children.forEach(child => {
        boards.push({
          id: child.id,
          name: `  └─ ${child.name}`,
          desc: child.desc,
          parentId: board.id,
          isParent: false
        });
      });
    }
  });
  
  return boards;
}

// ============ 2. 富文本 HTML 生成器 ============
function generateRichTextHtml(content, videoUrl, options = {}) {
  const { 
    videoWidth = '100%', 
    videoHeight = 'auto',
    autoplay = false,
    poster = ''
  } = options;
  
  let htmlContent = content;
  
  // 如果内容不是 HTML 格式，转换为 HTML
  if (!htmlContent.trim().startsWith('<')) {
    // 处理 Markdown 风格
    // 1. 处理标题 ### 
    htmlContent = htmlContent.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
    htmlContent = htmlContent.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
    htmlContent = htmlContent.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');
    
    // 2. 处理粗体 **text**
    htmlContent = htmlContent.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    
    // 3. 处理斜体 *text*
    htmlContent = htmlContent.replace(/\*(.+?)\*/g, '<em>$1</em>');
    
    // 4. 处理代码 `code`
    htmlContent = htmlContent.replace(/`(.+?)`/g, '<code style="background:#f5f5f5;padding:2px 4px;border-radius:3px;">$1</code>');
    
    // 5. 处理图片 ![alt](url) - 必须先于链接处理
    htmlContent = htmlContent.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width:100%;border-radius:4px;margin:10px 0;" />');
    
    // 6. 处理链接 [text](url)
    htmlContent = htmlContent.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color:#1890ff;">$1</a>');
    
    // 7. 处理无序列表 - item
    htmlContent = htmlContent.replace(/^\s*-\s+(.+)$/gm, '<li>$1</li>');
    htmlContent = htmlContent.replace(/(<li>.*<\/li>\n?)+/g, '<ul style="margin:10px 0;padding-left:20px;">$&</ul>');
    
    // 8. 处理有序列表 1. item
    htmlContent = htmlContent.replace(/^\s*(\d+)\.\s+(.+)$/gm, '<li value="$1">$2</li>');
    htmlContent = htmlContent.replace(/(<li value="\d+">.*<\/li>\n?)+/g, '<ol style="margin:10px 0;padding-left:20px;">$&</ol>');
    
    // 9. 处理引用块 > text
    htmlContent = htmlContent.replace(/^>\s+(.+)$/gm, '<blockquote style="border-left:4px solid #ddd;padding-left:16px;color:#666;margin:10px 0;">$1</blockquote>');
    
    // 10. 处理分隔线 --- 或 ***
    htmlContent = htmlContent.replace(/^(---|\*{3})$/gm, '<hr style="border:none;border-top:1px solid #eee;margin:20px 0;" />');
    
    // 11. 将剩余文本按段落包装
    // 先按空行分割
    const paragraphs = htmlContent.split(/\n{2,}/);
    htmlContent = paragraphs.map(p => {
      const trimmed = p.trim();
      // 如果已经是块级元素，不再包装
      if (trimmed.startsWith('<h') || trimmed.startsWith('<ul') || trimmed.startsWith('<ol') || 
          trimmed.startsWith('<blockquote') || trimmed.startsWith('<li') || trimmed.startsWith('<hr') ||
          trimmed.startsWith('<img') || trimmed.startsWith('<video') || trimmed.startsWith('<div')) {
        return trimmed;
      }
      // 处理单行换行转为 <br>
      const withBr = trimmed.replace(/\n/g, '<br>');
      return `<p style="margin:10px 0;line-height:1.6;">${withBr}</p>`;
    }).join('\n');
  }
  
  // 处理 [video] 标记，替换为实际的视频播放器
  if (videoUrl) {
    const videoHtml = generateVideoHtml(videoUrl, { 
      width: videoWidth, 
      height: videoHeight, 
      autoplay, 
      poster 
    });
    
    // 如果内容中有 [video] 标记，替换它
    if (htmlContent.includes('[video]')) {
      htmlContent = htmlContent.replace(/\[video\]/g, videoHtml);
    } else {
      // 否则在内容末尾追加视频
      htmlContent += `\n${videoHtml}`;
    }
  }
  
  // 包装在一个 article 容器中
  const finalHtml = `<article style="font-size:14px;line-height:1.8;color:#333;">${htmlContent}</article>`;
  
  return finalHtml;
}

// 生成视频播放器 HTML
function generateVideoHtml(videoUrl, options = {}) {
  const { 
    width = '100%', 
    height = 'auto', 
    autoplay = false, 
    poster = '',
    controls = true,
    preload = 'metadata'
  } = options;
  
  // 尝试从 URL 获取文件扩展名
  const ext = videoUrl.split('.').pop().toLowerCase();
  const mimeType = {
    'mp4': 'video/mp4',
    'webm': 'video/webm',
    'ogg': 'video/ogg',
    'mov': 'video/quicktime'
  }[ext] || 'video/mp4';
  
  const autoplayAttr = autoplay ? ' autoplay muted' : '';
  const posterAttr = poster ? ` poster="${poster}"` : '';
  const controlsAttr = controls ? ' controls' : '';
  const preloadAttr = ` preload="${preload}"`;
  
  return `
<div class="video-container" style="margin:16px 0;border-radius:8px;overflow:hidden;background:#000;">
  <video 
    src="${videoUrl}"${controlsAttr}${autoplayAttr}${posterAttr}${preloadAttr}
    style="width:${width};height:${height};display:block;max-height:600px;"
    playsinline
    webkit-playsinline
  >
    <source src="${videoUrl}" type="${mimeType}">
    <p style="color:#fff;padding:20px;text-align:center;">
      您的浏览器不支持视频播放，请<a href="${videoUrl}" target="_blank" style="color:#1890ff;">点击下载</a>
    </p>
  </video>
</div>`.trim();
}

// 生成图片 HTML
function generateImageHtml(imageUrl, options = {}) {
  const {
    alt = '',
    width = '100%',
    height = 'auto',
    align = 'center' // left, center, right
  } = options;
  
  const alignStyle = {
    left: 'margin:10px auto 10px 0;',
    center: 'margin:10px auto;',
    right: 'margin:10px 0 10px auto;'
  }[align] || 'margin:10px auto;';
  
  return `
<div class="image-container" style="${alignStyle}max-width:100%;text-align:${align};">
  <img 
    src="${imageUrl}" 
    alt="${alt}" 
    style="max-width:${width};height:${height};border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,0.1);"
    loading="lazy"
  />
</div>`.trim();
}

// ============ 3. 发帖 ============
async function createPost(params) {
  const { title, content, summary, boardId, pBoardId, cover, videoUrl, images = [] } = params;
  
  // 构建富文本 HTML 内容
  const htmlContent = generateRichTextHtml(content, videoUrl);
  
  // 构建请求体
  const body = {
    title,
    content: htmlContent,
    summary: summary || title,
    boardId: parseInt(boardId)
  };
  
  if (pBoardId) body.pBoardId = parseInt(pBoardId);
  if (cover) body.cover = cover;
  
  const result = await apiRequest('/article/post', 'POST', body);
  
  if (result.code !== 200) {
    throw new Error('发帖失败: ' + result.msg);
  }
  
  return result.data;
}

// ============ 3. 完整发帖流程 ============
async function postArticle(options) {
  const {
    title,           // 必填: 文章标题
    content,         // 必填: 文章内容
    boardId,         // 必填: 板块ID
    pBoardId,        // 可选: 父板块ID
    summary,         // 可选: 文章摘要
    videoPath,       // 可选: 本地视频路径
    videoUrl,        // 可选: 已上传的视频URL
    cover,           // 可选: 封面图URL
    showBoards       // 可选: 是否显示板块列表供选择
  } = options;
  
  console.log(colors.cyan('═══════════════════════════════════════════'));
  console.log(colors.cyan('          📝 Broad Forum 发帖流程'));
  console.log(colors.cyan('═══════════════════════════════════════════\n'));
  
  // 步骤 1: 显示发帖信息
  console.log(colors.yellow('📋 发帖信息预览:'));
  console.log(colors.blue(`   标题: ${title}`));
  console.log(colors.gray(`   内容: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`));
  console.log(colors.gray(`   板块: ${boardId}${pBoardId ? ' (子板块)' : ''}`));
  if (summary) console.log(colors.gray(`   摘要: ${summary}`));
  if (videoPath) console.log(colors.gray(`   视频: ${videoPath}`));
  if (videoUrl) console.log(colors.gray(`   视频URL: ${videoUrl}`));
  if (cover) console.log(colors.gray(`   封面: ${cover}`));
  console.log('');
  
  // 步骤 2: 如果有视频路径，先上传视频
  let finalVideoUrl = videoUrl;
  if (videoPath && fs.existsSync(videoPath)) {
    console.log(colors.yellow('🎬 步骤 1/2: 上传视频...'));
    const uploadResult = await uploadVideo(videoPath);
    finalVideoUrl = uploadResult.url;
    console.log(colors.green(`   ✅ 视频上传成功`));
    console.log(colors.gray(`   URL: ${finalVideoUrl}`));
    console.log('');
  }
  
  // 步骤 3: 发布文章
  console.log(colors.yellow(finalVideoUrl ? '📝 步骤 2/2: 发布文章...' : '📝 发布文章...'));
  
  const postResult = await createPost({
    title,
    content,
    summary,
    boardId,
    pBoardId,
    cover,
    videoUrl: finalVideoUrl
  });
  
  console.log(colors.green('   ✅ 文章发布成功！'));
  console.log(colors.blue(`   文章ID: ${postResult.articleId}`));
  console.log('');
  console.log(colors.cyan('═══════════════════════════════════════════'));
  
  return {
    articleId: postResult.articleId,
    videoUrl: finalVideoUrl,
    title,
    boardId
  };
}

// ============ 4. 交互式发帖向导 ============
async function interactivePost() {
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  const question = (q) => new Promise(resolve => rl.question(q, resolve));
  
  try {
    console.log(colors.cyan('\n📝 欢迎使用 Broad Forum 发帖向导\n'));
    
    // 获取板块列表
    console.log(colors.yellow('📋 可用板块列表:'));
    const boards = await getBoards();
    boards.forEach(b => {
      const icon = b.isParent ? '📁' : '  📄';
      console.log(colors.gray(`${icon} [${b.id}] ${b.name}`));
    });
    console.log('');
    
    // 收集信息
    const boardId = await question('请选择板块 ID: ');
    const title = await question('请输入标题: ');
    const content = await question('请输入内容: ');
    const summary = await question('请输入摘要 (可选,直接回车跳过): ');
    const videoPath = await question('视频文件路径 (可选,直接回车跳过): ');
    
    rl.close();
    
    // 执行发帖
    return await postArticle({
      title: title.trim(),
      content: content.trim(),
      boardId: boardId.trim(),
      summary: summary.trim() || undefined,
      videoPath: videoPath.trim() || undefined
    });
    
  } catch (error) {
    rl.close();
    throw error;
  }
}

// CLI 使用
if (require.main === module) {
  const args = process.argv.slice(2);
  
  // 帮助信息
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
${colors.cyan('Broad Forum 发帖工具')}

用法:
  # 交互式发帖向导
  node post-article.js

  # 直接发帖
  node post-article.js --title "标题" --content "内容" --board 64

  # 带视频的发帖
  node post-article.js --title "标题" --content "内容" --board 64 --video /path/to/video.mp4

参数:
  --title <text>      文章标题 (必填)
  --content <text>    文章内容 (必填,支持Markdown富文本)
  --board <id>        板块ID (必填)
  --pboard <id>       父板块ID (可选)
  --summary <text>    文章摘要 (可选)
  --video <path>      本地视频路径 (可选)
  --cover <url>       封面图URL (可选)
  --interactive       使用交互式向导 (无其他参数时默认)

富文本支持 (Markdown风格):
  # 标题1         → <h1>标题1</h1>
  ## 标题2        → <h2>标题2</h2>
  ### 标题3       → <h3>标题3</h3>
  **粗体**       → <strong>粗体</strong>
  *斜体*         → <em>斜体</em>
  \`代码\`         → <code>代码</code>
  [链接](url)    → <a href="url">链接</a>
  ![图片](url)   → <img src="url" />
  - 列表项       → <ul><li>列表项</li></ul>
  1. 列表项      → <ol><li>列表项</li></ol>
  > 引用         → <blockquote>引用</blockquote>
  ---            → <hr /> (分隔线)
  [video]        → 插入视频播放器位置标记

示例:
  # 基础发帖
  node post-article.js --title "Hello" --content "World" --board 64

  # Markdown富文本
  node post-article.js --title "富文本测试" --content "## 二级标题\n\n**粗体文字**和*斜体*\n\n- 列表项1\n- 列表项2\n\n[链接](https://example.com)" --board 64

  # 带视频(视频自动追加到末尾)
  node post-article.js --title "视频演示" --content "请看视频" --board 64 --video ./demo.mp4

  # 带视频(指定视频插入位置)
  node post-article.js --title "视频演示" --content "前面文字\n\n[video]\n\n后面文字" --board 64 --video ./demo.mp4
    `);
    process.exit(0);
  }
  
  // 解析参数
  const getArg = (flag) => {
    const index = args.indexOf(flag);
    return index !== -1 ? args[index + 1] : undefined;
  };
  
  const title = getArg('--title');
  const content = getArg('--content');
  const boardId = getArg('--board');
  const pBoardId = getArg('--pboard');
  const summary = getArg('--summary');
  const videoPath = getArg('--video');
  const cover = getArg('--cover');
  
  // 如果没有必需参数，使用交互式模式
  if (!title || !content || !boardId) {
    interactivePost()
      .then(result => {
        console.log(colors.green('\n✅ 发帖完成！'));
        console.log(colors.blue(`文章ID: ${result.articleId}`));
        process.exit(0);
      })
      .catch(err => {
        console.error(colors.red(`\n❌ 错误: ${err.message}`));
        process.exit(1);
      });
  } else {
    // 直接发帖模式
    postArticle({
      title,
      content,
      boardId,
      pBoardId,
      summary,
      videoPath,
      cover
    })
      .then(result => {
        console.log(colors.green('\n✅ 发帖完成！'));
        console.log(colors.blue(`文章ID: ${result.articleId}`));
        if (result.videoUrl) {
          console.log(colors.blue(`视频URL: ${result.videoUrl}`));
        }
        process.exit(0);
      })
      .catch(err => {
        console.error(colors.red(`\n❌ 错误: ${err.message}`));
        process.exit(1);
      });
  }
}

module.exports = {
  postArticle,
  getBoards,
  createPost,
  interactivePost,
  generateRichTextHtml,
  generateVideoHtml,
  generateImageHtml
};

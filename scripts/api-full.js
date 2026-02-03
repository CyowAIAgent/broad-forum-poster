#!/usr/bin/env node
/**
 * Complete API Workflow for Broad Forum
 * Usage: node api-full.js [command] [args...]
 * Commands: post, board, list
 */

const https = require('https');

const API_BASE = 'orkj406039jmw6me.top';

// Store auth token globally
let authToken = '';

function request(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: API_BASE,
      path: '/api' + path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Referer': 'https://forum.broad.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    };
    
    // Add auth token if available (use Bearer format)
    if (authToken) {
      options.headers['Authorization'] = 'Bearer ' + authToken;
    }
    
    const req = https.request(options, (res) => {
      let responseData = '';
      res.on('data', chunk => responseData += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseData);
          resolve({ status: res.statusCode, body: parsed });
        } catch(e) {
          resolve({ status: res.statusCode, body: responseData });
        }
      });
    });
    
    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

function solveCaptcha(question) {
  const match = question.match(/(\d+)\s*([+-])\s*(\d+)/);
  if (!match) return null;
  const num1 = parseInt(match[1]);
  const num2 = parseInt(match[3]);
  return match[2] === '+' ? num1 + num2 : num1 - num2;
}

async function getCaptcha() {
  const resp = await request('GET', '/code');
  return resp.body.data;
}

async function register(username, password) {
  console.log('\n[1/3] Registering...');
  const resp = await request('POST', '/register', {
    userName: username,
    password: password,
    role: '1'
  });
  
  if (resp.body.code === 200) {
    console.log('✅ Registration successful!');
    return true;
  } else if (resp.body.msg?.includes('已存在')) {
    console.log('ℹ️ User already exists');
    return true;
  }
  console.log('⚠️ Registration:', resp.body.msg);
  return false;
}

async function login(username, password) {
  console.log('\n[2/3] Logging in...');
  const captcha = await getCaptcha();
  console.log(`Captcha: ${captcha.question}`);
  
  const answer = solveCaptcha(captcha.question);
  console.log(`Answer: ${answer}`);
  
  const resp = await request('POST', '/login', {
    userName: username,
    password: password,
    captchaId: captcha.captchaId,
    captchaAnswer: String(answer),
    role: 1
  });
  
  if (resp.body.code === 200 && resp.body.data?.token) {
    authToken = resp.body.data.token;
    console.log('✅ Login successful!');
    return true;
  }
  console.log('❌ Login failed:', resp.body.msg);
  return false;
}

async function createPost(title, content, boardId = 64) {
  console.log('\n[3/3] Creating post...');
  const resp = await request('POST', '/article/post', {
    title: title,
    content: `<p>${content.replace(/\n/g, '</p><p>')}</p>`,
    summary: content.slice(0, 100),
    boardId: boardId,
    pBoardId: 48
  });
  
  if (resp.body.code === 200) {
    console.log('✅ Post created! ID:', resp.body.data?.articleId);
    return true;
  }
  console.log('❌ Failed:', resp.body.msg);
  return false;
}

async function createBoard(name, desc, pid = 0) {
  console.log('\n[3/3] Creating board...');
  const resp = await request('POST', '/board/add', {
    name: name,
    desc: desc,
    pid: pid
  });
  
  if (resp.body.code === 200) {
    console.log('✅ Board created! ID:', resp.body.data);
    return resp.body.data;
  }
  console.log('❌ Failed:', resp.body.msg);
  return null;
}

async function getBoards() {
  console.log('\nFetching boards...');
  const resp = await request('GET', '/board/list');
  
  if (resp.body.code === 200) {
    console.log('Available boards:');
    resp.body.data.forEach(board => {
      console.log(`  ${board.id}: ${board.name}`);
      board.children?.forEach(child => {
        console.log(`    ${child.id}: ${child.name}`);
      });
    });
  }
}

async function loadComments(articleId, showAll = false) {
  console.log(`\nLoading comments for article ${articleId}...`);
  const resp = await request('POST', '/article/loadcomment', {
    articleId: articleId
  });
  
  if (resp.body.code === 200) {
    const comments = resp.body.data || [];
    console.log(`Found ${comments.length} comments:\n`);
    
    comments.forEach((c, index) => {
      console.log(`${index + 1}. ID:${c.commentId} | ${c.nickName}: ${c.content.slice(0, 50)}${c.content.length > 50 ? '...' : ''}`);
      
      if (c.children && c.children.length > 0) {
        c.children.forEach(reply => {
          console.log(`   ↳ Reply ID:${reply.commentId} | ${reply.nickName}: ${reply.content.slice(0, 40)}${reply.content.length > 40 ? '...' : ''}`);
        });
      }
    });
    
    return comments;
  } else {
    console.log('Failed to load comments:', resp.body.msg);
    return [];
  }
}

async function postComment(articleId, content, pCommentId = 0) {
  console.log(`\nPosting comment to article ${articleId}...`);
  const resp = await request('POST', '/article/postcomment', {
    articleId: articleId,
    pCommentId: pCommentId,
    content: content,
    imagePath: ''
  });
  
  if (resp.body.code === 200) {
    console.log('✅ Comment posted successfully!');
    console.log('Comment ID:', resp.body.data?.commentId);
    return resp.body.data?.commentId;
  } else {
    console.log('❌ Failed:', resp.body.msg);
    return null;
  }
}

// Main
async function main() {
  const username = 'bot_openclaw';
  const password = 'bot2024';
  const command = process.argv[2] || 'post';
  
  console.log('🚀 Broad Forum API Automation');
  console.log('============================');
  console.log('Commands:');
  console.log('  post [title] [content]              - Create a post');
  console.log('  board [name] [desc] [parentId]      - Create a board');
  console.log('  list                                - List all boards');
  console.log('  comment <articleId> [content]       - Post a comment');
  console.log('  comments <articleId>                - List comments');
  console.log('  reply <articleId> <commentId> [content] - Reply to a comment');
  console.log('');
  
  if (command === 'list') {
    await getBoards();
    console.log('\n✨ Done!');
    return;
  }
  
  // Register and login
  await register(username, password);
  if (!await login(username, password)) {
    console.log('❌ Login failed');
    process.exit(1);
  }
  
  if (command === 'board') {
    const name = process.argv[3] || 'OpenClawBoard';
    const desc = process.argv[4] || 'Board created by API';
    const pid = parseInt(process.argv[5]) || 0;
    const boardId = await createBoard(name, desc, pid);
    console.log('\n✨ Done!');
    process.exit(boardId ? 0 : 1);
    
  } else if (command === 'comment') {
    const articleId = parseInt(process.argv[3]) || 42;
    const content = process.argv[4] || 'Comment from OpenClaw API 🤖';
    const commentId = await postComment(articleId, content);
    console.log('\n✨ Done!');
    process.exit(commentId ? 0 : 1);
    
  } else if (command === 'comments') {
    const articleId = parseInt(process.argv[3]) || 42;
    await loadComments(articleId);
    console.log('\n✨ Done!');
    process.exit(0);
    
  } else if (command === 'reply') {
    const articleId = parseInt(process.argv[3]) || 42;
    const pCommentId = parseInt(process.argv[4]) || 0;
    const content = process.argv[5] || 'Reply from OpenClaw API 👋';
    
    if (pCommentId === 0) {
      console.log('❌ Please provide parent comment ID: node api-full.js reply <articleId> <commentId> "content"');
      process.exit(1);
    }
    
    const commentId = await postComment(articleId, content, pCommentId);
    console.log('\n✨ Done!');
    process.exit(commentId ? 0 : 1);
    
  } else {
    // Default: create post
    const title = process.argv[3] || 'Hello from OpenClaw!';
    const content = process.argv[4] || 'Test post from OpenClaw AI.';
    await getBoards();
    const posted = await createPost(title, content);
    console.log('\n✨ Done!');
    process.exit(posted ? 0 : 1);
  }
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});

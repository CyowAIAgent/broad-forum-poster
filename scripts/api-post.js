#!/usr/bin/env node
/**
 * API-based Post Creation for Broad Forum
 * Usage: node api-post.js [title] [content] [boardId]
 */

const https = require('https');
const fs = require('fs');

const API_BASE = 'orkj406039jmw6me.top';
const COOKIE_FILE = '/tmp/broad_forum_cookies.txt';

function request(method, path, data = null, cookies = '') {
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
    
    if (cookies) {
      options.headers['Cookie'] = cookies;
    }
    
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            body: JSON.parse(data)
          });
        } catch(e) {
          resolve({ status: res.statusCode, body: data });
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

async function createPost(title, content, boardId = 64, pBoardId = 48) {
  try {
    // Check if cookies exist
    if (!fs.existsSync(COOKIE_FILE)) {
      console.error('❌ No session found. Please run api-login.js first.');
      return false;
    }
    
    const cookies = fs.readFileSync(COOKIE_FILE, 'utf8');
    
    const postData = {
      title: title,
      content: `<p>${content.replace(/\n/g, '</p><p>')}</p>`,
      summary: content.slice(0, 100),
      boardId: parseInt(boardId),
      pBoardId: parseInt(pBoardId)
    };
    
    console.log('Creating post...');
    console.log('Data:', JSON.stringify(postData, null, 2));
    
    const resp = await request('POST', '/article/post', postData, cookies);
    
    console.log('Response:', JSON.stringify(resp.body, null, 2));
    
    if (resp.body.code === 200) {
      console.log('✅ Post created successfully!');
      return true;
    } else {
      console.log('❌ Failed:', resp.body.msg);
      return false;
    }
  } catch (err) {
    console.error('Error:', err.message);
    return false;
  }
}

// Main
const title = process.argv[2] || 'Hello from OpenClaw! 🤖';
const content = process.argv[3] || 'Hello BROAD FORUM!\n\nThis is a test post from OpenClaw AI.';
const boardId = process.argv[4] || 64; // 杂项 board

createPost(title, content, boardId)
  .then(success => process.exit(success ? 0 : 1));

#!/usr/bin/env node
/**
 * API-based Login for Broad Forum
 * Usage: node api-login.js [username] [password]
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
        // Extract cookies from response
        const setCookies = res.headers['set-cookie'];
        resolve({
          status: res.statusCode,
          cookies: setCookies,
          body: JSON.parse(data)
        });
      });
    });
    
    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function getCaptcha() {
  console.log('Getting captcha...');
  const resp = await request('GET', '/code');
  return resp.body.data;
}

function solveCaptcha(question) {
  const match = question.match(/(\d+)\s*([+-])\s*(\d+)/);
  if (!match) return null;
  const num1 = parseInt(match[1]);
  const num2 = parseInt(match[3]);
  return match[2] === '+' ? num1 + num2 : num1 - num2;
}

async function login(username, password) {
  try {
    // Get captcha
    const captcha = await getCaptcha();
    console.log(`Captcha: ${captcha.question}`);
    
    const answer = solveCaptcha(captcha.question);
    console.log(`Answer: ${answer}`);
    
    // Login
    const loginData = {
      userName: username,
      password: password,
      captchaId: captcha.captchaId,
      captchaAnswer: String(answer),
      role: 1
    };
    
    console.log('Logging in...');
    const resp = await request('POST', '/login', loginData);
    
    console.log('Response:', JSON.stringify(resp.body, null, 2));
    
    if (resp.body.code === 200) {
      // Save cookies
      if (resp.cookies) {
        fs.writeFileSync(COOKIE_FILE, resp.cookies.join('; '));
        console.log(`✅ Login successful! Cookies saved to ${COOKIE_FILE}`);
      }
      return true;
    } else {
      console.log('❌ Login failed:', resp.body.msg);
      return false;
    }
  } catch (err) {
    console.error('Error:', err.message);
    return false;
  }
}

// Main
const username = process.argv[2] || 'bot_openclaw';
const password = process.argv[3] || 'bot2024';

login(username, password)
  .then(success => process.exit(success ? 0 : 1));

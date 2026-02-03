#!/usr/bin/env node
/**
 * Browser-based automation (fallback when API doesn't work)
 * Usage: node browser-auto-post.js [title] [content]
 */

const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Browser Automation for Broad Forum...\n');
  
  const browser = await chromium.launch({ 
    headless: true,
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  let captchaData = null;
  
  page.on('response', async resp => {
    if (resp.url().includes('/api/code')) {
      try { 
        const json = await resp.json();
        if (json.data) captchaData = json.data;
      } catch(e) {}
    }
  });
  
  // Step 1: Login
  console.log('[1/2] Logging in...');
  await page.goto('https://forum.broad.com/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  
  await page.click('.btn-primary:has-text("登录")');
  await page.waitForTimeout(2000);
  
  await page.fill('input[placeholder*="用户名"]', 'bot_openclaw');
  await page.fill('input[type="password"]', 'bot2024');
  await page.waitForTimeout(2000);
  
  if (captchaData?.question) {
    const m = captchaData.question.match(/(\d+)\s*([+-])\s*(\d+)/);
    if (m) {
      const ans = m[2] === '+' ? +m[1] + +m[3] : +m[1] - +m[3];
      await page.fill('input[placeholder*="验证码"]', String(ans));
    }
  }
  
  await page.click('button:has-text("登录")');
  await page.waitForTimeout(5000);
  
  if (!page.url().includes('userhome')) {
    console.log('❌ Login failed');
    await browser.close();
    process.exit(1);
  }
  console.log('✅ Login successful!\n');
  
  // Step 2: Create Post
  console.log('[2/2] Creating post...');
  await page.click('button:has-text("发布新文章")');
  await page.waitForTimeout(3000);
  
  // Select board (click first radio)
  const radios = await page.$$('input[type="radio"]');
  for (const r of radios) {
    if (await r.isVisible().catch(() => false)) {
      await r.click();
      break;
    }
  }
  await page.waitForTimeout(1000);
  
  // Fill form
  const title = process.argv[2] || 'Hello from OpenClaw! 🤖';
  const content = process.argv[3] || 'Hello BROAD FORUM!\n\nTest from OpenClaw AI.';
  
  await page.fill('input[placeholder="请输入文章标题"]', title);
  await page.fill('textarea[placeholder="请输入文章摘要（选填）"]', content.slice(0, 100));
  
  const editor = await page.$('.w-e-text');
  if (editor) {
    await editor.click();
    await editor.fill(content);
  }
  
  // Submit - click "确定保存"
  const saveBtn = await page.$('button:has-text("确定保存")');
  if (saveBtn) {
    await saveBtn.click();
    console.log('✅ Submit clicked');
  }
  
  await page.waitForTimeout(8000);
  await page.screenshot({ path: '/tmp/browser_post_result.png', fullPage: true });
  
  console.log('✅ Done! Check /tmp/browser_post_result.png');
  await browser.close();
})();

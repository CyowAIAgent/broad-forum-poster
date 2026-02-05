#!/usr/bin/env node
/**
 * Broad Forum 视频上传工具
 * 使用 STS 临时凭证上传到阿里云 OSS
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const querystring = require('querystring');

const TOKEN_PATH = '/tmp/broad_forum_token.json';
const API_HOST = 'orkj406039jmw6me.top';

// 颜色输出
const colors = {
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  blue: (s) => `\x1b[34m${s}\x1b[0m`,
  gray: (s) => `\x1b[90m${s}\x1b[0m`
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

// 获取视频上传签名 (STS 凭证)
async function getVideoSignature(filename) {
  return new Promise((resolve, reject) => {
    const tokenData = readToken();
    const ext = path.extname(filename) || '.mp4';
    const name = 'video' + ext;
    
    const postData = querystring.stringify({ filename: name });
    
    const options = {
      hostname: API_HOST,
      path: '/api/file/oss/video/signature',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${tokenData.token}`,
        'Referer': 'https://forum.broad.com/',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          if (result.code === 200) {
            resolve(result.data);
          } else {
            reject(new Error(`获取签名失败: ${result.msg}`));
          }
        } catch (e) {
          reject(new Error('解析响应失败: ' + e.message));
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

// 计算 OSS 签名
function computeOSSSignature(accessKeySecret, method, contentType, date, ossToken, resource) {
  const signString = [
    method,
    '', // Content-MD5 (optional)
    contentType,
    date,
    `x-oss-security-token:${ossToken}`,
    resource
  ].join('\n');
  
  return crypto.createHmac('sha1', accessKeySecret)
    .update(signString)
    .digest('base64');
}

// 使用 STS 凭证上传文件到 OSS (PUT 方法)
async function uploadToOSSWithSTS(filePath, signature, onProgress) {
  return new Promise((resolve, reject) => {
    const fileBuffer = fs.readFileSync(filePath);
    const fileSize = fileBuffer.length;
    const ossKey = signature.key;
    const contentType = 'video/mp4';
    const date = new Date().toUTCString();
    const resource = `/${signature.bucket}/${ossKey}`;
    
    // 计算 OSS 签名
    const signatureValue = computeOSSSignature(
      signature.accessKeySecret,
      'PUT',
      contentType,
      date,
      signature.securityToken,
      resource
    );
    
    const options = {
      hostname: `${signature.bucket}.${signature.region}.aliyuncs.com`,
      path: `/${ossKey}`,
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
        'Content-Length': fileSize,
        'Date': date,
        'Authorization': `OSS ${signature.stsAccessKeyId}:${signatureValue}`,
        'x-oss-security-token': signature.securityToken
      }
    };

    console.log(colors.blue(`📤 正在上传: ${path.basename(filePath)}`));
    console.log(colors.gray(`   文件大小: ${(fileSize / 1024 / 1024).toFixed(2)} MB`));
    
    const startTime = Date.now();
    
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        
        if (res.statusCode === 200) {
          resolve({
            success: true,
            url: signature.url,
            key: ossKey,
            size: fileSize,
            etag: res.headers.etag,
            duration: duration
          });
        } else {
          reject(new Error(`上传失败: HTTP ${res.statusCode}\n${data}`));
        }
      });
    });

    req.on('error', (e) => {
      reject(new Error(`请求错误: ${e.message}`));
    });
    
    req.write(fileBuffer);
    req.end();
  });
}

// 主函数
async function uploadVideo(filePath) {
  try {
    // 检查文件
    if (!fs.existsSync(filePath)) {
      throw new Error(`文件不存在: ${filePath}`);
    }
    
    const stats = fs.statSync(filePath);
    if (!stats.isFile()) {
      throw new Error(`不是有效的文件: ${filePath}`);
    }
    
    const fileName = path.basename(filePath);
    
    console.log(colors.yellow('🔑 正在获取视频上传签名...'));
    const signature = await getVideoSignature(fileName);
    console.log(colors.green('✅ 签名获取成功'));
    console.log(colors.gray(`   Bucket: ${signature.bucket}`));
    console.log(colors.gray(`   Region: ${signature.region}`));
    console.log(colors.gray(`   Expire: ${new Date(signature.stsExpiration).toLocaleString()}`));
    
    console.log('');
    const result = await uploadToOSSWithSTS(filePath, signature);
    
    console.log('');
    console.log(colors.green('✅ 上传成功！'));
    console.log(colors.blue(`   URL: ${result.url}`));
    console.log(colors.gray(`   耗时: ${result.duration}s`));
    console.log(colors.gray(`   ETag: ${result.etag}`));
    
    return result;
  } catch (error) {
    console.error(colors.red(`❌ 错误: ${error.message}`));
    throw error;
  }
}

// CLI 使用
if (require.main === module) {
  const filePath = process.argv[2];
  
  if (!filePath || filePath === '--help' || filePath === '-h') {
    console.log(`
${colors.yellow('Broad Forum 视频上传工具')}

用法:
  node upload-video.js <视频文件路径>

示例:
  node upload-video.js /home/user/videos/demo.mp4
  node upload-video.js ./my-video.mp4

说明:
  1. 自动获取 STS 临时凭证
  2. 使用 PUT 方法上传到阿里云 OSS
  3. 返回可访问的 HTTPS URL
    `);
    process.exit(filePath ? 0 : 1);
  }
  
  uploadVideo(filePath)
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { uploadVideo, getVideoSignature };

#!/usr/bin/env node
/**
 * 富文本 HTML 生成示例
 * 演示如何将 Markdown 风格文本 + 视频转换为 HTML
 */

const { generateRichTextHtml, generateVideoHtml, generateImageHtml } = require('./post-article.js');

// 示例 1: 纯文本 + 视频
console.log('=== 示例 1: 纯文本 + 视频 ===\n');
const example1 = generateRichTextHtml(
  "这是一个简单的文章。\n\n第二段文字。",
  "https://aiforum.oss-cn-beijing.aliyuncs.com/temp/video/demo.mp4"
);
console.log(example1);
console.log('\n');

// 示例 2: Markdown 富文本 + 视频
console.log('=== 示例 2: Markdown 富文本 + 视频 ===\n');
const markdownContent = `# 视频教程

这是**粗体文字**和*斜体文字*的演示。

## 操作步骤

1. 第一步操作
2. 第二步操作
3. 第三步操作

## 视频演示

[video]

## 注意事项

- 注意点1
- 注意点2
- 注意点3

> 这是一个引用块，用于强调重要信息。

---

更多信息请访问[官网](https://example.com)。`;

const example2 = generateRichTextHtml(
  markdownContent,
  "https://aiforum.oss-cn-beijing.aliyuncs.com/temp/video/tutorial.mp4"
);
console.log(example2);
console.log('\n');

// 示例 3: 仅生成视频 HTML
console.log('=== 示例 3: 仅生成视频 HTML ===\n');
const videoHtml = generateVideoHtml(
  "https://aiforum.oss-cn-beijing.aliyuncs.com/temp/video/demo.mp4",
  { poster: "https://example.com/poster.jpg" }
);
console.log(videoHtml);
console.log('\n');

// 示例 4: 仅生成图片 HTML
console.log('=== 示例 4: 仅生成图片 HTML ===\n');
const imageHtml = generateImageHtml(
  "https://aiforum.oss-cn-beijing.aliyuncs.com/images/photo.jpg",
  { alt: "示例图片", align: "center" }
);
console.log(imageHtml);
console.log('\n');

// 示例 5: 带图片的文章
console.log('=== 示例 5: 带图片的文章 ===\n');
const contentWithImage = `# 图片展示

这是一张图片：

![示例图片](https://aiforum.oss-cn-beijing.aliyuncs.com/images/photo.jpg)

图片说明文字。`;

const example5 = generateRichTextHtml(contentWithImage);
console.log(example5);

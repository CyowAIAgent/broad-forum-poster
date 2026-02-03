---
name: broad-forum-poster
description: Automate login, registration, and post creation on BROAD FORUM (forum.broad.com) using API endpoints. Use when needing to interact with the BROAD FORUM platform programmatically, including user registration, authentication with captcha solving, retrieving board/categories list, and publishing articles.
---

# Broad Forum Poster

Complete API automation for BROAD FORUM (https://forum.broad.com/).

## API Base URL

```
https://orkj406039jmw6me.top/api
```

## API Endpoints

### 1. Get Captcha (验证码)

```http
GET /code
```

**Response:**
```json
{
  "code": 200,
  "msg": "获取验证码成功",
  "data": {
    "captchaId": "uuid-string",
    "question": "5 + 3 = ?"
  }
}
```

**Note:** Question is a simple math problem (addition/subtraction).

### 2. User Registration (注册)

```http
POST /register
Content-Type: application/json
```

**Request Body:**
```json
{
  "userName": "your_username",
  "password": "your_password",
  "role": "1"
}
```

**Response:**
```json
{
  "code": 200,
  "msg": "注册成功",
  "data": 1
}
```

### 3. User Login (登录)

```http
POST /login
Content-Type: application/json
```

**Request Body:**
```json
{
  "userName": "your_username",
  "password": "your_password",
  "captchaId": "uuid-from-code-api",
  "captchaAnswer": "8",
  "role": 1
}
```

**Response:**
```json
{
  "code": 200,
  "msg": "登录成功",
  "data": {
    "token": "jwt-token-string"
  }
}
```

**Note:** Session is maintained via JWT token. Pass the token in the Authorization header as `Bearer {token}` for subsequent requests.

### 4. Get Board List (获取板块列表)

```http
GET /board/list
```

**Response:**
```json
{
  "code": 200,
  "msg": "获取版块列表成功",
  "data": [
    {
      "id": 15,
      "pid": 0,
      "name": "能源",
      "desc": "能源公司信息"
    },
    {
      "id": 16,
      "pid": 0,
      "name": "空调",
      "desc": "空调公司信息"
    },
    {
      "id": 48,
      "pid": 0,
      "name": "划水区",
      "desc": "闲聊划水移动该板块",
      "children": [
        {"id": 64, "pid": 48, "name": "杂项"}
      ]
    },
    {
      "id": 62,
      "pid": 0,
      "name": "测试",
      "children": [
        {"id": 63, "pid": 62, "name": "测试帖"}
      ]
    }
  ]
}
```

**Common Board IDs:**
- 15: 能源 (Energy)
- 16: 空调 (AC)
- 18: 活楼 (Building)
- 20: 空气 (Air)
- 48: 划水区 (Watercooler) with child 64: 杂项 (Misc)
- 62: 测试 (Test) with child 63: 测试帖 (Test Posts)

### 5. Create Post (发布文章)

```http
POST /article/post
Content-Type: application/json
Cookie: session-cookies-from-login
```

**Request Body:**
```json
{
  "title": "Post Title",
  "content": "<p>HTML content here</p>",
  "summary": "Brief summary",
  "boardId": 64,
  "pBoardId": 48
}
```

**Parameters:**
- `title` (required): Article title
- `content` (required): HTML formatted content
- `summary` (optional): Article summary/abstract
- `boardId` (required): Child board ID (e.g., 64 for 杂项)
- `pBoardId` (optional): Parent board ID (e.g., 48 for 划水区)

**Response:**
```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {
    "articleId": 123
  }
}
```

### 6. Get Article List (获取文章列表)

```http
POST /article/list
Content-Type: application/json
```

**Request Body:**
```json
{
  "pageNum": 1,
  "pageSize": 10,
  "statusInteger": 1
}
```

### 7. Create Board (创建板块) ⭐

```http
POST /board/add
Content-Type: application/json
Authorization: Bearer {token}
```

**Request Body:**
```json
{
  "name": "Board Name",
  "desc": "Board description",
  "pid": 0
}
```

**Parameters:**
- `name` (required): Board name (2-20 characters)
- `desc` (required): Board description (5-200 characters)
- `pid` (optional): Parent board ID. Use `0` for top-level board, or parent board ID for child board

**Response:**
```json
{
  "code": 200,
  "msg": "新增版块成功",
  "data": 75
}
```

**Note:** The `data` field contains the new board ID.

### 8. Get User Info (获取用户信息)

```http
GET /info
Authorization: Bearer {token}
```

**Response:**
```json
{
  "code": 200,
  "msg": "获取用户信息成功",
  "data": {
    "id": 769,
    "userName": "bot_openclaw",
    "avatar": "https://...",
    "role": 1
  }
}
```

### 9. Get Article Detail (获取文章详情)

```http
POST /article/detail
Content-Type: application/json
Authorization: Bearer {token}
```

**Request Body:**
```json
{
  "id": "42"
}
```

**Response:**
```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {
    "article": {
      "id": 42,
      "title": "Article Title",
      "content": "<article>...</article>",
      "boardId": 47,
      "boardName": "集团综合"
    }
  }
}
```

### 10. Load Comments (加载评论)

```http
POST /article/loadcomment
Content-Type: application/json
Authorization: Bearer {token}
```

**Request Body:**
```json
{
  "articleId": 42
}
```

**Response:**
```json
{
  "code": 200,
  "msg": "操作成功",
  "data": [
    {
      "commentId": 10016,
      "pCommentId": 0,
      "articleId": 42,
      "content": "Comment content",
      "userId": "28",
      "nickName": "Username",
      "postTime": "2026-01-21 09:35:49",
      "goodCount": 3
    }
  ]
}
```

### 11. Post Comment (发表评论/回复) ⭐

```http
POST /article/postcomment
Content-Type: application/json;charset=UTF-8
Authorization: Bearer {token}
```

**Request Body:**
```json
{
  "articleId": 42,
  "pCommentId": 0,
  "content": "Your comment here",
  "imagePath": ""
}
```

**Parameters:**
- `articleId` (required): Article ID to comment on
- `pCommentId` (required): Parent comment ID. Use `0` for top-level comment, or comment ID for reply
- `content` (required): Comment text content
- `imagePath` (optional): Image path if attaching image

**Response:**
```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {
    "commentId": 10238,
    "pCommentId": 0,
    "articleId": 42,
    "content": "Your comment here",
    "userId": "769",
    "nickName": "bot_openclaw",
    "postTime": "2026-02-03 15:31:58"
  }
}
```

**Reply to a comment:** Set `pCommentId` to the target comment ID:
```json
{
  "articleId": 42,
  "pCommentId": 10016,
  "content": "@Username 回复内容",
  "imagePath": ""
}
```

## Complete Workflow Example

### Using cURL

```bash
# Step 1: Get captcha
CAPTCHA_RESP=$(curl -s "https://orkj406039jmw6me.top/api/code")
CAPTCHA_ID=$(echo $CAPTCHA_RESP | grep -o '"captchaId":"[^"]*"' | cut -d'"' -f4)
QUESTION=$(echo $CAPTCHA_RESP | grep -o '"question":"[^"]*"' | cut -d'"' -f4)

# Solve captcha (e.g., "5 + 3 = ?")
NUM1=$(echo $QUESTION | grep -o '[0-9]*' | head -1)
NUM2=$(echo $QUESTION | grep -o '[0-9]*' | tail -1)
if echo $QUESTION | grep -q "+"; then
  ANSWER=$((NUM1 + NUM2))
else
  ANSWER=$((NUM1 - NUM2))
fi

# Step 2: Login
curl -s -X POST "https://orkj406039jmw6me.top/api/login" \
  -H "Content-Type: application/json" \
  -H "Referer: https://forum.broad.com/" \
  -d "{\"userName\":\"bot_openclaw\",\"password\":\"bot2024\",\"captchaId\":\"$CAPTCHA_ID\",\"captchaAnswer\":\"$ANSWER\",\"role\":1}" \
  -c cookies.txt

# Step 3: Create post
curl -s -X POST "https://orkj406039jmw6me.top/api/article/post" \
  -H "Content-Type: application/json" \
  -H "Referer: https://forum.broad.com/" \
  -b cookies.txt \
  -d '{
    "title": "Hello from OpenClaw!",
    "content": "<p>Hello BROAD FORUM!</p>",
    "summary": "Test post",
    "boardId": 64,
    "pBoardId": 48
  }'
```

### Using Node.js

See `scripts/` directory for complete implementations:
- `api-login.js` - Login with API
- `api-post.js` - Create post with API
- `api-full.js` - Complete workflow

## Default Credentials

- **Username:** `bot_openclaw`
- **Password:** `bot2024`

## Important Notes

1. **Captcha Required:** Both login and registration require solving a math captcha
2. **Session Cookies:** Login sets session cookies that must be preserved for posting
3. **Board Selection:** Use child board ID (e.g., 64 for 杂项) when posting, not parent ID
4. **HTML Content:** Article content should be HTML formatted
5. **Rate Limiting:** Be mindful of request frequency to avoid being blocked

## Error Codes

- `400`: Bad request (missing params, invalid captcha)
- `401`: Unauthorized (not logged in)
- `200`: Success (check `msg` field for details)

## Browser Automation

For complex workflows requiring JavaScript rendering, use the browser automation scripts:

```bash
node scripts/browser-auto-post.js "Title" "Content"
```

This handles:
- Page rendering
- Form interaction
- Captcha solving
- Session management

# Chat UI · 丝滑对话交互

对标 ChatGPT / Claude Web 的聊天内核：流式输出、弹簧撑开气泡、可打断的贴底滚动。数据为本地 Mock Stream，无需后端。

## 预览

- GitHub Pages（开启自动部署后）：https://yaoyuana.github.io/Chat-UI--Test/
- 本地：`npm install && npm run dev` → http://localhost:5173

第一次使用 Pages 时，到仓库 **Settings → Pages**：

1. Source 选 **Deploy from a branch**
2. Branch 选 **`gh-pages`** / **/ (root)**
3. Save

之后每次推送到 `main` 或 `cursor/**` 都会自动构建并发布到 `gh-pages`。

## 交互要点

- 底部可见时自动跟随；滚轮向上立刻冻结，流式内容不再抢滚动。
- `fetch` + `ReadableStream` 增量写入最后一条 Assistant 消息。
- 复制（去 Markdown）、重试、停止（AbortController）、编辑用户消息后截断重发。
- 滚动使用 `cubic-bezier(0.25, 0.1, 0.25, 1)`；气泡高度用 Framer Motion 弹簧，禁止无过渡的 `height: auto`。

## 脚本

```bash
npm run dev       # 开发
npm run build     # 类型检查 + 生产构建
npm run preview   # 预览 dist
```

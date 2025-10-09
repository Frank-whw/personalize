# PersonaGen 项目说明（PDF 解析与总结能力）

该项目基于 Next.js 14 + TypeScript + App Router，并新增了如下能力：

- 前端：PDF 转图片（基于 `pdfjs-dist`），上传到 Supabase Storage。
- 后端：使用 Next.js Server Actions 实现：
  - `parsePdfAction`：解析PDF文档，提取文本和元数据
  - `analyzeImageAction`：使用 DeepSeek 模型解析图片为 Markdown
  - `mergeSummariesAction`：合并各页 Markdown
  - `generateSummaryAction`：使用 DeepSeek 对合并内容进行结构化总结
  - `generateContentAction`：生成个性化内容
- 数据库存储：将每页解析结果写入 `pages` 表，文档状态写入 `documents` 表。

## 环境变量

在项目根目录的 `next/.env.local` 中配置以下变量：

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `DEEPSEEK_API_KEY`（DeepSeek 密钥）

## Supabase Storage

- 请创建公开的 bucket：`doc-pages`。
- 前端会将每个 PDF 页渲染出的 PNG 上传至该 bucket，路径格式：`<documentId>/page-<n>.png`。

## 使用流程（上传页）

1. 选择并上传 PDF。
2. 前端将 PDF 转为图片并上传至 `doc-pages`，实时更新进度。
3. 后端逐页解析为 Markdown，结果写入 `pages` 表。
4. 将所有页的 Markdown 合并，并调用 `/api/summary` 生成结构化总结（保存为 `page_number=0` 的记录）。
5. 文档状态更新为 `completed`，跳转到人设页面继续后续流程。

## 参考与适配

- Ark API 文档与模型：`doubao-seed-1-6-250615`
- PDF 转图片参考：`pdfjs-dist` 与项目 `pdf2image`
- DeepSeek Provider：`@ai-sdk/deepseek`（配合 `ai` 包的 `generateText`）
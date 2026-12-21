# English Learns

[打开英语学习站](https://dericklau3.github.io/english-learns/)

站点用 Astro 和 TypeScript 生成静态 HTML。学习资料在构建时写入各页，搜索、语音朗读和复制提示词在浏览器中运行。无需数据库、服务器进程或 API 密钥。

## 更新学习资料

在 `src/data/` 中编辑对应的 JSON 文件，页面会自动生成。也可以在 GitHub 网页上直接修改这些文件，提交到 `main` 后会自动验证并发布。

| 文件 | 用途 |
| --- | --- |
| [resources.json](src/data/resources.json) | 首页入口、图标和建议学习时长 |
| [vocabulary.json](src/data/vocabulary.json) | 生活场景、单词、中英文例句 |
| [words.json](src/data/words.json) | 旧版 `words.html` 的补充词汇 |
| [grammar.json](src/data/grammar.json) | 教程、语法卡片和写作主题，两个页面共享主题顺序 |
| [listening.json](src/data/listening.json) | VOA 两级课程、复习和补充资源 |
| [speaking.json](src/data/speaking.json) | 口语练习的分类、场景和提示词 |
| [reading.json](src/data/reading.json) | 主教材和补充阅读链接 |

例如，向一个场景的 `words` 数组追加下面的词条即可添加单词。页面会自动生成词典链接、朗读按钮和中英文例句。

```json
{
  "word": "notebook",
  "gloss": "笔记本",
  "examples": [
    { "en": "I keep a notebook in my bag.", "zh": "我包里放着一本笔记本。" }
  ]
}
```

- 每组的 `id` 是唯一正整数，对应 `vocabulary.html#g1` 等书签。调整排序时保留已使用的编号。每组按场景收录 1–20 个词或短语，无需凑满 10 个。新场景可以复制现有组再修改内容。
- `audioLabel` 影响词典 US 链接的无障碍说明。`listen` 表示可听原声，`lookup` 表示前往词典查找。单词和例句的喇叭都在本页使用浏览器的美式英语语音（`en-US`），具体音色取决于设备。点击单词或「词典」才会打开剑桥词典。
- 写作提示词模板在 [grammar.ts](src/lib/grammar.ts)。修改常用提示词时只需改模板，不必逐个修改主题。
- 页面、布局、复用组件、浏览器交互和样式分别在 `src/pages/`、`src/layouts/`、`src/components/`、`src/scripts/`、`src/styles/`。

## 本地开发

使用 Node.js 26（见 `.nvmrc`）及 npm。在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开终端中显示的地址，站点入口为 [本地首页](http://localhost:4321/english-learns/)。修改内容后运行以下命令检查产物。

```sh
npm test
npm run preview
```

`npm test` 依次执行 Astro 类型检查、静态构建和 [产物测试](tests/pages.test.mjs)。测试覆盖原有页面地址、站点子路径、资源和锚点、CSP、词汇朗读文本、练习与课程数据。外链只检查协议，不请求第三方网站。只生成静态文件时可运行 `npm run build`。

依赖版本由 `package-lock.json` 固定。构建工具 SVGO 的 `css-what` 暂时通过 `overrides` 固定在 8.1.0。后续升级 Astro 和 SVGO 时可复查上游版本，再运行 `npm audit` 和 `npm test`。

## GitHub Pages

仓库的 **Settings → Pages → Source** 选择 **GitHub Actions**。提交到 `main` 会触发 [发布工作流](.github/workflows/pages.yml)。工作流只在测试通过后上传 `dist/` 并部署。拉取请求只构建和测试。可从 [Actions](https://github.com/dericklau3/english-learns/actions/workflows/pages.yml) 查看日志，或选择 `main` 手动重新发布。

[astro.config.mjs](astro.config.mjs) 中的 `site` 和 `base` 对应当前 GitHub Pages 地址。站点使用 `file` 格式保留原来的 `.html` 链接，资源路径包含 `/english-learns/`。更换仓库名或域名时请同时调整配置。构建目录由工作流生成，不需要提交。

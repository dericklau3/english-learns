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
| [pronunciation.json](src/data/pronunciation.json) | 美式发音卡、辨音题、技巧、重音和分段跟读 |
| [speaking.json](src/data/speaking.json) | 口语场景、双语对话、练习词组、独立表达任务和提示词 |
| [reading.json](src/data/reading.json) | 分级原文目录、入门短文、美式听读、英文原著和补充阅读链接 |
| [passages.json](src/data/passages.json) | 原创分级短文、中文对照、重点表达、理解题和复述示范 |

下面是 `words` 数组中已有词条的格式。添加单词时请使用新的书签。页面会自动生成词典链接、朗读按钮和中英文例句。

```json
{
  "anchor": "g108-w7",
  "word": "notebook",
  "gloss": "笔记本",
  "examples": [
    { "en": "Write the new words in your notebook.", "zh": "把新单词写在笔记本上。" }
  ]
}
```

- 每组按使用场景收录单词和短语，数量不限。目录按数组顺序连续编号，分组 `id` 仅用于书签和学习记录。新组使用未使用过的编号，合并时在 [vocabulary.ts](src/scripts/vocabulary.ts) 的 `oldGroups` 保留旧编号跳转。
- 词条的 `anchor` 是固定书签。排序、换组时随词条原样保留。新增词条按 `g组号-w序号` 分配全表未用过的书签，勿按当前显示位置重新编号。
- `audioLabel` 影响词典 US 链接的无障碍说明。`listen` 表示可听原声，`lookup` 表示前往词典查找。单词和例句的喇叭都在本页使用浏览器的美式英语语音（`en-US`），具体音色取决于设备。点击单词或「词典」才会打开剑桥词典。
- 造句与翻译从每个语法主题的主例句和 `lesson.rows` 生成中译英题，从 `lesson.wrong/right/reason` 生成纠错题。情景造句使用 `writing.task`（题目）、`writing.en`（参考句）和 `writing.zh`（中文意思）。
- 口语页按「听示范 → 角色接话 → 独立表达」练习。每个场景提供两轮对话，按对方和自己交替排列，练习词组取自原句。复制给 ChatGPT 的内容仅包含文字提示。
- 发音和口语页使用设备的 en-US 合成语音，真人示范通过外链打开。重音练习的大写部分表示主重音，去掉连字符并转成小写后须匹配词表。跟读录音需要 HTTPS 或 localhost 和麦克风权限，仅在本页暂存，不上传。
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

阅读页的 A1 至 C1 为参考难度。短文的 `id` 同时用于书签和本地进度，调整顺序时请保留。理解题的 `answer` 从 0 开始计数。浏览器只记录每篇最近一次核对结果，重做全对后移出复习列表。

# Plot Intelligence · 个人研究可视化档案

面向大语言模型情节数据、生成与评测研究（Plot Intelligence）的个人实验看板与研究档案，部署于 GitHub Pages：

- 在线地址：https://timing-up.github.io/plot-intelligence/
- 双盲匿名直达参数：https://timing-up.github.io/plot-intelligence/?blind=1

## 日常更新与一键重新部署

每次在本地跑完新实验、更新 `PLAN.md`、`link.md` 或新增评测结果后，只需在 `web/` 目录下执行：

```bash
npm run deploy
```

脚本会自动完成：
1. 从上级研究目录安全同步白名单内的统计结果、实验记录、文献索引与排期进度（自动过滤 `.env`、本地路径和原著正文）；
2. 运行 TypeScript 严格类型检查并编译生产静态包；
3. 自动推送静态产物到 `gh-pages` 分支完成线上刷新。

如需本地预览：

```bash
npm run sync && npm run dev
```

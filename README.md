# 选手生日日历

PEL / LPL / LCK / VCT CN / KPL / IVL / WRL / CFPL / NBPL 选手生日日历，纯静态网页。

## 在线访问

部署完成后地址为：

```
https://<你的 GitHub 用户名>.github.io/<仓库名>/
```

## 部署到 GitHub Pages

1. 新建一个仓库，例如 `player-birthday-calendar`。
2. 把本目录中的所有文件上传到仓库根目录，确保 `index.html`、`players.json`、`assets/`、`_shared/` 和 `.nojekyll` 都在根目录。
3. 进入仓库的 **Settings → Pages**。
4. 在 **Build and deployment** 中选择 **Deploy from a branch**。
5. Branch 选择 `main`，目录选择 `/ (root)`，点击 **Save**。
6. 等待 1–2 分钟，页面会给出访问地址。

> `.nojekyll` 文件不要删除。GitHub Pages 默认用 Jekyll 处理站点，Jekyll 会忽略以下划线开头的 `_shared` 目录；保留 `.nojekyll` 才能正常加载字体。

## 数据更新

页面启动时会请求同目录下的 `players.json`。更新数据时，只需替换仓库根目录的 `players.json`，提交后等待 GitHub Pages 自动发布。

## 目录

```
index.html
players.json
.nojekyll
README.md
assets/
  calendar.js
  players-data.js
_shared/
  fonts/
    CrimsonPro-Bold.ttf
    CrimsonPro-Regular.ttf
    DMMono-Regular.ttf
```

## 说明

页面只读取公开的电竞选手生日资料，不收集用户信息，也没有后端或登录功能。

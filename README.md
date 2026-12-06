# huaian-study-tracker

淮安事业编 · 每日工作台（纯静态单页，无需构建）。

在线地址：<https://othercoding.github.io/huaian-study-tracker/>

## 重新部署

```bash
./deploy.sh "这次改了什么"
```

脚本会依次：刷新 js / css 的版本号（绕过 GitHub Pages 的 10 分钟缓存）→ 提交 → 推送 → 等 Pages 构建完成并提示地址。

## 为什么重新部署不会丢进度

学习进度（打卡、课时、笔记、错题队列等）只保存在**你自己浏览器**的 localStorage 里，不在这个仓库中。部署只替换网站文件，不碰浏览器里的数据——只要网址不变，部署多少次进度都在。

## 进度安全：四层保护

实现在 `store.js`，入口在「计划设置与备份」。

| 保护 | 作用 |
| --- | --- |
| 版本化存储 | 数据带版本号和归属标记（`shangerxue_study_tracker_v3`），旧版数据自动迁移；读不出来的数据会单独留底，不会直接丢 |
| 历史快照 | 每天第一次改动前、导入 / 清空前、被其他设备进度覆盖前自动留存，可一键恢复 |
| 多标签页同步 | 另一个标签页保存后，本页立刻采用最新进度，避免旧页面把新进度覆盖掉 |
| 云端备份（可选） | 绑定 GitHub 账号后，改动自动备份到本仓库的 `study-progress` 分支；换设备、清了浏览器数据都能恢复。两台设备各自有改动时会弹窗让你选，不会悄悄覆盖 |

## 多人使用时怎么保证不串号

1. **浏览器隔离**：进度按网址来源隔离。别人打开这个网址，看到的是他自己的空白进度，互相看不到、也改不了。
2. **归属标记**：每份进度（本地、导出文件、快照、云端文件）都带 `owner`。导入别人的备份会先提示；云端文件不属于当前绑定的账号时直接拒绝采用。
3. **站点所有者校验**：`site-config.js` 声明了这个站点属于哪个 GitHub 账号，云端备份只接受该账号签发的 Token，别人的 Token 一律拒绝。
4. **最小权限**：使用 Fine-grained Token，只授权这一个仓库的 Contents 读写，随时可在 GitHub 吊销。Token 只存在你自己浏览器里，不进入导出文件和云端文件。

换人使用：Fork 仓库，修改 `site-config.js` 里的 `owner` / `repo` / `pagesUrl`，再开启自己仓库的 Pages。

## 开启云端备份

1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → 生成新 Token：Repository access 选 Only select repositories 并勾选本仓库；Permissions 把 Contents 设为 Read and write。
2. 打开工作台 →「计划设置与备份」→ 粘贴 Token →「绑定账号并开启」。

仓库是公开的，备份分支里的进度任何人可见；介意的话，把 `site-config.js` 里的 `repo` 改成一个私有仓库名。

## 从本地版 / 旧地址迁移进度

旧地址里「导出备份 (JSON)」→ 新地址里「导入恢复」。导入前会核对归属并自动留快照。

## 文件说明

- `index.html` / `style.css` / `app.js`：界面与业务逻辑
- `plan-data.js` / `deep-data.js` / `shizheng-data.js`：课程计划、考点、时政数据
- `site-config.js`：站点归属配置
- `store.js`：进度持久化层（存储 / 快照 / 多标签同步 / 云端备份）
- `deploy.sh`：一键重新部署

# 军团档案馆 · Warhammer Collection

《荷鲁斯之乱》第三版的非官方中文速查与建军工具。可以在电脑或手机浏览器里查找单位、查阅关联规则、登记自己拥有的模型、统计收藏分数、为模型添加自己的照片，并导出中文军表。

仓库附带 5 个虚构单位，方便离线试用。演示数据中的数值、编制和规则仅用于测试。公开仓库不含军书、第三方插图或完整规则数据库。

## 试用

下载仓库并解压，直接打开 `index.html`，让 `app.js`、`demo.js` 和 `style.css` 与它保持在同一目录。无需安装前端依赖。

1. 按 `/` 搜索「远灯巡逻队」或 `Beacon Patrol`，点击「加入收藏」登记一队，点击星标可存为常用条目。
2. 打开「我的收藏」，查看队数、模型数和总分，再点「编辑」，将这支 40 分的小队加入当前军队。
3. 增编 2 名队员，添加 1 件测距仪并勾选长距天线。总分应为 65 分。
4. 在「我的军队」中导出纯文本军表。导出文件不含照片。

建军页面只检查部分编制及换装限制。对战前请按所使用的规则核对军表。

## 构建单文件网页

使用 Python 3.9 或更高版本即可，构建脚本只使用标准库。在仓库目录运行以下命令，即可生成演示版 `dist/index.html` 并在本机预览。

```sh
python build.py
python -m http.server 8766 --bind 127.0.0.1 --directory dist
```

打开 [本机预览](http://127.0.0.1:8766/)。按 `Ctrl+C` 停止服务。

收藏、星标、最近浏览和军表存放在浏览器的 localStorage，照片存放在 IndexedDB。建议固定使用同一个浏览器和网址。直接打开文件与通过 HTTP 访问时，浏览器可能分别保存记录。清除站点数据会清除本地记录。

## 使用自己的资料

`demo.js` 展示了单位、武器、特规和编制之间的引用方式。只想尝试替换几条示例时，可以直接编辑该文件。

如已持有与本项目匹配且有权使用的完整本地资料，可指定资料目录构建。

```sh
python build.py --data ../work
```

构建脚本会读取下列文件。请只使用可信数据。完整版界面依赖相应的数据结构、条目顺序和图片编号。

| 文件 | 内容 |
| --- | --- |
| `cards6.json`、`factions4.json` | 单位卡、派系名称 |
| `weapons6.json`、`armoury6.json` | 武器、换装表 |
| `rules6.json`、`traits3.json`、`labels4.json` | 通用规则、军团能力、中英名称 |
| `orgplus6.json` | 编制与槽位 |
| `media/<编号>.webp` | 首页、军团与单位插图，所需编号见 `build.py` |

每次构建都会覆盖 `dist/index.html`。其中包含本次使用的数据和图片。`dist/` 默认由 Git 忽略，请勿公开上传含有未获授权素材的生成文件。

## 其他游戏的查询页

`codex.js` 是一个通用查询页，用来查阅其他游戏的派系、单位、武器和规则，目前不含收藏和建军功能。运行以下命令可以生成首页入口和虚构的演示页，结果放在 `dist/codex/`。

```sh
python build_codex.py
```

如已持有有权使用的本地资料，可以指定数据目录。脚本读取其中的 `40k.json`、`kt.json`、`aos.json` 和 `tow.json`，为每个游戏生成一个单文件网页，并在 `index.html` 汇总入口。数据结构见 `codex-demo.js`。

```sh
python build_codex.py --data ../data --out ../site --hh hh.html --hh-count 554
python build.py --data ../work --portal index.html
```

`--hh` 填写同一目录里荷鲁斯之乱页面的文件名，`--hh-count` 是首页显示的单位数。`build.py` 的 `--portal` 会在荷鲁斯之乱页面的菜单里加上返回首页的链接。生成的网页包含完整数据，请勿公开上传未获授权的内容。

## 浏览器测试

在已有 Node.js、Playwright 和 Chromium 的环境中运行 `node smoke.cjs`。也可在构建演示版后运行 `node smoke.cjs dist/index.html`。如要使用本机安装的 Chrome，请将环境变量 `BROWSER_CHANNEL` 设置为 `chrome`。

运行 `build_codex.py` 后，可以用 `node smoke-codex.cjs` 测试首页入口和通用查询页。

测试覆盖中英文搜索、星标、收藏统计、收藏缺口、增编、换装计分、刷新后的军表、文本导出、桌面及窄屏布局，并检查浏览时是否有意外的网络请求。

## 许可

项目代码与原创演示数据采用 [MIT 许可证](LICENSE)。项目与 Games Workshop 无隶属关系。相关名称、商标和第三方内容的权利属于各自的权利人。

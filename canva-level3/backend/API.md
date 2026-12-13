# Canva 课程项目后端接口

姓名：王乐　学号：24002120206　更新日期：2026-12-13

运行环境 Node.js 24 或更新版本；仅使用 Node 自带的 http、fs、crypto、sqlite 等模块，无需安装 npm 依赖。在项目根目录执行 `npm start`，端口固定8206，不接受PORT覆盖，不自动递增。默认数据库为 `backend/data/wang-canva.sqlite`，首次运行自动执行 schema.sql 和 seed.js。可使用 WANG_DB_PATH 指定隔离测试数据库。

## 响应与身份

所有 API 返回 `{ "code": 0, "message": "ok", "data": {} }`。成功 code=0，失败 code 为 HTTP 错误状态，并给出可显示的 message。创建成功为 HTTP 201，其余成功通常 HTTP 200；400 参数错误、401 未登录、403 权限不足、404 不存在或作品不属于本人、409 冲突、413 请求太大、502 模型上游错误、503 模型服务未配置、504 模型超时。

登录、注册返回 `data={token,user:{id,username,name,role}}`。浏览器请求使用 HttpOnly 会话 Cookie。外部 API 客户端可使用 `Authorization: Bearer token`。token 有效 7 天，服务端仅保存其 SHA-256 摘要。密码使用随机盐和 scrypt 散列。此课堂项目首次本地初始化时，第一个注册账号成为管理员，后续均为普通用户；公开部署前必须先在受控本地环境注册管理员。

列表响应为 `data={items,total,page,size}`，详情、创建、修改为 `data={item}`，删除为 data=null。列表支持 `q` 搜索、`page` 正整数、`size` 1–100（默认20）。模板、素材和作品列表另支持 `category`。分类列表可用 `type=template|asset|all`。

## 首页模板

`GET /api/templates?page=1&size=100&sort=recent&view=card` 需要登录。仅返回已发布模板。最近修改的记录在前，同一时间按后入库的记录优先。卡片视图从 SQLite 选择展示字段，返回 `id`、`title`、`subtitle`、`image`、`alt`、`category` 和 `categoryLabel`。不传 `view=card` 时保留原有列表字段，详情与后台接口不受影响。

请求从 `routes/api.js` 进入 `controllers/catalog.js`，再由 `services/catalog.js` 校验和整理字段，`models/catalog.js` 执行参数化 SQL。

## 接口清单

健康检查会确认 SQLite 可以执行写操作。运行数据库变成只读时，健康检查和受影响的写请求返回 HTTP 503。注册事务同时创建账号和会话，任一步失败时回滚。

|方法|路径|作用和请求字段|权限|
|---|---|---|---|
|GET|/api/health|status: "ok"、service: "canva-level3"|公开|
|POST|/api/auth/register|username 3–32位、password 8–128位、可选name|公开|
|POST|/api/auth/login|username、password|公开|
|POST|/api/admin/login|username、password，验证管理员后建立会话|管理员账号凭据|
|GET|/api/auth/me|返回data.user|登录|
|POST|/api/auth/logout|撤销请求携带的会话并清 Cookie|可连续调用|
|GET|/api/templates、/api/templates/:id|已发布模板列表或详情|登录|
|GET|/api/categories、/api/categories/:id|分类列表或详情|登录|
|GET|/api/assets、/api/assets/:id|素材列表或详情|登录|
|GET/POST|/api/designs|本人作品列表/创建作品|登录|
|GET/PUT/PATCH/DELETE|/api/designs/:id|本人作品读取/修改/删除|拥有者|
|GET/POST|/api/admin/templates|模板后台列表/新增|管理员|
|GET/PUT/PATCH/DELETE|/api/admin/templates/:id|模板读取/修改/删除|管理员|
|GET/POST|/api/admin/categories|分类后台列表/新增|管理员|
|GET/PUT/PATCH/DELETE|/api/admin/categories/:id|分类读取/修改/删除|管理员|
|GET/POST|/api/admin/assets|素材后台列表/新增|管理员|
|GET/PUT/PATCH/DELETE|/api/admin/assets/:id|素材读取/修改/删除|管理员|
|GET|/api/admin/stats、/api/dashboard/stats|数据库users/templates/categories/assets/designs/messages计数|管理员|
|POST|/api/messages|name、email、content（亦接受message）|登录|
|POST|/api/ai/design|prompt 1–2000字、mode=design/material/copy|登录|

模板字段：id、title、subtitle、image、alt、category、categoryLabel、size、status、badge、kicker、summary、guide、use。素材：id、name、category、categoryLabel、image、alt。分类：id、name、description、type。分类仍被模板或素材引用时拒绝删除。模板status=draft不对公共列表及详情显示；公开响应不含status、updated_at等管理字段。模板的 design 字段只提供画布预设所需的 style、accent、ink。后台接口仅向管理员返回管理字段。

作品字段：id、user_id（服务端设置）、title、subtitle、image、category、width、height、canvas_json、created_at、updated_at。width/height 为 1–4096 整数。canvas_json 接受 JSON 对象或有效对象字符串，数据库字符串化，响应解析回对象。图片编号支持1024、photo-1024.jpg及images/photo-1024.jpg；作品的dataURL背景应保留在canvas_json.image，元数据image仅作本地默认封面。作品请求体最多8MB，普通请求最多64KB，覆盖前端5MB图片转base64后的保存。

## 环境和大模型

后端先读取 backend/.env，再读取根目录.env，已存在的系统环境变量优先。仅使用 LLM_API_KEY、LLM_BASE_URL、LLM_MODEL；BASE_URL 是 HTTPS API 基址（可包含 /v1），也允许完整 /chat/completions 地址。三个变量缺少任何一项，AI接口明确返回503，绝不返回伪造模型结果。

配置后，AI接口向服务商真实 POST /chat/completions，设置 system/user 消息、temperature=0.2、stream=false、max_tokens=1500、60秒超时。返回JSON解析并校验文本、尺寸、HEX配色、关键词数组；响应 data={brief,model,usage}。brief字段可含title/headline/subtitle/body/width/height/palette/layout/keywords。未记录任何未真实发生的模型调用；密钥不返回前端。

## 数据与静态资源边界

种子位于backend/seed-data，初始化后含41模板、10素材、10分类；不内置登录用户、密码或token。删除运行数据库后重启会重新建表和种子。表均以wang_开头。SQL值通过参数绑定，资源类型与可写字段由服务端白名单控制。

静态根为frontend，只开放 HTML、本地样式、前台功能脚本、图片及 admin 资源。`js/offline/` 仅限直开模式；seed-data不公开。backend目录、SQLite数据库、.env、.git、server.js均不允许HTTP下载。数据库文件和环境文件不得放入交付压缩包；只交付schema、seed及示例环境配置。


## 登录访问规则（2026-12-09）

除登录页、注册页和后台登录外壳外，前台 HTML 必须登录后访问，匿名请求重定向至登录页。模板图片、展示接口和留言写入请求均验证现有会话。公开入口限登录、注册、后台登录和健康检查，退出可重复调用以清理无效会话。PC 后台通过 `POST /api/admin/login` 验证管理员，普通账号返回 403，原有前台会话仍有效。浏览器页面和同源 API 统一使用 HttpOnly 会话 Cookie，外部 API 客户端仍可使用 Bearer。退出撤销请求中携带的会话并清除 Cookie。项目端口固定为 8206。

# BI 后台与数据门户

基于 `bi-admin-prd.md` 实现的前后端分离版本，支持 MySQL 持久化和 Docker 一键发布。

## 技术栈

- 前端：React 18 + Vite + Nginx
- 后端：Node.js 20 + Express + mysql2
- 数据库：MySQL 8.4
- 发布：Docker Compose

## 一键发布

```powershell
docker compose up -d --build
```

访问地址：

- 前端：http://localhost:8080
- 后端健康检查：http://localhost:3000/api/health
- MySQL：localhost:3306

首次启动时，后端会自动创建表结构并写入示例数据。数据保存在 Docker volume `mysql_data` 中。

## 默认用户

页面右上角可切换用户，用于体验不同角色权限。

- 平台管理员：拥有全局后台配置、权限、发布、运营分析能力。
- 电商业务管理员：管理电商业务线报表和菜单。
- 运营用户：维护门户首页、推荐位和运营分析。
- 普通查看用户：访问已授权报表、搜索、收藏、最近访问。
- 无权限用户：用于验证空状态和无权限兜底。

## 本地开发

后端：

```powershell
cd backend
npm install
npm run dev
```

前端：

```powershell
cd frontend
npm install
npm run dev
```

本地开发时前端通过 Vite proxy 访问 `http://localhost:3000/api`。

## 已实现功能

- 后台工作台：报表概览、业务线分布、异常配置、审计摘录。
- 顶部导航管理：新增、编辑、启用、停用、删除、默认导航约束。
- 菜单管理：三级菜单、目录/报表页/外链、父级停用隐藏、删除前子菜单校验。
- 报表管理：新增、编辑、复制、预览、发布、停用、删除引用校验。
- 门户管理：首页分组、推荐位、搜索推荐词、iframe 超时配置。
- 权限管理：角色授权、用户角色分配、导航/菜单/报表/门户分组权限。
- 门户体验：首页、导航切换、菜单访问、搜索、推荐、收藏、常用、最近访问、热门报表。
- 访问治理：报表状态校验、权限校验、URL 异常兜底、站内分享链接、访问日志。
- 运营分析：热门报表、异常访问、访问日志列表。

## 常用命令

```powershell
# 查看组合后的 Docker 配置
docker compose config

# 停止服务
docker compose down

# 停止并清空 MySQL 数据
docker compose down -v

# 前端生产构建检查
cd frontend
npm run build
```

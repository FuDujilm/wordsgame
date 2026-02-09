# 部署指南 (Deployment Guide)

本项目支持多种部署方式。推荐使用 **Docker** 进行私有服务器部署，或使用 **Vercel** 进行托管部署。

## 方式一：Docker 部署 (推荐)

适用于 Linux/Windows 服务器 (VPS, 云服务器)。

### 1. 准备工作
确保服务器已安装 [Docker](https://docs.docker.com/get-docker/) 和 [Docker Compose](https://docs.docker.com/compose/install/)。

### 2. 配置
项目根目录下已包含 `docker-compose.yml` 和 `Dockerfile`。
你可以直接修改 `docker-compose.yml` 中的环境变量：
- `ADMIN_PASSWORD`: 管理员后台密码
- `AUTH_SECRET`: 用于加密 Session 的密钥（建议修改为随机字符串）
- `POSTGRES_PASSWORD`: 数据库密码

### 3. 启动服务
在项目根目录运行：
```bash
docker-compose up -d --build
```
这将构建镜像并启动应用和数据库。

### 4. 初始化数据库
首次启动后，数据库是空的。你需要运行以下命令来创建表结构并导入初始数据：

```bash
# 1. 创建表结构
docker-compose exec app npx prisma db push

# 2. 导入初始数据 (种子数据)
docker-compose exec app npx prisma db seed
```

### 5. 访问
部署完成后，访问 `http://服务器IP:3000` 即可。

---

## 方式二：Vercel 部署 (最简单)

适用于不想管理服务器的用户。

1. 注册 [Vercel](https://vercel.com/) 账号。
2. 安装 Vercel CLI: `npm i -g vercel` 或直接在网页端导入 GitHub 仓库。
3. 在 Vercel 项目设置中，配置环境变量：
   - `DATABASE_URL`: 你的云数据库地址 (推荐使用 Neon 或 Supabase 提供的免费 PostgreSQL)
   - `ADMIN_PASSWORD`: 自定义密码
   - `AUTH_SECRET`: 随机字符串
4. 点击 Deploy 即可。

*注意：Vercel 不提供内置数据库，你需要先在 Neon/Supabase 等平台创建一个 PostgreSQL 数据库，并获取连接字符串填入 Vercel。*

---

## 方式三：传统 Node.js 部署 (PM2)

适用于已安装 Node.js 环境的服务器。

1. **安装依赖**:
   ```bash
   npm install
   ```

2. **构建项目**:
   ```bash
   npm run build
   ```

3. **配置环境**:
   复制 `.env` 文件并修改数据库连接：
   ```bash
   cp .env.example .env
   # 编辑 .env 文件，填入你的 PostgreSQL 连接串
   ```

4. **初始化数据库**:
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

5. **启动服务 (使用 PM2)**:
   ```bash
   npm install -g pm2
   pm2 start npm --name "words-game" -- start
   ```

## 常见问题

**Q: 如何更新代码？**
A: 拉取最新代码后，重新运行 `docker-compose up -d --build`。

**Q: 数据库数据在哪里？**
A: Docker 部署时，数据存储在 `postgres_data` 卷中，重启容器不会丢失数据。

**Q: 端口冲突怎么办？**
A: 修改 `docker-compose.yml` 中的 `ports` 映射，例如 `"8080:3000"`。

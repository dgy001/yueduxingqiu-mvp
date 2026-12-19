# 悦读星球 · Yuedu Xingqiu

A Vue dashboard and a Node.js service for exploring reading logs, class progress and milestones. The local demo starts with an empty SQLite database.

## 在本机运行

使用 Node.js 24，打开两个终端，都从仓库根目录开始。仅用虚构班级和模拟数据体验。

**终端一 · API**

```sh
cd backend
npm ci
npm start
```

首次启动会新建 `backend/data/reading_app.db`。打开 [API 状态页](http://127.0.0.1:3000/) 检查服务。部分平台需要 C++ 编译环境和 Node.js 头文件来编译 SQLite 依赖。

**终端二 · Web**

```sh
cd frontend
npm ci
npm run dev
```

打开 [127.0.0.1:8080](http://127.0.0.1:8080/)。页面、API 和 Socket.IO 保持同一套本机地址。两个终端均可用 Ctrl+C 结束。

## Configuration and checks

The API generates a random session key each time it starts. If sessions must persist, set a unique `JWT_SECRET` in a local `backend/.env` using the [configuration template](backend/.env.example). ISBN lookup requires a separate provider key. Keep student details, local databases and exports out of commits.

Run `npm run build` in [frontend](frontend/) for the production bundle. See the [backend entry point](backend/src/app.js) and [design notes](doc/) for the implementation. This prototype has no production access-control review.

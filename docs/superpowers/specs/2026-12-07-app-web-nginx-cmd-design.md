# App Web Nginx CMD 修复设计

## 意图与目标
修复 CloudMeet App Web v0.0.4 容器因自定义 ENTRYPOINT 丢失 Nginx 默认 CMD、执行后立即以退出码 0 结束的问题，并恢复 yt-149 上的 App Web 服务。

## 范围与约束
- 只修改 Docker 镜像启动命令相关内容；显式设置 `CMD ["nginx", "-g", "daemon off;"]`。
- 先验证，再通过现有 App Web 发布工作流发布包含镜像的新版本，之后仅升级 yt-149 上 Compose service `cloudmeet-app-web`。
- 不修改静态归档、其他服务、`.env`、密钥或持久数据。
- 成功标准：镜像配置包含正确的 ENTRYPOINT/CMD；容器保持运行；`/healthz` 返回成功且 `/cm/` 可访问。

## 考虑的方案
1. **在 Dockerfile 中显式恢复基础镜像 CMD（推荐）**：保持自定义脚本只负责运行时配置，再由 Nginx 前台进程作为容器主进程；职责清楚且改动最小。
2. 在入口脚本中给空参数补默认值：可防空参数，但将 Nginx 启动策略藏进脚本，并掩盖 Dockerfile 丢失 CMD 的问题，不采用。

## 实现调用
采用方案 1。在最终 Nginx 阶段显式声明 CMD；本地回归检查并运行 `npm run verify`，通过 App Web 工作流发布新镜像，再对目标单服务执行升级和健康验证。发布/部署若失败，停止并报告，不改动其他服务。

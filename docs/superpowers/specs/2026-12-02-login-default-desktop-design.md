# 登录默认跳转到桌面页

- **意图：** `/login` 登录成功后，在没有显式 `redirect` 参数时进入 `/desktop`（部署路径为 `/cm/desktop`）。
- **范围：** 保留显式 `redirect` 行为；不改变 `/` 路由或直接访问根路径的行为。
- **方案：** 在 `src/views/LoginView.vue` 将默认回跳值由 `/` 改为 `/desktop`。其他路由级重定向会扩大行为范围，不符合本次需求。
- **验证：** 运行项目构建或现有相关测试，确认 Vue/TypeScript 编译成功。

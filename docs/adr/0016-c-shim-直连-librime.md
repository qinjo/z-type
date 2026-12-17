# ADR-0016 自写 C shim 直连 librime

- 状态：已接受（2026-11-12）
- 取代：ADR-0010（Rust 绑定最小面）

## 事实

- 当前实现通过自写 C shim 调用官方 librime 的 C API，再由 Rust 安全封装层提供进程内部署与打字预览。
- 仓库没有采用 `librime-sys` 作为绑定生成或 sys 层依赖。

## 决策

不引入 `librime-sys`。在 `crates/qieyun-ffi` 中维护窄接口的 C shim，直接链接 librime；Rust 侧只暴露生命周期、输入处理、候选提交、部署及必要配置操作。无 librime 的环境继续使用 stub，以保持纯 Rust 与前端验证可运行。

## 理由

自写 shim 固定 ABI 接缝和所需 API 面，避免 bindgen 生成面随头文件变化扩大，也让有无 librime 的构建边界清晰。

## 后果

- shim 的声明、链接和平台差异由本仓库维护。
- librime 存在时执行真实引擎契约；缺失时只能验证 stub 路径。

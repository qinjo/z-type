# W0 基线

采集日期：2026-12-16

基线提交：`c3c0ce1`

## 工具链

| 工具 | 结果 |
|---|---|
| `cargo` | W0 初始基线时未安装；Rust 安装验证仍在进行 |
| `rustc` | W0 初始基线时未安装；Rust 安装验证仍在进行 |
| `node` | `v22.21.1` |
| `pnpm` | W0 初始基线为 `12.23.0`；声明环境已切换到 `10.32.1` |
| 项目声明 Node | `20.19.0`，见 `.nvmrc` |
| 项目声明 pnpm | `10.32.1`，见 `apps/desktop/package.json` |

## 命令结果

| 命令 | 结果 | 原因或证据 |
|---|---|---|
| `cargo fmt --all -- --check` | PASS | direct Homebrew Rust 1.100.1 formatter; repository workspace formatted |
| `cargo clippy --all-targets -- -D warnings` | PASS | direct Homebrew Rust 1.100.1 clippy; no warnings |
| `cargo test --all` | PASS | 1 + 4 + 92 + 4 + 1 tests and doc tests passed with real librime; run serially to avoid shared fixture collisions |
| `cd apps/desktop/src-tauri && cargo test` | PASS | 19 tests passed with `QIEYUN_REQUIRE_LIBRIME=1` and real librime |
| `cd apps/desktop && pnpm install --frozen-lockfile` | PASS（声明环境） | Node `20.19.0`、pnpm `10.32.1` 下安装完成；pnpm 报告忽略 `esbuild` 构建脚本，但 typecheck/build 随后通过 |
| `cd apps/desktop && pnpm build` | PASS（声明环境） | Node `20.19.0`、pnpm `10.32.1` 下 `tsc --noEmit` 与 Vite 构建通过 |
| `cd apps/desktop && pnpm typecheck` | PASS（声明环境） | Node `20.19.0`、pnpm `10.32.1` 下 `tsc --noEmit` 通过 |

## 解释

前端构建的 PASS 只证明当前已存在的依赖和 Vite 构建路径可用。它没有证明 Rust、Tauri 后端、真实 librime 或 macOS 打包链路可用。

pnpm 安装没有写入受 Git 跟踪的文件。当前环境使用 Node 22 与 pnpm 12，不符合项目声明的 Node 20 与 pnpm 10，因此不能把该安装结果当成项目声明环境的完整基线。

性能基线未采集。W0 不做性能决策，后续任务需要基准时另行测量并记录样本数、运行分布和限制因素。

## W0 静态验证

| 检查 | 结果 |
|---|---|
| `git diff --check` | PASS |
| `python3 -m json.tool apps/desktop/package.json` | PASS |
| `./scripts/bootstrap-subtrees.sh`（无 ref） | PASS，退出码 `2`，未执行 subtree |
| GPL 官方文本比较 | PASS，按 worker 记录与官方源比较 |

## 未完成项

前端声明环境已验证。Rust、Tauri 与真实 librime 检查已在本机完成。Tauri fmt 先发现既有格式漂移，执行 `cargo fmt` 后通过。

## 证据命令

```bash
command -v cargo
command -v rustc
node --version
pnpm --version
cargo fmt --all -- --check
cargo clippy --all-targets -- -D warnings
cargo test --all
(cd apps/desktop/src-tauri && cargo test)
(cd apps/desktop && pnpm install --frozen-lockfile && pnpm build)
(cd apps/desktop && pnpm typecheck)
git diff --check
python3 -m json.tool apps/desktop/package.json
./scripts/bootstrap-subtrees.sh
```

W0 的基线没有修改源码逻辑。它只记录当前环境能证明和不能证明的结果。

## 后续验证结果（2026-12-16）

| 检查 | 结果 | 证据 |
|---|---|---|
| Rust workspace fmt | PASS | direct Homebrew Rust 1.100.1 `cargo-fmt --all -- --check` |
| Rust workspace clippy | PASS | direct Homebrew Rust 1.100.1 `cargo-clippy --all-targets -- -D warnings` |
| Rust workspace tests | PASS | `cargo test --all`，真实 librime 环境；并行初次运行暴露临时 fixture 冲突，补充进程内序号后重跑通过 |
| qieyun-kit real librime contract | PASS | 4 tests passed with `QIEYUN_REQUIRE_LIBRIME=1` and `QIEYUN_RIME_DEPLOYER` |
| qieyun-ffi real librime typing | PASS | 4 tests and compile-fail doc test passed with `QIEYUN_REQUIRE_LIBRIME=1` |
| Tauri fmt | PASS | `cargo-fmt -- --check` after formatting existing `commands.rs` drift |
| Tauri clippy | PASS | `cargo-clippy --all-targets -- -D warnings` |
| Tauri tests | PASS | 19 tests passed with `QIEYUN_REQUIRE_LIBRIME=1` |
| Node 20 frontend typecheck/build | PASS | Node `20.19.0`, pnpm `10.32.1` |
| macOS app bundle | PASS | `pnpm tauri build --bundles app --no-sign`; app 17.53 MiB |
| bundle dynamic link | PASS | app contains `Contents/Frameworks/librime.1.dylib`; binary links `@rpath/librime.1.dylib`; dylib install name matches |

说明：Tauri 应用包使用 `--no-sign`，因此只验证构建、嵌入和链接，不验证签名、公证或安装后运行。

## 本机运行验证（2026-12-17）

| 检查 | 结果 | 证据 |
|---|---|---|
| 启动 macOS app bundle | PASS | `open -n` 后 `qieyun-studio` 进程保持运行 |
| 加载嵌入 librime | PASS | `lsof` 显示 app 进程加载 `Contents/Frameworks/librime.1.dylib` |
| WebKit 页面加载 | PASS | macOS 日志显示 WebPageProxy 页面可见、页面加载完成、WebProcess 内存与 CPU 记录 |
| UI 自动化点击 | BLOCKED | 当前环境未授权 `osascript` 辅助访问；仓库也没有 Playwright/Cypress harness |
| 截图 | BLOCKED | 当前无可用显示采集权限，`screencapture` 返回 `could not create image from display` |

这次验证证明 app 能启动、能加载前端页面、能加载嵌入 librime。它没有证明 UI 点击流程或真实用户目录写入，因为辅助访问和屏幕采集权限不可用。验证完成后已终止 app 进程。

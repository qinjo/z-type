import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { PlaceholderNote } from "@/components/PlaceholderNote";
import { TakeoverBanner } from "@/components/TakeoverBanner";
import { TypingLab } from "@/components/TypingLab";
import { ipc } from "@/lib/ipc";
import { errorMessage, toast } from "@/lib/toast";
import { useIpcQuery } from "@/lib/useIpcQuery";
import { useState } from "react";

const statusTone = {
  ok: "ok",
  warn: "warn",
  fail: "danger",
} as const;

const statusLabel = {
  ok: "通过",
  warn: "警告",
  fail: "异常",
} as const;

export function Overview() {
  const env = useIpcQuery(() => ipc.getEnvInfo());
  const profile = useIpcQuery(() => ipc.scanProfile());
  const snapshots = useIpcQuery(() => ipc.listSnapshots());
  const report = useIpcQuery(() => ipc.runDiagnostics());
  const [confirmingRestore, setConfirmingRestore] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const enabledCount = profile.data?.schemas.filter((schema) => schema.enabled).length ?? 0;
  const failed = report.data?.fail ?? 0;
  const checks = report.data?.checks ?? [];

  async function createSnapshot() {
    setBusy("snapshot");
    try {
      const result = await ipc.createSnapshot("手动快照（概览）");
      snapshots.reload();
      toast(`快照已创建：${result.id}`, "ok");
    } catch (error) {
      toast(`创建快照失败：${errorMessage(error)}`, "danger");
    } finally {
      setBusy(null);
    }
  }

  async function deploy() {
    setBusy("deploy");
    try {
      const result = await ipc.deploy();
      toast(result.ok ? "部署完成" : "部署失败，请查看日志", result.ok ? "ok" : "danger");
    } catch (error) {
      toast(`部署失败：${errorMessage(error)}`, "danger");
    } finally {
      setBusy(null);
    }
  }

  async function restoreSnapshot(id: string) {
    setBusy("restore");
    try {
      await ipc.restoreSnapshot(id);
      setConfirmingRestore(null);
      snapshots.reload();
      report.reload();
      toast("快照已恢复", "ok");
    } catch (error) {
      toast(`恢复失败：${errorMessage(error)}`, "danger");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="概览"
        description="一眼看清当前 Rime 配置的状态：默认方案、目录位置、体检结果与最近快照。"
        actions={
          <Button size="sm" onClick={() => {
            env.reload();
            profile.reload();
            snapshots.reload();
            report.reload();
          }}>
            <Icon name="search" size={14} />
            重新扫描
          </Button>
        }
      />

      <TakeoverBanner onTakenOver={() => snapshots.reload()} />

      {/* 试打字放在概览：它是默认落地页、也是「先玩一下」的最低门槛入口；
          诊断页已经承载体检与日志这类只读判断，试打字不是诊断动作。 */}
      <TypingLab />

      <div className="grid grid-cols-3 gap-4">
        <Card title="当前方案" description="来自 scan_profile()" actions={<Badge tone="accent">默认</Badge>}>
          <p className="text-xl font-semibold tracking-tight text-text">
            {profile.loading ? "读取中…" : (profile.data?.schemas.find((s) => s.id === profile.data?.default_schema)?.name ?? "未识别")}
          </p>
          <p className="mt-1 font-mono text-xs text-faint">
            {profile.loading ? "—" : (profile.data?.default_schema ?? "—")}
          </p>
          <div className="mt-4 flex items-center gap-4 border-t border-line-soft pt-3 text-xs text-muted">
            <span>
              已启用 <span className="tabular text-text">{enabledCount}</span> /{" "}
              {profile.data?.schemas.length ?? 0} 个方案
            </span>
            <span className="text-line">·</span>
            <span>
              <span className="tabular text-text">{profile.data?.themes.length ?? 0}</span> 套主题
            </span>
          </div>
        </Card>

        <Card title="目录与运行时" description="来自 get_env_info()">
          {env.loading ? (
            <p className="text-xs text-faint">读取中…</p>
          ) : env.error ? (
            <p className="text-xs text-danger">{env.error}</p>
          ) : (
            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="text-faint">用户目录</dt>
                <dd className="mt-0.5 truncate font-mono text-text" title={env.data?.rime_user_dir}>
                  {env.data?.rime_user_dir}
                </dd>
              </div>
              <div>
                <dt className="text-faint">共享目录</dt>
                <dd className="mt-0.5 truncate font-mono text-muted" title={env.data?.shared_dir}>
                  {env.data?.shared_dir}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-line-soft pt-2.5">
                <dt className="text-faint">平台</dt>
                <dd className="text-text">{env.data?.platform}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-faint">librime</dt>
                <dd className="font-mono text-text">{env.data?.rime_version}</dd>
              </div>
            </dl>
          )}
        </Card>

        <Card
          title="体检状态"
          description={report.data ? `${report.data.ok} 项通过 · ${report.data.warn + report.data.fail} 项需关注` : "run_diagnostics()"}
          actions={
            <Badge tone={report.error || failed > 0 ? "warn" : "ok"} dot>
              {report.loading ? "体检中" : report.error ? "不可用" : failed > 0 ? "需处理" : "健康"}
            </Badge>
          }
        >
          <ul className="space-y-2.5">
            {checks.slice(0, 4).map((check) => (
              <li key={check.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs text-text">{check.title}</p>
                  <p className="truncate text-2xs text-faint">{check.detail}</p>
                </div>
                <Badge tone={statusTone[check.status]}>{statusLabel[check.status]}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-[1.4fr_1fr] gap-4">
        <Card
          title="最近快照"
          description="每次写入 custom.yaml 前的自动备份"
          actions={
            <Button size="sm" variant="ghost" onClick={createSnapshot} disabled={busy !== null}>
              <Icon name="plus" size={14} />
              新建快照
            </Button>
          }
          flush
        >
          <ul className="divide-y divide-line-soft">
            {snapshots.loading && <li className="px-4 py-6 text-center text-xs text-faint">读取中…</li>}
            {snapshots.data?.map((snapshot) => (
              <li key={snapshot.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-line bg-raised text-faint">
                  <Icon name="snapshot" size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-text">{snapshot.note}</p>
                  <p className="font-mono text-2xs text-faint">
                    {snapshot.id} · {snapshot.created_at}
                  </p>
                </div>
                {confirmingRestore === snapshot.id ? (
                  <span className="flex items-center gap-1">
                    <Button size="sm" variant="danger" onClick={() => restoreSnapshot(snapshot.id)} disabled={busy !== null}>确认</Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmingRestore(null)} disabled={busy !== null}>取消</Button>
                  </span>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setConfirmingRestore(snapshot.id)} disabled={busy !== null}>恢复</Button>
                )}
              </li>
            ))}
          </ul>
        </Card>

        <Card title="快捷操作" description="常用入口">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" className="justify-start" onClick={deploy} disabled={busy !== null}>
              <Icon name="deploy" size={15} />
              部署配置
            </Button>
            <Button variant="secondary" className="justify-start" onClick={() => env.data && ipc.revealPath(env.data.rime_user_dir)} disabled={!env.data}>
              <Icon name="folder" size={15} />
              打开目录
            </Button>
            <Button variant="secondary" className="justify-start" onClick={report.reload} disabled={report.loading}>
              <Icon name="diagnostics" size={15} />
              运行体检
            </Button>
            <Button variant="secondary" className="justify-start" onClick={() => { window.location.hash = "#/diagnostics"; }}>
              <Icon name="external" size={15} />
              查看日志
            </Button>
          </div>
          <PlaceholderNote className="mt-4">
            数据来自 src/lib/ipc.ts 的类型化调用。检测到
            <code className="mx-1 rounded bg-raised px-1 font-mono text-2xs">__TAURI_INTERNALS__</code>
            时走真实 Tauri 命令，浏览器中则自动降级为 mock 数据。
          </PlaceholderNote>
        </Card>
      </div>
    </div>
  );
}

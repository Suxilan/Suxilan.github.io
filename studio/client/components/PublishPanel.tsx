import { useEffect, useRef, useState } from 'preact/hooks';
import { api, jsonRequest } from '../api';
export type PublicationPlan = {
  planId: string;
  file: string;
  before: string;
  after: string;
  branch: string;
  repository: string;
  articleUrl: string;
  files?: { path: string; before: string; after: string }[];
  additions?: string[];
};
type Job = {
  id: string;
  stage: string;
  error?: string;
  articleUrl: string;
  actionsUrl: string;
  commit?: string;
  articleTitle?: string;
};
const terminal = (job: Job) =>
  Boolean(job.error) ||
  ['已上线', '已推送', '部署成功，文章访问待确认', '已推送，部署状态暂未确认'].includes(job.stage);
const phase = (job?: Job) =>
  !job
    ? 0
    : job.stage === '已上线'
      ? 4
      : /已推送|GitHub|部署|重启/.test(job.stage)
        ? 3
        : /提交/.test(job.stage)
          ? 2
          : job.commit
            ? 3
            : 1;
export function PublishPanel({
  prepare,
  disabled,
  articleId,
  articleTitle,
  onManage,
  onAssets,
  needsAssets,
  resumeReview,
}: {
  prepare: () => Promise<PublicationPlan>;
  disabled: boolean;
  articleId?: string;
  articleTitle?: string;
  onManage: () => void;
  onAssets: () => void;
  needsAssets: boolean;
  resumeReview: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<PublicationPlan>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [trackingError, setTrackingError] = useState('');
  const [job, setJob] = useState<Job | undefined>(() => {
    try {
      return JSON.parse(sessionStorage.getItem('studio-publication') || 'null') || undefined;
    } catch {
      return undefined;
    }
  });
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  useEffect(() => {
    if (job) sessionStorage.setItem('studio-publication', JSON.stringify(job));
    else sessionStorage.removeItem('studio-publication');
  }, [job]);
  async function refreshJob() {
    if (!job) return;
    try {
      const next = await api<Job>(`/api/publish/status/${job.id}`);
      setJob((current) => ({ ...current, ...next }));
      setTrackingError('');
    } catch {
      setTrackingError('暂时无法获取进度。发布任务可能仍在继续，请勿重复提交。');
    }
  }
  useEffect(() => {
    if (!job || terminal(job)) return;
    const timer = setInterval(() => void refreshJob(), 4000);
    return () => clearInterval(timer);
  }, [job?.id, job?.stage, job?.error]);
  useEffect(() => {
    if (resumeReview) void review(true);
  }, [resumeReview]);
  async function review(imagesReviewed = false) {
    if (needsAssets && !imagesReviewed) {
      setOpen(false);
      setJob(undefined);
      onAssets();
      return;
    }
    setOpen(true);
    setPending(true);
    setError('');
    setPlan(undefined);
    setJob(undefined);
    try {
      setPlan(await prepare());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(false);
    }
  }
  const files =
    plan?.files || (plan ? [{ path: plan.file, before: plan.before, after: plan.after }] : []);
  return (
    <>
      <button
        class="primary-button"
        disabled={pending || (disabled && !job)}
        onClick={() => {
          if (job) {
            setOpen(true);
          } else void review();
        }}
      >
        {pending ? '正在检查…' : job ? '查看发布进度' : '发布上线'}
      </button>
      {job && (
        <aside class="publication-task" aria-label="发布任务">
          <div>
            <strong>{job.articleTitle || '文章发布'}</strong>
            <span role="status">{job.stage}</span>
          </div>
          <button class="text-button" onClick={() => setOpen(true)}>
            查看详情
          </button>
        </aside>
      )}
      <dialog
        ref={dialog}
        class="publication-panel"
        aria-label="文章发布"
        onCancel={() => setOpen(false)}
      >
        <div class="publication-panel__body">
          <header class="workflow-heading">
            <div>
              <span>发布中心</span>
              <h2>{job ? '发布进度' : '发布前审阅'}</h2>
            </div>
            <button class="text-button" onClick={() => setOpen(false)}>
              关闭
            </button>
          </header>
          <ol class="publication-steps" aria-label="发布步骤">
            {['审阅', '检查', '提交', '部署', '上线'].map((label, i) => (
              <li
                class={i === phase(job) ? 'is-current' : i < phase(job) ? 'is-complete' : ''}
                aria-current={i === phase(job) ? 'step' : undefined}
              >
                <span>{i + 1}</span>
                {label}
              </li>
            ))}
          </ol>
          {pending && !job && <p role="status">正在保存草稿、核对文章与线上版本…</p>}
          {!job && (
            <div class="publication-identity">
              <strong>{articleTitle || articleId || '当前文章'}</strong>
              <span>
                {plan?.articleUrl || (articleId ? `/notes/${articleId}/` : '请先选择一篇文章')}
              </span>
            </div>
          )}
          {plan && !job && (
            <>
              <p class="workflow-hint">
                确认后开始完整检查，通过后提交并上线。现在关闭窗口不会发布。
              </p>
              <dl class="publication-summary">
                <div>
                  <dt>发布目标</dt>
                  <dd>
                    {plan.repository.replace('https://github.com/', '').replace(/\.git$/, '')} ·{' '}
                    {plan.branch}
                  </dd>
                </div>
                <div>
                  <dt>本次范围</dt>
                  <dd>
                    {files.length} 个文件 · {plan.before ? '更新文章' : '新文章'}
                  </dd>
                </div>
                <div>
                  <dt>图片</dt>
                  <dd>本地暂存引用已检查。保留的外链仍由原站提供。</dd>
                </div>
              </dl>
              <section class="publication-files">
                <h3>本次变更</h3>
                {files.map((file) => (
                  <details key={file.path}>
                    <summary>
                      <span>{file.path === plan.file ? '文章' : '相关词表'}</span>
                      <code>{file.path}</code>
                    </summary>
                    <div class="publication-comparison">
                      <div>
                        <h4>线上版本</h4>
                        <pre>{file.before || '尚未发布'}</pre>
                      </div>
                      <div>
                        <h4>本次版本</h4>
                        <pre>{file.after}</pre>
                      </div>
                    </div>
                  </details>
                ))}
              </section>
              {Boolean(plan.additions?.length) && (
                <p class="workflow-hint">
                  随文章新增：{plan.additions?.join('、')}。其他草稿的词表项留在本地。
                </p>
              )}
              <footer class="workflow-actions">
                <button
                  class="secondary-button"
                  onClick={() => {
                    setOpen(false);
                    setPlan(undefined);
                  }}
                >
                  暂不发布
                </button>
                <button
                  class="primary-button"
                  disabled={pending}
                  onClick={async () => {
                    setPending(true);
                    setError('');
                    try {
                      const next = await api<Job>(
                        '/api/publish/start',
                        jsonRequest('POST', { planId: plan.planId, confirm: true }),
                      );
                      setJob({ ...next, articleTitle: articleTitle || articleId });
                      setPlan(undefined);
                    } catch (e) {
                      setError(e instanceof Error ? e.message : String(e));
                    } finally {
                      setPending(false);
                    }
                  }}
                >
                  确认发布这篇文章
                </button>
              </footer>
            </>
          )}
          {job && (
            <section class="publication-progress" aria-live="polite">
              <h3>{job.stage}</h3>
              <p>{job.articleTitle}</p>
              {job.commit && <p class="workflow-hint">提交 {job.commit.slice(0, 8)}</p>}
              {!terminal(job) && (
                <p class="workflow-hint">
                  你可以关闭窗口继续写作，底部任务栏会保留进度。请保持 Studio 服务运行。
                </p>
              )}
              {job.error && (
                <p class="workflow-error" role="alert">
                  {job.error}
                </p>
              )}
              <div class="button-row">
                <a class="secondary-button" href={job.actionsUrl} target="_blank" rel="noreferrer">
                  查看部署详情 ↗
                </a>
                {job.stage === '已上线' && (
                  <a class="primary-button" href={job.articleUrl} target="_blank" rel="noreferrer">
                    打开文章 ↗
                  </a>
                )}
                {terminal(job) && (
                  <button
                    class="secondary-button"
                    disabled={disabled}
                    onClick={() => void review()}
                  >
                    重新检查当前文章
                  </button>
                )}
              </div>
            </section>
          )}
          {trackingError && (
            <div class="workflow-error">
              <p role="status">{trackingError}</p>
              <button class="secondary-button" onClick={() => void refreshJob()}>
                重新获取进度
              </button>
            </div>
          )}
          {error && (
            <section class="workflow-error" role="alert">
              <strong>需要处理的问题</strong>
              <p>{error}</p>
              <div class="button-row">
                <button
                  class="secondary-button"
                  disabled={pending || disabled}
                  onClick={() => void review()}
                >
                  重新检查
                </button>
                {/图片|asset|image/i.test(error) && (
                  <button
                    class="secondary-button"
                    onClick={() => {
                      setOpen(false);
                      onAssets();
                    }}
                  >
                    处理待入库图片
                  </button>
                )}
                {/CONFLICT|冲突|source|同步|代码|词表/i.test(error) && (
                  <button
                    class="secondary-button"
                    onClick={() => {
                      setOpen(false);
                      onManage();
                    }}
                  >
                    打开文章管理
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      </dialog>
    </>
  );
}

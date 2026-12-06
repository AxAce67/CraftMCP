import type { Project } from '../api';
import { useI18n } from '../i18n';
import { cx } from './ui';

/** Which projects an AI app may use: all of them (null), or the ones ticked. */
export function ProjectPicker({ projects, value, onChange }: {
  projects: Project[]; value: string[] | null; onChange: (value: string[] | null) => void;
}) {
  const { t } = useI18n();
  const some = value !== null;
  const option = (on: boolean) => cx('flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition-colors',
    on ? 'border-fg/60 bg-card' : 'border-line bg-card hover:border-line-strong');
  const toggle = (id: string) => {
    const list = value ?? [];
    onChange(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };
  return (
    <div className="space-y-2 text-[13px]">
      <label className={option(!some)}>
        <input type="radio" name="access" checked={!some} onChange={() => onChange(null)} className="mt-[3px] accent-fg" />
        <span>
          <span className="font-medium text-fg">{t('access.all')}</span>
          <span className="mt-0.5 block text-xs text-muted">{t('access.allHint')}</span>
        </span>
      </label>
      <div className={option(some)}>
        <input
          id="access-some" type="radio" name="access" checked={some} className="mt-[3px] accent-fg"
          onChange={() => onChange(projects[0] ? [projects[0].id] : [])}
        />
        <div className="min-w-0 flex-1">
          <label htmlFor="access-some" className="cursor-pointer font-medium text-fg">{t('access.some')}</label>
          {some && (
            <ul className="mt-2 space-y-0.5">
              {projects.map((p) => (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 hover:bg-subtle">
                    <input type="checkbox" checked={value.includes(p.id)} onChange={() => toggle(p.id)} className="accent-fg" />
                    <span className="flex-1 truncate text-fg">{p.name}</span>
                    <span className="text-xs text-muted">{t('project.count', { n: String(p.servers) })}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {some && value.length === 0 && <p className="mt-1.5 text-xs text-danger">{t('access.none')}</p>}
        </div>
      </div>
    </div>
  );
}

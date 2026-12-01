import Link from 'next/link';
import { strings } from '@/lib/copy';
import { Icon, type IconName } from './Icon';

const primary: [string, string, IconName][] = [
  ['/agreement', 'Overview', 'overview'],
  ['/milestones', 'Milestones', 'milestone'],
  ['/timeline', 'Timeline', 'timeline'],
  ['/changes', 'Changes', 'change'],
  ['/activity', 'Activity', 'activity'],
  ['/scope', 'Signed scope', 'scope'],
];
const actions: [string, string, IconName][] = [
  ['/fund', 'Fund a milestone', 'wallet'],
  ['/proof', 'Delivery evidence', 'proof'],
  ['/release', 'Release payment', 'arrow'],
  ['/dispute', 'Disputes & refunds', 'shield'],
];

export function Sidebar({ screen, demoMode = false }: { screen: string; demoMode?: boolean }) {
  const current = screen === 'accept' ? 'create' : screen;
  const moreLinks: [string, string, IconName][] = [
    ...actions,
    ['/create', 'Create agreement', 'plus'],
    ['/connect', 'Connect wallet', 'wallet'],
    ...(demoMode ? [['/states', 'System states', 'grid'] as [string, string, IconName]] : []),
    ['/recorded', strings.global.recorded, 'activity'],
    ['/', 'Explainer', 'overview'],
  ];

  return (
    <aside className="esc-sidebar">
      <Link href="/agreement" className="esc-project-switch">
        <span className="esc-project-monogram">SC</span>
        <span>
          <strong>Saltmarsh Coffee</strong>
          <small>Demo agreement · 001</small>
        </span>
        <Icon name="chevron" size={14} />
      </Link>
      <div className="esc-nav-group">
        <p className="esc-label">{strings.global.workspace}</p>
        <nav aria-label="Agreement navigation">
          {primary.map(([path, label, icon]) => (
            <Link key={path} href={path} aria-current={path === `/${current}` ? 'page' : undefined}>
              <Icon name={icon} />
              <span>{label}</span>
              {label === 'Changes' && <b className="esc-nav-count">1</b>}
            </Link>
          ))}
        </nav>
      </div>
      <details className="esc-mobile-menu">
        <summary aria-label={strings.global.menu}>
          <Icon name="grid" size={16} />
          <span>{strings.global.menu}</span>
        </summary>
        <nav aria-label={strings.global.menu}>
          {moreLinks.map(([href, label, icon]) => (
            <Link href={href} key={href}>
              <Icon name={icon as IconName} size={16} />
              {label}
            </Link>
          ))}
        </nav>
      </details>
      <div className="esc-nav-group esc-action-nav">
        <p className="esc-label">Actions</p>
        <nav aria-label="Payment actions">
          {actions.map(([path, label, icon]) => (
            <Link key={path} href={path} aria-current={path === `/${current}` ? 'page' : undefined}>
              <Icon name={icon} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </div>
      <Link className="esc-new-agreement" href="/create">
        <Icon name="plus" size={16} /> Create an agreement
      </Link>
      <div className="esc-sidebar-bottom">
        <div className="esc-scope-note">
          <Icon name="scope" />
          <div>
            <strong>Every change has a record.</strong>
            <p>The signed baseline stays frozen.</p>
          </div>
        </div>
        {demoMode ? (
          <details className="esc-screen-library">
            <summary>
              <Icon name="grid" size={15} /> Screen library <span>↗</span>
            </summary>
            <nav aria-label="Screen previews">
              {[
                ['/', 'Explainer'],
                ['/connect', 'Wallet connection'],
                ['/create', 'Create agreement'],
                ['/accept', 'Accept scope'],
                ['/states', 'System states'],
                ['/recorded', strings.global.recorded],
              ].map(([href, label]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </nav>
          </details>
        ) : null}
        <a href="https://zillalabs.ai" target="_blank" rel="noreferrer" className="esc-powered">
          {strings.global.by} <span>↗</span>
        </a>
      </div>
    </aside>
  );
}
'use client';

import { date } from '@/lib/escrow/model';
import { FIXTURE } from '@/lib/escrow/fixture-ui';

export function FixtureTimeline() {
  const milestones = FIXTURE.agreement.milestones;
  const domainStart = Date.parse('2026-11-01');
  const domainSpan = Date.parse('2026-12-31') - domainStart;
  const position = (start: string, end: string) => ({
    marginLeft: `${(100 * (Date.parse(start) - domainStart)) / domainSpan}%`,
    width: `${(100 * (Date.parse(end) - Date.parse(start))) / domainSpan}%`,
  });

  return (
    <section className="esc-panel">
      <div className="esc-section-head">
        <div>
          <p className="esc-eyebrow">Signed vs current</p>
          <h2>The plan, with every change visible.</h2>
        </div>
        <span className="esc-meta">- - Signed v1 &nbsp; ━ Current v2</span>
      </div>
      <p className="esc-meta">Nov 1, 2026 to Dec 31, 2026 · Scroll horizontally on narrow screens to compare dates.</p>
      <div className="esc-timeline" tabIndex={0} aria-label="Timeline. Scroll horizontally to see all phases.">
        <div className="esc-timeline-inner">
          <div className="esc-timeline-months">
            <span>November 2026</span>
            <span>December 2026</span>
          </div>
          {milestones.map((m) => (
            <div className="esc-timeline-row" key={m.code}>
              <strong>
                {m.code} {m.title}
              </strong>
              <div className="esc-tracks">
                <div
                  className="esc-track"
                  style={position('2026-11-04', m.due.slice(0, 10))}
                >
                  <span>{date(m.due)}</span>
                </div>
                <div className="esc-track baseline" style={position('2026-11-04', m.due.slice(0, 10))} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <dl className="esc-compare">
        <div>
          <dt>Signed end date · v1</dt>
          <dd>{date('2026-12-17T18:00:00Z')}</dd>
        </div>
        <div>
          <dt>Current end date · v2</dt>
          <dd>
            {date(FIXTURE.changeOrder.newProjectEnd ?? milestones.at(-1)!.due)}{' '}
            <span className="amber">+2 days</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
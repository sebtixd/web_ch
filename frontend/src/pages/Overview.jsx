import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import Icon from '../components/Icon';
import { Badge, Card, LoadingRows, PageHeader, StatCard, formatDate, formatDateTime } from '../components/ui';

function classificationTone(value) {
  if (value === 'restricted') return 'danger';
  if (value === 'confidential') return 'warning';
  return 'info';
}

export default function Overview() {
  const { session } = useAuth();
  const { data, loading } = useResource('/overview');
  const firstName = (session?.user?.fullName || 'there').split(' ')[0];

  return (
    <>
      <PageHeader
        title={`Welcome back, ${firstName}`}
        subtitle="Here is what is happening across your workspace today."
        actions={<Badge tone="success" dot>All systems operational</Badge>}
      />

      <div className="welcome-banner">
        <div>
          <span className="eyebrow">{session?.tenant?.name}</span>
          <h2>Your workspace is running smoothly.</h2>
          <p>Review recent documents, keep invoices on track, and stay on top of your organization's assurance reporting.</p>
        </div>
        <div className="welcome-graphic" aria-hidden="true">
          <Icon name="sparkle" size={30} />
        </div>
      </div>

      {loading || !data ? (
        <Card><LoadingRows rows={5} /></Card>
      ) : (
        <>
          <div className="stat-grid">
            <StatCard label="Documents" value={data.stats.documents} hint="Across all folders" icon="file" tone="blue" />
            <StatCard label="Open invoices" value={data.stats.openInvoices} hint={`of ${data.stats.invoices} total`} icon="receipt" tone="amber" />
            <StatCard label="Team members" value={data.stats.members} hint="Active accounts" icon="users" tone="violet" />
            <StatCard label="Security reports" value={data.stats.reports} hint="Available to your team" icon="shield" tone="green" />
          </div>

          <div className="two-column">
            <Card
              title="Recent documents"
              subtitle="Last updated in this workspace"
              action={<a className="text-link" href="/documents">View all <Icon name="chevron" size={13} /></a>}
            >
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Document</th><th>Classification</th><th>Updated</th></tr></thead>
                  <tbody>
                    {data.recentDocuments.map((doc) => (
                      <tr key={doc.id}>
                        <td>
                          <span className="doc-cell"><span className="doc-icon"><Icon name="file" size={15} /></span>{doc.title}</span>
                        </td>
                        <td><Badge tone={classificationTone(doc.classification)}>{doc.classification}</Badge></td>
                        <td className="muted">{formatDate(doc.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title="Workspace details" subtitle="Organization and usage">
              <div className="detail-list">
                <div><span>Organization</span><strong>{data.organization.name}</strong></div>
                <div><span>Plan</span><strong>{data.organization.plan}</strong></div>
                <div><span>Workspace ID</span><strong className="mono">{session?.tenant?.id?.slice(0, 13)}…</strong></div>
                <div><span>Outstanding</span><strong>{data.stats.outstanding.formatted}</strong></div>
              </div>
              <div className="usage-block">
                <div className="usage-head"><span>Storage used</span><strong>{data.usage.storageGb} / {data.usage.quotaGb} GB</strong></div>
                <div className="progress"><span style={{ width: `${(data.usage.storageGb / data.usage.quotaGb) * 100}%` }} /></div>
                <div className="usage-head"><span>Seats</span><strong>{data.usage.seatsUsed} / {data.usage.seatsTotal}</strong></div>
                <div className="progress"><span style={{ width: `${(data.usage.seatsUsed / data.usage.seatsTotal) * 100}%` }} /></div>
              </div>
            </Card>
          </div>

          <div className="two-column">
            <Card title="Upcoming invoices" subtitle="Due dates for this workspace">
              <div className="invoice-mini-list">
                {data.recentInvoices.map((invoice) => (
                  <div className="invoice-mini" key={invoice.number}>
                    <span className="mini-icon"><Icon name="receipt" size={16} /></span>
                    <span className="mini-copy"><strong>{invoice.counterparty}</strong><small>{invoice.number} · due {formatDate(invoice.dueAt)}</small></span>
                    <span className="mini-amount">{invoice.amount.formatted}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Recent activity" subtitle="Events in your workspace">
              <div className="timeline">
                {data.activity.map((item) => (
                  <div className="timeline-item" key={item.id}>
                    <span className="timeline-dot" />
                    <div className="timeline-copy">
                      <strong>{item.action.replace('.', ' · ')}</strong>
                      <small className="mono">{item.endpoint}</small>
                    </div>
                    <time>{formatDateTime(item.createdAt)}</time>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </>
  );
}

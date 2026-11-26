import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import Icon from '../components/Icon';
import { Badge, Card, LoadingRows, PageHeader, formatDateTime, shortId } from '../components/ui';

function stateTone(state) {
  return { operational: 'success', completed: 'success', scheduled: 'info', queued: 'warning', failed: 'danger' }[state] || 'neutral';
}

export default function SystemStatus() {
  const { session } = useAuth();
  const { data, loading } = useResource('/system/status');
  const [copied, setCopied] = useState('');

  const copyRef = async (ref) => {
    try {
      await navigator.clipboard.writeText(ref);
      setCopied(ref);
    } catch {
      setCopied('');
    }
  };

  return (
    <>
      <PageHeader
        title="System status"
        subtitle="Platform health and scheduled background work across the GhostCloud fleet."
        actions={<Badge tone="success" dot>{data?.status === 'operational' ? 'All systems operational' : 'Checking status'}</Badge>}
      />

      <div className="service-grid">
        {(data?.services || []).map((service) => (
          <div className="service-card" key={service.name}>
            <span className="service-dot" />
            <span className="service-name">{service.name}</span>
            <span className="service-state">{service.state}</span>
            <small>{service.latencyMs} ms avg</small>
          </div>
        ))}
        {loading && <div className="service-card"><LoadingRows rows={1} /></div>}
      </div>

      <Card title="Scheduled export jobs" subtitle="Recent work queued on the reporting service">
        {loading || !data ? <LoadingRows rows={5} /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Report</th><th>Workspace</th><th>Context</th><th>State</th><th>Scheduled</th><th className="align-right">Reference</th></tr>
              </thead>
              <tbody>
                {data.jobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <span className="doc-cell">
                        <span className="doc-icon"><Icon name="file" size={15} /></span>
                        <span><strong>{job.reportTitle}</strong><small>{job.type}</small></span>
                      </span>
                    </td>
                    <td className="muted">{job.tenantName}</td>
                    <td className="muted">{job.contextLabel}</td>
                    <td><Badge tone={stateTone(job.state)} dot>{job.state}</Badge></td>
                    <td className="muted">{formatDateTime(job.scheduledAt)}</td>
                    <td className="align-right">
                      <button className="copy-button mono" onClick={() => copyRef(job.reportRef)} title="Copy reference">
                        {copied === job.reportRef ? 'Copied' : shortId(job.reportRef)}
                        <Icon name="copy" size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Your audit contexts" subtitle="Contexts your workspace can reference for reporting">
        <div className="context-list">
          {(session?.contexts || []).map((context) => (
            <div className="context-item" key={context.id}>
              <span className="context-icon"><Icon name={context.kind === 'partner' ? 'shield' : 'building'} size={17} /></span>
              <span className="context-copy">
                <strong>{context.label}</strong>
                <small>{context.tenant.name} · {context.kind} context</small>
              </span>
              <Badge tone={context.permission === 'export_artifacts' ? 'success' : 'info'}>
                {context.permission === 'export_artifacts' ? 'Artifact export' : 'Metadata access'}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

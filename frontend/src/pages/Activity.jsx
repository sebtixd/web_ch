import { useResource } from '../hooks/useResource';
import { Badge, Card, LoadingRows, PageHeader, formatDateTime } from '../components/ui';

export default function Activity() {
  const { data, loading } = useResource('/activity');

  return (
    <>
      <PageHeader
        title="API activity"
        subtitle="A log of requests made by members of this workspace."
        actions={<Badge tone="neutral">{data?.data?.length ?? 0} events</Badge>}
      />

      <Card>
        {loading ? <LoadingRows rows={6} /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Event</th><th>Method</th><th>Endpoint</th><th>Response</th><th>Time</th></tr></thead>
              <tbody>
                {(data?.data || []).map((item) => (
                  <tr key={item.id}>
                    <td className="strong">{item.action.replace('.', ' · ')}</td>
                    <td><span className="method-pill">{item.method}</span></td>
                    <td className="mono muted">{item.endpoint}</td>
                    <td><Badge tone={item.statusCode < 400 ? 'success' : 'danger'}>{item.statusCode}</Badge></td>
                    <td className="muted">{formatDateTime(item.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

import { useResource } from '../hooks/useResource';
import { Badge, Card, LoadingRows, PageHeader, formatDate } from '../components/ui';
import Icon from '../components/Icon';

export default function Users() {
  const { data, loading } = useResource('/users');

  return (
    <>
      <PageHeader
        title="People"
        subtitle="Members with access to this workspace."
        actions={<Badge tone="info">{data?.data?.length ?? 0} members</Badge>}
      />

      <Card title="Workspace members" subtitle="Roles determine what each person can access">
        {loading ? <LoadingRows rows={4} /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Member</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
              <tbody>
                {(data?.data || []).map((user) => {
                  const initials = user.fullName.split(' ').map((part) => part[0]).slice(0, 2).join('');
                  return (
                    <tr key={user.id}>
                      <td>
                        <span className="person-cell">
                          <span className="avatar avatar-sm">{initials}</span>
                          <span><strong>{user.fullName}</strong><small>{user.email}</small></span>
                        </span>
                      </td>
                      <td><Badge tone={user.role === 'admin' ? 'violet' : 'neutral'}>{user.role}</Badge></td>
                      <td><Badge tone="success" dot>{user.status}</Badge></td>
                      <td className="muted">{formatDate(user.joinedAt)}</td>
                      <td className="muted"><Icon name="chevron" size={15} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

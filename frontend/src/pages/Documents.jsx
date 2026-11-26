import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useResource } from '../hooks/useResource';
import Icon from '../components/Icon';
import { Badge, Card, EmptyState, LoadingRows, Modal, PageHeader, formatDate } from '../components/ui';

function tone(value) {
  if (value === 'restricted') return 'danger';
  if (value === 'confidential') return 'warning';
  return 'info';
}

export default function Documents() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const [term, setTerm] = useState(query);
  const [active, setActive] = useState(null);
  const [detail, setDetail] = useState(null);
  const { data, loading } = useResource(`/documents?q=${encodeURIComponent(query)}`);

  useEffect(() => setTerm(query), [query]);

  const openDocument = async (doc) => {
    setActive(doc);
    setDetail(null);
    try {
      const result = await api(`/documents/${doc.id}`);
      setDetail(result.data);
    } catch (error) {
      setDetail({ error: error.message });
    }
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setParams(term.trim() ? { q: term.trim() } : {});
  };

  return (
    <>
      <PageHeader
        title="Documents"
        subtitle="Files and knowledge base articles shared with your workspace."
        actions={<Badge tone="neutral">{data?.pagination?.total ?? 0} documents</Badge>}
      />

      <Card>
        <form className="table-toolbar" onSubmit={submitSearch}>
          <div className="inline-search">
            <Icon name="search" size={16} />
            <input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Filter by document name" />
          </div>
          <button className="secondary-button" type="submit">Apply filter</button>
        </form>

        {loading ? <LoadingRows rows={5} /> : data?.data?.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Name</th><th>Classification</th><th>Owner</th><th>Last updated</th><th /></tr>
              </thead>
              <tbody>
                {data.data.map((doc) => (
                  <tr key={doc.id} className="clickable-row" onClick={() => openDocument(doc)}>
                    <td>
                      <span className="doc-cell"><span className="doc-icon"><Icon name="file" size={15} /></span>{doc.title}</span>
                    </td>
                    <td><Badge tone={tone(doc.classification)}>{doc.classification}</Badge></td>
                    <td className="muted">{doc.owner_name}</td>
                    <td className="muted">{formatDate(doc.updated_at)}</td>
                    <td><button className="icon-button" onClick={(event) => { event.stopPropagation(); openDocument(doc); }} aria-label="View"><Icon name="eye" size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No documents found" text="Try a different filter term." />}
      </Card>

      {active && (
        <Modal title={active.title} subtitle={`${active.classification} · ${formatDate(active.updated_at)}`} onClose={() => setActive(null)}>
          {detail?.error ? <div className="form-error">{detail.error}</div> : !detail ? <LoadingRows rows={3} /> : (
            <div className="article-body">
              <div className="article-meta">
                <div><span>Owner</span><strong>{detail.owner_name}</strong></div>
                <div><span>Created</span><strong>{formatDate(detail.created_at)}</strong></div>
                <div><span>Reference</span><strong className="mono">{detail.id}</strong></div>
              </div>
              <p>{detail.body}</p>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

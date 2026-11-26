import { useState } from 'react';
import { api } from '../api';
import { useResource } from '../hooks/useResource';
import Icon from '../components/Icon';
import { Badge, Card, EmptyState, LoadingRows, Modal, PageHeader, formatDate } from '../components/ui';

const FILTERS = ['all', 'open', 'overdue', 'paid', 'draft'];

function statusTone(status) {
  return { paid: 'success', open: 'info', overdue: 'danger', draft: 'neutral' }[status] || 'neutral';
}

export default function Invoices() {
  const { data, loading } = useResource('/invoices');
  const [filter, setFilter] = useState('all');
  const [active, setActive] = useState(null);

  const invoices = (data?.data || []).filter((item) => filter === 'all' || item.status === filter);
  const total = invoices.reduce((sum, item) => sum + item.amount.cents, 0);

  const openInvoice = async (invoice) => {
    setActive(invoice);
  };

  return (
    <>
      <PageHeader
        title="Invoices"
        subtitle="Billing records and vendor invoices for this workspace."
        actions={<Badge tone="neutral">{formatDate(new Date())}</Badge>}
      />

      <Card>
        <div className="table-toolbar">
          <div className="filter-chips">
            {FILTERS.map((item) => (
              <button
                key={item}
                className={`chip ${filter === item ? 'chip-active' : ''}`}
                onClick={() => setFilter(item)}
              >
                {item === 'all' ? 'All invoices' : item[0].toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
          <div className="toolbar-total">
            <span>Showing {invoices.length}</span>
            <strong>{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(total / 100)}</strong>
          </div>
        </div>

        {loading ? <LoadingRows rows={5} /> : invoices.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Invoice</th><th>Counterparty</th><th>Status</th><th>Issued</th><th>Due</th><th className="align-right">Amount</th><th /></tr></thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="clickable-row" onClick={() => openInvoice(invoice)}>
                    <td className="mono">{invoice.number}</td>
                    <td>{invoice.counterparty}</td>
                    <td><Badge tone={statusTone(invoice.status)} dot>{invoice.status}</Badge></td>
                    <td className="muted">{formatDate(invoice.issuedAt)}</td>
                    <td className="muted">{formatDate(invoice.dueAt)}</td>
                    <td className="align-right strong">{invoice.amount.formatted}</td>
                    <td><Icon name="chevron" size={15} className="muted" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No invoices in this view" text="Select another status filter." />}
      </Card>

      {active && (
        <Modal title={active.number} subtitle={active.counterparty} onClose={() => setActive(null)}>
          <div className="detail-list detail-list-wide">
            <div><span>Status</span><Badge tone={statusTone(active.status)}>{active.status}</Badge></div>
            <div><span>Amount</span><strong>{active.amount.formatted}</strong></div>
            <div><span>Issued</span><strong>{formatDate(active.issuedAt)}</strong></div>
            <div><span>Due</span><strong>{formatDate(active.dueAt)}</strong></div>
            <div><span>Reference</span><strong className="mono">{active.id}</strong></div>
            <div><span>Related document</span><strong>{active.document?.title || '—'}</strong></div>
          </div>
        </Modal>
      )}
    </>
  );
}

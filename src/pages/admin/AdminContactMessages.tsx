import { useState, useEffect } from 'react';
import { MessageCircle, Trash2, Send, Loader2, ChevronLeft, ChevronRight, Mail, X } from 'lucide-react';
import { adminApi } from '../../api/adminClient';
import { useToast } from '../../components/Toast';
import AdminConfirmDialog from '../../components/AdminConfirmDialog';
import { formatDate } from '../../utils/formatDate';

interface ContactMessage {
  id: number;
  name: string;
  email: string;
  message: string;
  ip: string | null;
  createdAt: string;
}

export default function AdminContactMessages() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const [replyTo, setReplyTo] = useState<ContactMessage | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [selected, setSelected] = useState<ContactMessage | null>(null);

  async function load(p = page) {
    try {
      setLoading(true);
      const res = await adminApi(`/api/admin/contact-messages?page=${p}&limit=20`);
      setMessages(res.data || []);
      setTotal(res.total || 0);
      setHasMore(res.hasMore || false);
      setPage(p);
    } catch {
      toast('Failed to load messages');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(1); }, []);

  async function handleReply() {
    if (!replyTo || !replyText.trim() || sending) return;
    setSending(true);
    try {
      await adminApi(`/api/admin/contact-messages/${replyTo.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ reply: replyText.trim() }),
      });
      toast('Reply sent successfully');
      setReplyTo(null);
      setReplyText('');
    } catch {
      toast('Failed to send reply');
    } finally {
      setSending(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await adminApi(`/api/admin/contact-messages/${deleteId}`, { method: 'DELETE' });
      toast('Message deleted');
      setDeleteId(null);
      if (selected?.id === deleteId) setSelected(null);
      load();
    } catch {
      toast('Failed to delete');
    }
  }

  function timeAgo(d: string) {
    const diff = Date.now() - new Date(d).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return formatDate(d);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <MessageCircle size={22} className="text-primary-600" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">Contact Messages</h1>
            <p className="text-xs text-slate-400 mt-0.5">{total} message{total !== 1 ? 's' : ''}</p>
          </div>
        </div>
      </div>

      {loading && messages.length === 0 ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-primary-400" />
        </div>
      ) : messages.length === 0 ? (
        <div className="text-center py-20">
          <MessageCircle size={40} className="text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">No contact messages yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Message list */}
          <div className={`lg:col-span-${selected ? '1' : '3'} space-y-2`}>
            {messages.map(msg => (
              <button
                key={msg.id}
                onClick={() => setSelected(msg)}
                className={`w-full text-left bg-white border rounded-xl p-4 transition-colors ${
                  selected?.id === msg.id
                    ? 'border-primary-300 ring-1 ring-primary-200'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm text-slate-900 truncate">{msg.name}</span>
                      <span className="text-xs text-slate-300 shrink-0">{timeAgo(msg.createdAt)}</span>
                    </div>
                    <p className="text-xs text-slate-400 truncate mb-1.5">{msg.email}</p>
                    <p className="text-sm text-slate-600 line-clamp-2">{msg.message}</p>
                  </div>
                </div>
              </button>
            ))}

            {/* Pagination */}
            {(page > 1 || hasMore) && (
              <div className="flex items-center justify-between pt-3">
                <button
                  onClick={() => load(page - 1)}
                  disabled={page <= 1}
                  className="flex items-center gap-1 text-sm text-slate-500 disabled:opacity-30"
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <span className="text-xs text-slate-400">Page {page}</span>
                <button
                  onClick={() => load(page + 1)}
                  disabled={!hasMore}
                  className="flex items-center gap-1 text-sm text-slate-500 disabled:opacity-30"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Detail panel */}
          {selected && (
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 sticky top-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selected.name}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <Mail size={14} className="text-slate-400" />
                    <a href={`mailto:${selected.email}`} className="text-sm text-primary-600 hover:underline">{selected.email}</a>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{formatDate(selected.createdAt, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}{selected.ip ? ` · IP: ${selected.ip}` : ''}</p>
                </div>
                <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                  <X size={18} className="text-slate-400" />
                </button>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 mb-5">
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{selected.message}</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => { setReplyTo(selected); setReplyText(''); }}
                  className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-colors"
                >
                  <Send size={15} /> Reply via Email
                </button>
                <button
                  onClick={() => setDeleteId(selected.id)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-rose-50 text-rose-600 text-sm font-semibold rounded-xl hover:bg-rose-100 transition-colors"
                >
                  <Trash2 size={15} /> Delete
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reply modal */}
      {replyTo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900">Reply to {replyTo.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Email will be sent to {replyTo.email}</p>
              </div>
              <button onClick={() => setReplyTo(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X size={18} className="text-slate-400" />
              </button>
            </div>

            <div className="px-5 py-4">
              <div className="bg-slate-50 rounded-xl p-3 mb-4">
                <p className="text-xs text-slate-400 mb-1">Original message:</p>
                <p className="text-sm text-slate-600 italic line-clamp-3">{replyTo.message}</p>
              </div>

              <textarea
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                placeholder="Type your reply..."
                rows={6}
                maxLength={5000}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 resize-none"
              />
              <div className="flex justify-end mt-1">
                <span className="text-xs text-slate-300">{replyText.length}/5000</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-100">
              <button
                onClick={() => setReplyTo(null)}
                className="px-4 py-2.5 text-sm font-medium text-slate-500 rounded-xl hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleReply}
                disabled={replyText.trim().length < 5 || sending}
                className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 disabled:opacity-50 transition-colors"
              >
                {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                {sending ? 'Sending...' : 'Send Reply'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminConfirmDialog
        open={deleteId !== null}
        title="Delete Message"
        message="Are you sure you want to delete this contact message?"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

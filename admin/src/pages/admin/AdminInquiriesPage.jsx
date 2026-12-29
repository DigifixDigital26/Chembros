import React, { useEffect, useState, useCallback } from 'react';
import { Archive, ArchiveRestore, Download, Eye, MessageSquarePlus, Search, Send, Trash2 } from 'lucide-react';
import api from '../../services/api.js';
import { formatDateTime } from '../../utils/formatters.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import Modal from '../../components/common/Modal.jsx';

const STATUS_BADGES = {
  new: 'border-blue-300 bg-blue-50 text-blue-800',
  in_progress: 'border-amber-300 bg-amber-50 text-amber-800',
  in_review: 'border-amber-300 bg-amber-50 text-amber-800',
  replied: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  quoted: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  closed: 'border-slate-300 bg-slate-100 text-slate-700'
};

const STATUS_LABELS = {
  new: 'New',
  in_progress: 'In Progress',
  in_review: 'In Progress',
  replied: 'Replied',
  quoted: 'Replied',
  closed: 'Closed'
};

const AdminInquiriesPage = () => {
  const [inquiries, setInquiries] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [archivedFilter, setArchivedFilter] = useState('false');
  const [page, setPage] = useState(1);

  const [assignees, setAssignees] = useState([]);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [replySubject, setReplySubject] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    api
      .get('/admin/inquiries/assignees')
      .then(({ data }) => setAssignees(data.admins || []))
      .catch(() => {});
  }, []);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/inquiries', {
        params: {
          search: search.trim() || undefined,
          type: typeFilter || undefined,
          status: statusFilter || undefined,
          archived: archivedFilter,
          page,
          limit: 15
        }
      });
      setInquiries(data.inquiries || []);
      setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      setInquiries([]);
      setFeedback(err.response?.data?.message || 'Unable to load inquiries. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, statusFilter, archivedFilter, page]);

  useEffect(() => {
    loadInquiries();
  }, [loadInquiries]);

  const openDetailModal = async (inq) => {
    setSelected(inq);
    try {
      const { data } = await api.get(`/admin/inquiries/${inq._id}`);
      if (data.inquiry) setSelected(data.inquiry);
    } catch {
      // keep summary snapshot
    }
  };

  const handleStatusChange = async (inquiryId, nextStatus) => {
    setUpdatingStatus(true);
    try {
      const { data } = await api.patch(`/admin/inquiries/${inquiryId}/status`, { status: nextStatus });
      if (data.inquiry) {
        setSelected(data.inquiry);
      }
      setFeedback(`Updated inquiry status to ${STATUS_LABELS[nextStatus] || nextStatus}.`);
      loadInquiries();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not update inquiry status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/inquiries/${deleteTarget._id}`);
      if (selected?._id === deleteTarget._id) setSelected(null);
      setFeedback(`Deleted inquiry ${deleteTarget.inquiryNumber}.`);
      setDeleteTarget(null);
      loadInquiries();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not delete inquiry.');
      setDeleteTarget(null);
    }
  };

  const handleAssign = async (inquiryId, assignedTo) => {
    setSavingAction(true);
    try {
      const { data } = await api.patch(`/admin/inquiries/${inquiryId}/assign`, {
        assignedTo: assignedTo || null
      });
      if (data.inquiry) setSelected(data.inquiry);
      setFeedback(data.message || 'Assignment updated.');
      loadInquiries();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not assign inquiry.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selected || !noteInput.trim()) return;
    setSavingAction(true);
    try {
      const { data } = await api.post(`/admin/inquiries/${selected._id}/notes`, { text: noteInput.trim() });
      if (data.inquiry) setSelected(data.inquiry);
      setNoteInput('');
      setFeedback('Internal note added.');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not add note.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleSaveEditedNote = async (noteId) => {
    if (!selected || !editingNoteText.trim()) return;
    setSavingAction(true);
    try {
      const { data } = await api.put(`/admin/inquiries/${selected._id}/notes/${noteId}`, {
        text: editingNoteText.trim()
      });
      if (data.inquiry) setSelected(data.inquiry);
      setEditingNoteId(null);
      setEditingNoteText('');
      setFeedback('Internal note updated.');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not update note.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleLogReply = async (e) => {
    e.preventDefault();
    if (!selected || !replyMessage.trim()) return;
    setSavingAction(true);
    try {
      const { data } = await api.post(`/admin/inquiries/${selected._id}/replies`, {
        subject: replySubject.trim(),
        message: replyMessage.trim()
      });
      if (data.inquiry) setSelected(data.inquiry);
      setReplySubject('');
      setReplyMessage('');
      setFeedback('Reply recorded.');
      loadInquiries();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not record reply.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleArchiveToggle = async (inq) => {
    setSavingAction(true);
    try {
      const endpoint = inq.isArchived ? 'restore' : 'archive';
      const { data } = await api.patch(`/admin/inquiries/${inq._id}/${endpoint}`);
      if (selected?._id === inq._id && data.inquiry) {
        setSelected(data.inquiry);
      }
      setFeedback(data.message || (inq.isArchived ? 'Inquiry restored.' : 'Inquiry archived.'));
      loadInquiries();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not update archive status.');
    } finally {
      setSavingAction(false);
    }
  };

  const triggerBlobDownload = (blobData, filename) => {
    const objectUrl = window.URL.createObjectURL(blobData);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);
  };

  const handleExportCsv = async () => {
    try {
      const { data } = await api.get('/admin/inquiries/export', {
        params: {
          search: search.trim() || undefined,
          type: typeFilter || undefined,
          status: statusFilter || undefined,
          archived: archivedFilter || undefined
        },
        responseType: 'blob'
      });
      triggerBlobDownload(data, 'chembros-enquiries-export.csv');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not export inquiries CSV.');
    }
  };

  const handleDownloadAttachment = async (inquiry) => {
    if (!inquiry?._id) return;
    try {
      const { data } = await api.get(`/admin/inquiries/${inquiry._id}/attachment`, {
        responseType: 'blob'
      });
      triggerBlobDownload(data, inquiry.attachment?.filename || 'attachment');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not download attachment.');
    }
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <div className="rounded border border-[#D7262E]/30 bg-[#F4F5F7] px-4 py-2.5 text-xs font-medium text-[#1F2430]">
          {feedback}
        </div>
      )}

      {/* Filter Bar */}
      <div className="card-corporate grid gap-3 p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6270]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reference #, name, company, email, CAS..."
            className="input-corporate pl-9"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="input-corporate md:col-span-2"
        >
          <option value="">All Types</option>
          <option value="quote">Quote Requests</option>
          <option value="contact">Contact Inquiries</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-corporate md:col-span-2"
        >
          <option value="">All Statuses</option>
          <option value="new">New</option>
          <option value="in_progress">In Progress</option>
          <option value="replied">Replied</option>
          <option value="closed">Closed</option>
        </select>
        <select
          value={archivedFilter}
          onChange={(e) => {
            setArchivedFilter(e.target.value);
            setPage(1);
          }}
          className="input-corporate md:col-span-2"
        >
          <option value="false">Active Only</option>
          <option value="true">Archived Only</option>
          <option value="all">All Records</option>
        </select>
        <button
          type="button"
          onClick={handleExportCsv}
          className="btn-outline justify-center text-xs md:col-span-2"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Inquiries Table */}
      <div className="card-corporate overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E5EB] bg-[#F4F5F7] text-[#5B6270]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Reference</th>
                  <th className="px-4 py-3 font-semibold">Contact &amp; Company</th>
                  <th className="px-4 py-3 font-semibold">Type / Target</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Received</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E5EB]">
                {inquiries.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-10 text-center text-sm text-[#5B6270]">
                      No inquiries found.
                    </td>
                  </tr>
                ) : (
                  inquiries.map((inq) => {
                    const statusKey = inq.status || 'new';
                    return (
                      <tr key={inq._id} className="hover:bg-[#F4F5F7]/60">
                        <td className="px-4 py-3 font-semibold text-[#D7262E]">{inq.inquiryNumber}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#1F2430]">{inq.fullName}</p>
                          <p className="text-[11px] text-[#5B6270]">
                            {inq.companyName ? `${inq.companyName} • ` : ''}
                            {inq.email}
                            {inq.country ? ` • ${inq.country}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-block rounded bg-[#F4F5F7] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#1F2430]">
                            {inq.type}
                          </span>
                          {inq.ndaRequested && (
                            <span className="ml-1.5 inline-block rounded border border-[#D7262E]/30 bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#D7262E]">
                              NDA
                            </span>
                          )}
                          <p className="mt-1 max-w-xs truncate text-[#1F2430]">
                            {inq.productName || inq.serviceCategory || inq.subject || 'General Inquiry'}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${
                              STATUS_BADGES[statusKey] || STATUS_BADGES.new
                            }`}
                          >
                            {STATUS_LABELS[statusKey] || statusKey}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#5B6270]">{formatDateTime(inq.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openDetailModal(inq)}
                              className="btn-outline px-2.5 py-1 text-xs"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              disabled={savingAction}
                              onClick={() => handleArchiveToggle(inq)}
                              className="rounded border border-[#E2E5EB] p-1.5 text-[#183153] hover:bg-[#F4F5F7]"
                              title={inq.isArchived ? 'Restore Inquiry' : 'Archive Inquiry'}
                            >
                              {inq.isArchived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(inq)}
                              className="rounded border border-[#E2E5EB] p-1.5 text-red-600 hover:bg-red-50"
                              title="Delete Inquiry"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Inquiry ${selected?.inquiryNumber || ''}`}
        maxWidth="max-w-3xl"
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="grid gap-3 rounded border border-[#E2E5EB] bg-[#F4F5F7] px-4 py-3 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#5B6270]">Status</span>
                <select
                  value={selected.status === 'in_review' ? 'in_progress' : selected.status === 'quoted' ? 'replied' : selected.status || 'new'}
                  disabled={updatingStatus}
                  onChange={(e) => handleStatusChange(selected._id, e.target.value)}
                  className="input-corporate w-auto py-1.5 text-xs font-semibold"
                >
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="replied">Replied</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#5B6270]">Assigned Admin</span>
                <select
                  value={selected.assignedTo ? String(selected.assignedTo) : ''}
                  disabled={savingAction}
                  onChange={(e) => handleAssign(selected._id, e.target.value)}
                  className="input-corporate w-auto py-1.5 text-xs font-semibold"
                >
                  <option value="">Unassigned</option>
                  {assignees.map((adm) => (
                    <option key={adm._id} value={String(adm._id)}>
                      {adm.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 rounded border border-[#E2E5EB] bg-[#F4F5F7] p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#5B6270]">Customer Name</p>
                <p className="font-semibold text-[#1F2430]">{selected.fullName}</p>
              </div>
              <div>
                <p className="text-xs text-[#5B6270]">Company</p>
                <p className="font-semibold text-[#1F2430]">{selected.companyName || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[#5B6270]">Business Email</p>
                <a href={`mailto:${selected.email}`} className="font-medium text-[#D7262E] hover:underline">
                  {selected.email}
                </a>
              </div>
              <div>
                <p className="text-xs text-[#5B6270]">Country</p>
                <p className="text-[#1F2430]">{selected.country || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[#5B6270]">Phone</p>
                <p className="text-[#1F2430]">{selected.phone || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[#5B6270]">Service Category</p>
                <p className="font-semibold text-[#1F2430]">{selected.serviceCategory || '—'}</p>
              </div>
              {selected.productName && (
                <div>
                  <p className="text-xs text-[#5B6270]">Product / Structure</p>
                  <p className="font-semibold text-[#1F2430]">{selected.productName}</p>
                </div>
              )}
              {selected.casNumber && (
                <div>
                  <p className="text-xs text-[#5B6270]">CAS Number</p>
                  <p className="font-semibold text-[#1F2430]">{selected.casNumber}</p>
                </div>
              )}
              {selected.requiredQuantity && (
                <div>
                  <p className="text-xs text-[#5B6270]">Required Quantity</p>
                  <p className="font-semibold text-[#1F2430]">{selected.requiredQuantity}</p>
                </div>
              )}
              {selected.targetPurity && (
                <div>
                  <p className="text-xs text-[#5B6270]">Target Purity</p>
                  <p className="font-semibold text-[#1F2430]">{selected.targetPurity}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-[#5B6270]">NDA Requested</p>
                <p className="font-semibold text-[#1F2430]">{selected.ndaRequested ? 'Yes' : 'No'}</p>
              </div>
              <div>
                <p className="text-xs text-[#5B6270]">Privacy Consent</p>
                <p className="font-semibold text-[#1F2430]">{selected.privacyConsent ? 'Confirmed' : 'Not recorded'}</p>
              </div>
            </div>

            {selected.subject && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6270]">Subject</p>
                <p className="mt-1 font-medium text-[#1F2430]">{selected.subject}</p>
              </div>
            )}

            {selected.projectRequirements && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6270]">Project Description</p>
                <p className="mt-1 whitespace-pre-line rounded border border-[#E2E5EB] p-3 text-xs leading-relaxed">
                  {selected.projectRequirements}
                </p>
              </div>
            )}

            {selected.message && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6270]">Message</p>
                <p className="mt-1 whitespace-pre-line rounded border border-[#E2E5EB] p-3 text-xs leading-relaxed">
                  {selected.message}
                </p>
              </div>
            )}

            {selected.attachment?.url && (
              <div>
                <button
                  type="button"
                  onClick={() => handleDownloadAttachment(selected)}
                  className="btn-outline text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Attachment ({selected.attachment.filename || 'File'})</span>
                </button>
              </div>
            )}

            {/* Internal Notes (Admin Only) */}
            <div className="space-y-3 rounded border border-[#E2E5EB] bg-[#F8F9FB] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#183153]">
                Internal Notes (Not visible to customers)
              </p>
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add an internal note..."
                  className="input-corporate flex-1 text-xs"
                />
                <button type="submit" disabled={savingAction || !noteInput.trim()} className="btn-outline text-xs">
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span>Add Note</span>
                </button>
              </form>
              {Array.isArray(selected.internalNotes) && selected.internalNotes.length > 0 && (
                <div className="space-y-2">
                  {selected.internalNotes.map((note) => (
                    <div key={note.id} className="rounded border border-[#E2E5EB] bg-white p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B6270]">
                        <span className="font-semibold text-[#183153]">{note.authorName || 'Admin'}</span>
                        <span>{formatDateTime(note.updatedAt || note.createdAt)}</span>
                      </div>
                      {editingNoteId === note.id ? (
                        <div className="mt-2 flex gap-2">
                          <input
                            type="text"
                            value={editingNoteText}
                            onChange={(e) => setEditingNoteText(e.target.value)}
                            className="input-corporate flex-1 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditedNote(note.id)}
                            className="btn-primary px-2.5 py-1 text-xs"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="btn-outline px-2.5 py-1 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="mt-1 flex items-start justify-between gap-2">
                          <p className="whitespace-pre-line text-[#1F2430]">{note.text}</p>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(note.id);
                              setEditingNoteText(note.text);
                            }}
                            className="shrink-0 text-[11px] font-medium text-[#315B85] hover:underline"
                          >
                            Edit
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reply Log */}
            <div className="space-y-3 rounded border border-[#E2E5EB] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#183153]">
                  Reply Management
                </p>
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.inquiryNumber}`)}`}
                  className="text-xs font-semibold text-[#D7262E] hover:underline"
                >
                  Open in Email Client
                </a>
              </div>
              <form onSubmit={handleLogReply} className="space-y-2">
                <input
                  type="text"
                  value={replySubject}
                  onChange={(e) => setReplySubject(e.target.value)}
                  placeholder={`Subject (default: Re: ${selected.inquiryNumber})`}
                  className="input-corporate text-xs"
                />
                <textarea
                  rows="2"
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Log reply summary or message sent to customer..."
                  className="input-corporate text-xs"
                />
                <button type="submit" disabled={savingAction || !replyMessage.trim()} className="btn-outline text-xs">
                  <Send className="h-3.5 w-3.5" />
                  <span>Record Reply</span>
                </button>
              </form>
              {Array.isArray(selected.adminReplies) && selected.adminReplies.length > 0 && (
                <div className="space-y-2">
                  {selected.adminReplies.map((rep) => (
                    <div key={rep.id} className="rounded border border-[#E2E5EB] bg-[#F4F5F7] p-2.5 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-[#5B6270]">
                        <span className="font-semibold text-[#183153]">{rep.subject}</span>
                        <span>{formatDateTime(rep.createdAt)}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-[#1F2430]">{rep.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-between gap-2 border-t border-[#E2E5EB] pt-4">
              <button
                type="button"
                disabled={savingAction}
                onClick={() => handleArchiveToggle(selected)}
                className="btn-outline text-xs"
              >
                {selected.isArchived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                <span>{selected.isArchived ? 'Restore Inquiry' : 'Archive Inquiry'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(selected)}
                className="inline-flex items-center gap-1.5 rounded border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Inquiry</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Confirm Inquiry Deletion" maxWidth="max-w-md">
        <p className="text-sm text-[#1F2430]">
          Are you sure you want to permanently delete inquiry <strong>{deleteTarget?.inquiryNumber}</strong> from{' '}
          <strong>{deleteTarget?.fullName}</strong>?
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => setDeleteTarget(null)} className="btn-outline">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Delete Inquiry
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminInquiriesPage;

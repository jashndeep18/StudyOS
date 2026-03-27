// src/pages/NotesPage.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { createNote, getNotes, deleteNote, toggleNoteFavorite } from '../services/db';
import { generateNotes } from '../services/ai';
import { Card, Btn, Input, TabBar, Spinner, Badge, Empty, ErrorBox, PageHeader } from '../components/ui';
import toast from 'react-hot-toast';

const TYPE_TABS = [
  { value: 'short',    label: '📋 Short Notes' },
  { value: 'bullet',   label: '• Bullet Summary' },
  { value: 'revision', label: '🔁 Revision Notes' },
];
const COLOR_MAP = { short: 'purple', bullet: 'green', revision: 'yellow' };

export default function NotesPage() {
  const { profile } = useAuth();
  const [topic,    setTopic]    = useState('');
  const [subject,  setSubject]  = useState('');
  const [type,     setType]     = useState('short');
  const [notes,    setNotes]    = useState([]);
  const [current,  setCurrent]  = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error,    setError]    = useState('');

  useEffect(() => {
    if (!profile?.id) return;
    getNotes(profile.id)
      .then(setNotes)
      .catch(err => setError(err.message))
      .finally(() => setFetching(false));
  }, [profile]);

  const generate = async () => {
    if (!topic.trim()) { toast.error('Enter a topic first!'); return; }
    setLoading(true); setError('');
    try {
      const content = await generateNotes({ topic: topic.trim(), type, subject: subject.trim() });
      const note    = await createNote({ userId: profile.id, topic: topic.trim(), subject: subject.trim(), type, content });
      setNotes(n => [note, ...n]);
      setCurrent(note);
      setTopic('');
      toast.success('Notes generated! 📝');
    } catch (err) {
      setError(err.message || 'Failed to generate notes');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this note?')) return;
    try {
      await deleteNote(id);
      setNotes(n => n.filter(x => x.id !== id));
      if (current?.id === id) setCurrent(null);
      toast.success('Note deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleFavorite = async (note, e) => {
    e.stopPropagation();
    try {
      await toggleNoteFavorite(note.id, !note.is_favorite);
      setNotes(n => n.map(x => x.id === note.id ? { ...x, is_favorite: !x.is_favorite } : x));
      if (current?.id === note.id) setCurrent(c => ({ ...c, is_favorite: !c.is_favorite }));
    } catch { toast.error('Failed to update'); }
  };

  if (fetching) return <Spinner text="Loading notes…" />;

  return (
    <div className="space-y-6 page-enter">
      <PageHeader title="Notes" accent="Generator" subtitle="AI-powered notes from any topic in seconds" />
      {error && <ErrorBox message={error} onRetry={() => setError('')} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — Generator + List */}
        <div className="space-y-4">
          <Card>
            <h2 className="font-syne font-bold text-base text-white mb-4">✍️ Generate Notes</h2>
            <div className="space-y-4">
              <Input label="Topic / Chapter" value={topic} onChange={e => setTopic(e.target.value)}
                placeholder="e.g. Photosynthesis" />
              <Input label="Subject (optional)" value={subject} onChange={e => setSubject(e.target.value)}
                placeholder="e.g. Biology" />
              <div>
                <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-2">Notes Type</label>
                <TabBar tabs={TYPE_TABS} active={type} onChange={setType} />
              </div>
              <Btn onClick={generate} loading={loading} fullWidth>
                {loading ? 'Generating…' : '📝 Generate Notes'}
              </Btn>
            </div>
          </Card>

          {/* Saved Notes List */}
          <Card>
            <h2 className="font-syne font-bold text-base text-white mb-3">
              📚 Saved Notes <span className="text-muted text-sm font-normal">({notes.length})</span>
            </h2>
            {notes.length === 0 ? (
              <p className="text-sm text-muted text-center py-6">No notes yet. Generate your first one!</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {notes.map(n => (
                  <div key={n.id} onClick={() => setCurrent(n)}
                    className={`flex items-center gap-2 p-3 rounded-xl cursor-pointer transition-all group ${current?.id === n.id ? 'bg-accent/10 border border-accent/20' : 'bg-surface2 border border-transparent hover:border-border'}`}>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white truncate">{n.topic}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Badge color={COLOR_MAP[n.type]}>{n.type}</Badge>
                        {n.subject && <span className="text-xs text-muted truncate">{n.subject}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={e => handleFavorite(n, e)}
                        className={`text-sm ${n.is_favorite ? 'text-accent4' : 'text-muted hover:text-accent4'} transition-colors`}>
                        {n.is_favorite ? '★' : '☆'}
                      </button>
                      <button onClick={e => handleDelete(n.id, e)}
                        className="text-muted hover:text-accent2 transition-colors text-sm ml-1">🗑</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right — Note Viewer */}
        <div className="lg:col-span-2">
          <Card className="h-full min-h-[400px] flex flex-col">
            {current ? (
              <>
                <div className="flex items-start justify-between mb-4 flex-shrink-0">
                  <div>
                    <h2 className="font-syne font-bold text-xl text-white">{current.topic}</h2>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Badge color={COLOR_MAP[current.type]}>{current.type}</Badge>
                      {current.subject && <Badge color="muted">{current.subject}</Badge>}
                      {current.is_favorite && <span className="text-accent4 text-sm">★ Favourite</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => navigator.clipboard.writeText(current.content).then(() => toast.success('Copied! 📋'))}
                      className="text-sm text-muted hover:text-accent transition-colors flex items-center gap-1">
                      📋 Copy
                    </button>
                  </div>
                </div>
                <div className="bg-surface2 rounded-xl p-5 flex-1 overflow-y-auto">
                  <pre className="text-sm whitespace-pre-wrap font-dm leading-relaxed text-white">{current.content}</pre>
                </div>
                <div className="text-xs text-muted mt-3 flex-shrink-0">
                  Generated {new Date(current.created_at).toLocaleString()}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <Empty icon="📝" title="Select or generate notes"
                  description="Your generated notes will appear here. Click any note from the list to view it." />
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

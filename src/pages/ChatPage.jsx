// src/pages/ChatPage.jsx — AI Chatbot with persistent conversation history
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getChatHistory, saveChatMessage, clearChatHistory } from '../services/db';
import { chatWithAI } from '../services/ai';
import { Card, Btn, Spinner, ErrorBox } from '../components/ui';
import toast from 'react-hot-toast';

export default function ChatPage() {
  const { profile }     = useAuth();
  const [messages, setMessages] = useState([]);  // { role, message, id, created_at }
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError]       = useState('');
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  // Load chat history on mount
  useEffect(() => {
    if (!profile?.id) return;
    getChatHistory(profile.id, 100)
      .then(setMessages)
      .catch(err => setError(err.message))
      .finally(() => setFetching(false));
  }, [profile]);

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    setError('');

    // Optimistically add user message
    const userMsg = { role: 'user', message: text, id: Date.now(), created_at: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      // Save user message to DB
      const savedUser = await saveChatMessage({ userId: profile.id, role: 'user', message: text });

      // Build conversation history for Claude (last 20 messages)
      const history = [...messages, userMsg].slice(-20).map(m => ({
        role:    m.role,
        content: m.message,
      }));

      // Call AI
      const aiResponse = await chatWithAI(history);

      // Save AI response to DB
      const savedAI = await saveChatMessage({ userId: profile.id, role: 'assistant', message: aiResponse });

      // Update messages with DB-saved versions
      setMessages(prev => [
        ...prev.filter(m => m.id !== userMsg.id),
        savedUser,
        savedAI,
      ]);
    } catch (err) {
      setError(err.message || 'Failed to get AI response');
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== userMsg.id));
      setInput(text); // restore input
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleClear = async () => {
    if (!window.confirm('Clear all chat history? This cannot be undone.')) return;
    try {
      await clearChatHistory(profile.id);
      setMessages([]);
      toast.success('Chat history cleared');
    } catch (err) {
      toast.error('Failed to clear history');
    }
  };

  const handleKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const suggestions = [
    'Explain Newton\'s Laws of Motion',
    'What is photosynthesis?',
    'Help me understand quadratic equations',
    'Explain the French Revolution briefly',
  ];

  if (fetching) return <Spinner text="Loading chat history…" />;

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] md:h-[calc(100vh-80px)] page-enter">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div>
          <h1 className="font-syne font-extrabold text-3xl text-white">
            AI <span className="text-accent">Chatbot</span>
          </h1>
          <p className="text-muted text-sm mt-1">Ask any academic question — I remember our conversation</p>
        </div>
        {messages.length > 0 && (
          <Btn onClick={handleClear} variant="ghost" size="sm">🗑 Clear Chat</Btn>
        )}
      </div>

      {error && <ErrorBox message={error} onRetry={() => setError('')} />}

      {/* Chat area */}
      <div className="flex-1 bg-surface border border-border rounded-2xl flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-6 py-8">
              <div className="text-6xl">🤖</div>
              <div className="text-center">
                <h3 className="font-syne font-bold text-xl text-white mb-2">StudyBot is ready!</h3>
                <p className="text-muted text-sm">Ask me anything about your studies</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                {suggestions.map(s => (
                  <button key={s} onClick={() => { setInput(s); inputRef.current?.focus(); }}
                    className="text-left p-3 bg-surface2 border border-border rounded-xl text-sm text-muted hover:border-accent/40 hover:text-white transition-all">
                    💬 {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg, i) => (
                <div key={msg.id || i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] px-4 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}`}>
                    {msg.role === 'assistant' && (
                      <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border">
                        <span className="text-xs">🤖</span>
                        <span className="text-xs font-semibold text-accent font-mono">StudyBot</span>
                      </div>
                    )}
                    <pre className="whitespace-pre-wrap font-dm text-sm">{msg.message}</pre>
                    <div className={`text-xs mt-1 ${msg.role === 'user' ? 'text-white/60 text-right' : 'text-muted'}`}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="chat-bubble-ai px-4 py-3 flex items-center gap-3">
                    <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full spin" />
                    <span className="text-sm text-muted font-mono">StudyBot is thinking…</span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {/* Input */}
        <div className="border-t border-border p-3 flex-shrink-0">
          <div className="flex gap-2 items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question… (Enter to send, Shift+Enter for new line)"
              rows={2}
              className="flex-1 bg-surface2 border border-border rounded-xl px-4 py-3 text-sm text-white placeholder:text-border outline-none resize-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/10"
            />
            <Btn onClick={sendMessage} loading={loading} disabled={!input.trim()} className="flex-shrink-0 h-12">
              Send →
            </Btn>
          </div>
          <p className="text-xs text-muted mt-1.5 pl-1">Press Enter to send · Shift+Enter for new line</p>
        </div>
      </div>
    </div>
  );
}

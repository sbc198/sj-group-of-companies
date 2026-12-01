import { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export function ChatbotWidget() {
  const { currentUser } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Welcome to SJ GROUP OF COMPANIES. Ask about our enterprise products, sandbox payments, orders, or divisions.',
    },
  ]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const nextHistory: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages,
          role: currentUser?.role || 'visitor',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'model', text: data.error || 'Assistant is currently unavailable.' },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: 'Unable to reach the support assistant right now.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open SJ Group Support Assistant"
          className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#0B1D3A] text-white border border-[#C9A227]/50 shadow-lg hover:bg-[#132c54] transition-colors text-sm font-medium whitespace-nowrap"
        >
          <MessageSquare className="w-4 h-4 text-[#D4AF37]" />
          <span>Enterprise Assistant</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[380px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[500px]">
          <div className="flex items-center justify-between px-4 py-3 bg-[#0B1D3A] text-white border-b border-[#C9A227]/30">
            <div>
              <p className="text-sm font-semibold">SJ Group Support</p>
              <p className="text-xs text-slate-300">Customer & Enterprise Desk</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-slate-950/60">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0B1D3A] text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-slate-500 dark:text-slate-400">Drafting response...</div>
            )}
          </div>

          <form
            onSubmit={sendMessage}
            className="flex items-center gap-2 p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about orders, payments, or divisions..."
              className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#C9A227]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-2.5 rounded-lg bg-[#0B1D3A] text-white hover:bg-[#132c54] disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4 text-[#D4AF37]" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

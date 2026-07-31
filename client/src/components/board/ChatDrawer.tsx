import React from 'react';
import type { LobbyChatMessage } from '../../../../shared/types';
import { Drawer } from './Drawer';

interface ChatDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: LobbyChatMessage[];
  draft: string;
  setDraft: (text: string) => void;
  onSend: () => void;
  endRef: React.RefObject<HTMLDivElement | null>;
  userId: string;
}

export const ChatDrawer: React.FC<ChatDrawerProps> = ({ open, onClose, messages, draft, setDraft, onSend, endRef, userId }) => (
  <Drawer open={open} onClose={onClose} title="Chat de la mesa" icon="💬">
    <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
      {messages.length === 0 ? (
        <p className="m-auto text-sm italic" style={{ color: 'rgba(201,168,76,0.4)' }}>
          Aún no hay mensajes. ¡Saluda a tu equipo!
        </p>
      ) : (
        messages.map((m, i) => {
          const isMe = m.senderId === userId;
          return (
            <div
              key={`${m.ts}-${i}`}
              className="max-w-[85%] px-3 py-2 rounded-xl text-sm"
              style={{
                alignSelf: isMe ? 'flex-end' : 'flex-start',
                background: isMe ? 'rgba(201,168,76,0.18)' : 'rgba(255,255,255,0.06)',
                color: 'var(--color-cream)'
              }}
            >
              <div className="text-[11px] mb-1 font-medium" style={{ color: 'rgba(201,168,76,0.6)' }}>
                {m.senderName}
                {isMe && ' (Tú)'}
              </div>
              <div className="whitespace-pre-wrap wrap-break-word">{m.text}</div>
            </div>
          );
        })
      )}
      <div ref={endRef} />
    </div>
    <div className="flex gap-2 p-3 border-t" style={{ borderColor: 'rgba(201,168,76,0.2)' }}>
      <input
        type="text"
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && onSend()}
        placeholder="Escribe un mensaje…"
        aria-label="Mensaje del chat"
        maxLength={500}
        className="flex-1 px-3 py-2.5 rounded-lg text-sm outline-none"
        style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(201,168,76,0.25)', color: 'var(--color-cream)' }}
      />
      <button
        type="button"
        onClick={onSend}
        className="px-4 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider"
        style={{ background: 'var(--color-gold)', color: '#1a1a1a' }}
      >
        Enviar
      </button>
    </div>
  </Drawer>
);

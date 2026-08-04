import React from 'react';

interface MainMenuProps {
  isConnected: boolean;
  error: string;
  playerName: string;
  setPlayerName: (name: string) => void;
  roomInput: string;
  setRoomInput: (room: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
}

const goldText = { color: 'var(--color-gold-light)' } as const;
const inputStyle = { background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(201,168,76,0.25)', color: 'var(--color-cream)' } as const;

export const MainMenu: React.FC<MainMenuProps> = ({
  isConnected,
  error,
  playerName,
  setPlayerName,
  roomInput,
  setRoomInput,
  onCreateRoom,
  onJoinRoom
}) => {
  return (
    <div className="table-screen flex flex-col items-center justify-center p-6" style={{ minHeight: '80vh' }}>
      <div
        className="max-w-md w-full p-8 rounded-3xl shadow-2xl"
        style={{ background: 'var(--color-mahogany-light)', border: '1px solid rgba(201,168,76,0.35)' }}
      >
        <div className="text-center mb-8">
          <h1 className="font-display text-5xl font-black tracking-tight mb-2" style={goldText}>
            Who's the Killer? <span className="inline-block hover:rotate-12 transition-transform">🕵️‍♂️</span>
          </h1>
          <p className="text-sm" style={{ color: 'rgba(245,237,216,0.7)' }}>Resuelve el misterio antes que los demás.</p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl" style={{ background: 'rgba(176,32,32,0.15)', borderLeft: '4px solid #b02020' }}>
            <div className="flex items-center gap-3">
              <span className="text-xl">⚠️</span>
              <p className="font-bold text-sm" style={{ color: '#f87171' }}>{error}</p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label className="font-display text-xs font-black uppercase tracking-widest ml-1" style={{ color: 'rgba(201,168,76,0.7)' }}>
              Tu Nombre de Detective
            </label>
            <input
              type="text"
              placeholder="Ej: Juli"
              value={playerName}
              onChange={e => setPlayerName(e.target.value)}
              className="w-full p-4 rounded-xl outline-none font-bold transition-all"
              style={inputStyle}
              maxLength={15}
            />
          </div>

          <button
            onClick={onCreateRoom}
            disabled={!isConnected || !playerName}
            className="w-full py-4 rounded-xl font-display font-black uppercase tracking-widest transition-colors mt-2 disabled:cursor-not-allowed"
            style={
              !isConnected || !playerName
                ? { background: 'rgba(201,168,76,0.15)', color: 'rgba(245,237,216,0.4)' }
                : { background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))', color: '#1a1a1a' }
            }
          >
            Crear Nueva Mesa
          </button>

          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t" style={{ borderColor: 'rgba(201,168,76,0.2)' }}></div>
            <span className="font-display flex-shrink-0 mx-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(201,168,76,0.5)' }}>
              o únete a una
            </span>
            <div className="flex-grow border-t" style={{ borderColor: 'rgba(201,168,76,0.2)' }}></div>
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              placeholder="CÓDIGO"
              value={roomInput}
              onChange={e => setRoomInput(e.target.value.toUpperCase())}
              className="flex-[1.5] p-4 rounded-xl outline-none font-black text-center uppercase tracking-widest transition-all"
              style={inputStyle}
              maxLength={4}
            />
            <button
              onClick={onJoinRoom}
              disabled={!isConnected || !playerName || !roomInput}
              className="flex-1 py-4 rounded-xl font-display font-black uppercase tracking-widest transition-colors disabled:cursor-not-allowed"
              style={
                !isConnected || !playerName || !roomInput
                  ? { background: 'rgba(201,168,76,0.15)', color: 'rgba(245,237,216,0.4)' }
                  : { background: 'rgba(201,168,76,0.15)', color: 'var(--color-gold-light)', border: '1px solid rgba(201,168,76,0.4)' }
              }
            >
              Entrar
            </button>
          </div>
        </div>

        <div className="mt-8 text-center flex items-center justify-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={
              isConnected
                ? { background: '#4ade80', boxShadow: '0 0 8px rgba(74,222,128,0.6)' }
                : { background: '#f87171', boxShadow: '0 0 8px rgba(244,63,94,0.6)' }
            }
          ></div>
          <span className="font-display text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(245,237,216,0.5)' }}>
            {isConnected ? 'Conectado al servidor' : 'Desconectado'}
          </span>
        </div>
      </div>
    </div>
  );
}

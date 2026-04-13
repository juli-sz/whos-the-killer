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
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-2xl border border-slate-200">
        
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter mb-2">
            Who's the Killer? <span className="inline-block hover:rotate-12 transition-transform">🕵️‍♂️</span>
          </h1>
          <p className="text-slate-500 font-medium">Resuelve el misterio antes que los demás.</p>
        </div>

        {/* CARTEL DE ERROR / EXPULSIÓN */}
        {error && (
          <div className="mb-6 p-4 bg-rose-50 border-l-4 border-rose-500 rounded-r-xl shadow-sm animate-bounce-short">
            <div className="flex items-center gap-3">
              <span className="text-rose-500 text-xl">⚠️</span>
              <p className="text-rose-700 font-bold text-sm">{error}</p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">
              Tu Nombre de Detective
            </label>
            <input 
              type="text" 
              placeholder="Ej: Juli" 
              value={playerName} 
              onChange={e => setPlayerName(e.target.value)}
              className="w-full p-4 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:bg-white outline-none font-bold text-slate-800 transition-all shadow-inner"
              maxLength={15}
            />
          </div>

          <button 
            onClick={onCreateRoom} 
            disabled={!isConnected || !playerName}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black rounded-xl shadow-md transition-colors uppercase tracking-widest mt-2"
          >
            Crear Nueva Mesa
          </button>

          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink-0 mx-4 text-slate-400 text-xs font-bold uppercase tracking-widest">o únete a una</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          <div className="flex gap-3">
            <input 
              type="text" 
              placeholder="CÓDIGO" 
              value={roomInput} 
              onChange={e => setRoomInput(e.target.value.toUpperCase())}
              className="flex-[1.5] p-4 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:bg-white outline-none font-black text-slate-800 text-center uppercase tracking-widest transition-all shadow-inner"
              maxLength={4}
            />
            <button 
              onClick={onJoinRoom} 
              disabled={!isConnected || !playerName || !roomInput}
              className="flex-1 py-4 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black rounded-xl shadow-md transition-colors uppercase tracking-widest"
            >
              Entrar
            </button>
          </div>
        </div>

        {/* Indicador de conexión al servidor */}
        <div className="mt-8 text-center flex items-center justify-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)] animate-pulse'}`}></div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            {isConnected ? 'Conectado al servidor' : 'Desconectado'}
          </span>
        </div>

      </div>
    </div>
  );
}
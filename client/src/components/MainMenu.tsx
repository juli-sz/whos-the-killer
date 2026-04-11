import React from 'react';

interface MainMenuProps {
  isConnected: boolean;
  error: string;
  playerName: string;
  setPlayerName: (name: string) => void;
  roomInput: string;
  setRoomInput: (input: string) => void;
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
  onJoinRoom,
}) => {
  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '500px', margin: '0 auto' }}>
      <h1>Who's the Killer? 🕵️‍♂️</h1>
      <p style={{ color: isConnected ? 'green' : 'red', fontWeight: 'bold' }}>
        {isConnected ? "🟢 Servidor Conectado" : "🔴 Conectando al servidor..."}
      </p>
      {error && (
        <p style={{ color: 'red', backgroundColor: '#ffebee', padding: '10px', borderRadius: '4px' }}>
          {error}
        </p>
      )}
      
      <div style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <input 
          type="text" 
          placeholder="Tu Nombre de Detective" 
          value={playerName} 
          onChange={(e) => setPlayerName(e.target.value)} 
          style={{ padding: '12px', borderRadius: '4px', border: '1px solid #ccc' }} 
        />
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <button 
          onClick={onCreateRoom} 
          style={{ padding: '12px', backgroundColor: '#1976d2', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '1.1rem' }}
        >
          Crear Nueva Mesa
        </button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: '#ccc' }}></div>
          <span style={{ color: '#666' }}>o</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: '#ccc' }}></div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <input 
            type="text" 
            placeholder="Código de la mesa" 
            value={roomInput} 
            onChange={(e) => setRoomInput(e.target.value)} 
            style={{ padding: '12px', flex: 1, borderRadius: '4px', border: '1px solid #ccc', textTransform: 'uppercase' }} 
          />
          <button 
            onClick={onJoinRoom} 
            style={{ padding: '12px 24px', backgroundColor: '#2e7d32', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Unirse
          </button>
        </div>
      </div>
    </div>
  );
};
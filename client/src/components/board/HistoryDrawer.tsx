import React from 'react';
import type { ActionLog } from '../../hooks/useGameSocket';
import { Drawer } from './Drawer';

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  logs: ActionLog[];
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({ open, onClose, logs }) => (
  <Drawer open={open} onClose={onClose} title="Historial de Acusaciones" icon="📜">
    <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
      {logs.length === 0 ? (
        <p className="m-auto text-sm italic text-center" style={{ color: 'rgba(201,168,76,0.4)' }}>
          Sin actividad reciente en la escena del crimen.
        </p>
      ) : (
        [...logs].reverse().map(log => (
          <div
            key={log.id}
            className="p-3 rounded-xl text-sm leading-relaxed whitespace-pre-wrap"
            style={{
              background: log.type === 'success' ? 'rgba(74,222,128,0.12)' : 'rgba(255,255,255,0.05)',
              border: `1px solid ${log.type === 'success' ? 'rgba(74,222,128,0.35)' : 'rgba(201,168,76,0.2)'}`,
              color: 'var(--color-cream)'
            }}
          >
            {log.text}
          </div>
        ))
      )}
    </div>
  </Drawer>
);

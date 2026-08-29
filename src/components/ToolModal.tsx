import React from 'react';
import { ExternalLink, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { ToolCallLog } from '../services/liveSession';

interface ToolModalProps {
  logs: ToolCallLog[];
  onClearLogs: () => void;
}

export const ToolModal: React.FC<ToolModalProps> = ({ logs, onClearLogs }) => {
  if (logs.length === 0) return null;

  return (
    <div className="w-full max-w-md mx-auto px-4 my-3">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 backdrop-blur-md shadow-xl">
        <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-800">
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-300">
            <ExternalLink className="w-3.5 h-3.5 text-pink-400" />
            <span>Browser Tool Execution</span>
          </div>
          <button
            onClick={onClearLogs}
            className="text-[10px] text-slate-400 hover:text-slate-200 transition-colors uppercase font-medium"
          >
            Clear
          </button>
        </div>

        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
          {logs.map((log) => (
            <div
              key={log.id}
              className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/80 flex items-start justify-between text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-bold text-pink-400">{log.name}</span>
                  <span className="text-[10px] text-slate-500">{log.timestamp}</span>
                </div>
                {log.args.url ? (
                  <p className="text-slate-300 truncate max-w-[220px] font-mono text-[11px]">
                    {String(log.args.url)}
                  </p>
                ) : null}
                {log.result ? (
                  <p className="text-slate-400 truncate max-w-[220px] font-mono text-[10px]">
                    {typeof log.result === 'string' ? log.result : JSON.stringify(log.result)}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center space-x-1 pl-2">
                {log.status === 'executing' && (
                  <span className="flex items-center text-amber-400 text-[11px]">
                    <Clock className="w-3.5 h-3.5 animate-spin mr-1" />
                    Executing
                  </span>
                )}
                {log.status === 'completed' && (
                  <span className="flex items-center text-emerald-400 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                    Opened
                  </span>
                )}
                {log.status === 'error' && (
                  <span className="flex items-center text-red-400 text-[11px]">
                    <AlertCircle className="w-3.5 h-3.5 mr-1" />
                    Error
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

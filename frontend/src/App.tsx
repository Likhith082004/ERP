import React from 'react';

export default function App() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-900 text-slate-100 p-4">
      <div className="max-w-md w-full p-8 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 text-center">
        <h1 className="text-3xl font-bold text-indigo-400 mb-2">ERP Enterprise Portal</h1>
        <p className="text-slate-400 text-sm mb-6">Phase 1 Initialized Successfully</p>
        <div className="inline-block bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-4 py-2 rounded-lg font-mono text-xs">
          Status: Ready for Authentication & API Integration
        </div>
      </div>
    </div>
  );
}

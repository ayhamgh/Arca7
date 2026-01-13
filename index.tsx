
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';

// نستخدم محاولة/خطأ لضمان أننا سنعرض شيئاً ما للمستخدم دائماً
async function boot() {
  const rootElement = document.getElementById('root');
  if (!rootElement) return;

  try {
    console.log("ARKAN: Launching UI...");
    const root = ReactDOM.createRoot(rootElement);
    root.render(<App />);
    console.log("ARKAN: UI Rendered");
  } catch (err) {
    console.error("ARKAN Boot Failure:", err);
    rootElement.innerHTML = `
      <div style="background:black; color:white; padding:40px; text-align:center;">
        <h2>فشل بدء التطبيق</h2>
        <p>${err instanceof Error ? err.message : 'Unknown Error'}</p>
      </div>
    `;
  }
}

// البدء فوراً
boot();

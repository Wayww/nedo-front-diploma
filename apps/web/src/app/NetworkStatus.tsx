import { useSyncExternalStore } from 'react'
function subscribe(callback:()=>void) { window.addEventListener('online',callback); window.addEventListener('offline',callback); return ()=>{window.removeEventListener('online',callback);window.removeEventListener('offline',callback)} }
export function NetworkStatus() { const online=useSyncExternalStore(subscribe,()=>navigator.onLine,()=>true); return online ? null : <div className="network-status" role="status">Нет подключения к сети. Новые данные могут быть недоступны.</div> }

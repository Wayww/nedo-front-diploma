export function CachedDataNotice({ retry, pending }: { retry: () => void; pending: boolean }) {
  return <div className="flow-card" role="status">
    <p>Не удалось обновить данные. Показан последний загруженный срез.</p>
    <button type="button" disabled={pending} onClick={retry}>{pending ? 'Обновляем…' : 'Обновить'}</button>
  </div>
}

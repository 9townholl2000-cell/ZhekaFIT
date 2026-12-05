export function Loading({ rows = 3 }) {
  return (
    <div className="skeleton" aria-busy="true" aria-label="Загружаем данные">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton__row" />
      ))}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="error-state" role="alert">
      <p>{error?.message || 'Не удалось загрузить данные'}</p>
      <button type="button" className="btn btn--ghost" onClick={onRetry}>
        Загрузить ещё раз
      </button>
    </div>
  );
}

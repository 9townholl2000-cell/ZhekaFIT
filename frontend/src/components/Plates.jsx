import { INTENSITY } from '../lib/format';

// Интенсивность показываем как блины на грифе: зелёный 10 кг, жёлтый 15, синий 20, красный 25
export function Plates({ level, showLabel = true }) {
  const info = INTENSITY[level];
  return (
    <span className="plates" title={`Интенсивность: ${info.label.toLowerCase()}`}>
      <span className="plates__bar" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`plates__plate${i <= level ? ' is-on' : ''}`}
            style={i <= level ? { background: INTENSITY[i].color } : undefined}
          />
        ))}
      </span>
      {showLabel ? <span className="plates__label">{info.label}</span> : <span className="sr-only">{info.label}</span>}
    </span>
  );
}

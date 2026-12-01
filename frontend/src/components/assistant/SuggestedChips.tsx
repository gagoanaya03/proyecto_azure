interface SuggestedChipsProps {
  disabled: boolean;
  onSelect: (prompt: string) => void;
}

const QUICK_CHIPS = [
  'Dame el resumen ejecutivo de decisiones urgentes de hoy',
  'Tengo una tarea nueva de 10 h en Desarrollo, ¿a quién se la asigno?',
  '¿A quién puedo pasar carga de ACT-101 para bajar el riesgo?',
];

export function SuggestedChips({ disabled, onSelect }: SuggestedChipsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {QUICK_CHIPS.map((chip) => (
        <button
          key={chip}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(chip)}
          className="btn-tactile rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-800 disabled:opacity-50"
        >
          {chip}
        </button>
      ))}
    </div>
  );
}

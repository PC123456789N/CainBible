export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className="flex w-full cursor-pointer items-center justify-between gap-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700">
      <span>{label}</span>
      <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full border border-red-900 transition-colors motion-reduce:transition-none ${checked ? 'bg-red-900' : 'bg-stone-200'}`}>
        <span className={`absolute top-0.5 left-0.5 size-4.5 rounded-full transition-transform motion-reduce:transition-none ${checked ? 'translate-x-5 bg-amber-50' : 'bg-stone-500'}`} />
      </span>
    </button>
  )
}
/**
 * Sotto md: dice quali campi mancano finché il pulsante di conferma del form è
 * spento. `campi` = [compilato, nome del campo].
 */
export default function CampiMancanti({ campi }: { campi: [compilato: unknown, nome: string][] }) {
  const mancano = campi.filter(([ok]) => !ok).map(([, nome]) => nome);
  if (!mancano.length) return null;
  return (
    <p role="status" className="md:hidden text-xs font-medium text-center text-ink-soft dark:text-slate-300">
      {mancano.length === 1 ? 'Manca' : 'Mancano'}: {mancano.join(', ')}
    </p>
  );
}

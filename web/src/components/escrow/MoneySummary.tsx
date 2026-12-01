import {money, type Totals} from '../../lib/escrow/design-model';
export function MoneySummary({totals:t}: {totals:Totals}) {
  const cells = [['Contract total',t.contractTotal],['In escrow now',t.held],['Released to provider',t.released],['Still to fund',t.stillToFund]] as const;
  return <section aria-label="Agreement money summary">
    <dl className="ze-money">{cells.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl>
    {t.returned>0n && <p>Returned to client: {money(t.returned)}</p>}
    {t.noLongerPayable>0n && <p>No longer payable: {money(t.noLongerPayable)}</p>}
  </section>;
}

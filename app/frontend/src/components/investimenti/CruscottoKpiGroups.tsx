import React from 'react';
import { Wallet, TrendingUp, Award, Coins } from 'lucide-react';
import KpiInvestimenti from './KpiInvestimenti';
import { euroSegno } from '../telefono/investimenti';

// Le 4 card in alto del Cruscotto, la visione generale: quanto ho, quanto ho guadagnato in tutto e
// nell'anno scelto, quanto ho versato. Il dettaglio di come rendono i soldi sta in Rendimenti.
interface CruscottoKpiGroupsProps {
  CRUSCOTTO_GENERALE: any;
  CRUSCOTTO_ANNO: any;
  calculatedRendimentoAnnuo: number | undefined;
  globalSelectedYear: string;
  cruscottoRows: any[];
  formatEuro: (val: any) => string;
  lastValidRendimento: any;
  investitoMeseCorrente: number;
  portafoglioStimatoAttuale: number;
}

export default function CruscottoKpiGroups({
  CRUSCOTTO_GENERALE,
  CRUSCOTTO_ANNO,
  calculatedRendimentoAnnuo,
  globalSelectedYear,
  cruscottoRows,
  formatEuro,
  lastValidRendimento,
  investitoMeseCorrente,
  portafoglioStimatoAttuale
}: CruscottoKpiGroupsProps) {
  const annoPrima = Number(globalSelectedYear) - 1;
  const rigaPrima = cruscottoRows.find((r: any) => Number(r.anno) === annoPrima);
  const versato = (riga: any) => Number(riga?.azioniInvestitoAnno || 0) + Number(riga?.obbligazioniInvestitoAnno || 0) + Number(riga?.monetariInvestitoAnno || 0);

  return (
    <KpiInvestimenti voci={[
      { titolo: 'Portafoglio attuale', icona: Wallet, valore: portafoglioStimatoAttuale,
        sotto: 'Versato in tutto', sottoValore: formatEuro(investitoMeseCorrente) },
      { titolo: 'Guadagno totale', icona: TrendingUp, valore: CRUSCOTTO_GENERALE.rendimentoCumulativoEuro, conSegno: true,
        percentuale: lastValidRendimento?.rendimentoCumulativoPerc,
        sotto: `Ultimo mese, ${lastValidRendimento?.mese || 'N/D'}`, sottoValore: euroSegno(Number(lastValidRendimento?.rendimentoMensileEuro || 0)) },
      { titolo: `Guadagno ${globalSelectedYear}`, icona: Award, valore: CRUSCOTTO_ANNO.rendimentoAnnualeEuro, conSegno: true,
        percentuale: calculatedRendimentoAnnuo,
        sotto: `Nel ${annoPrima}`, sottoValore: rigaPrima ? euroSegno(Number(rigaPrima.rendimentoAnnualeEuro || 0)) : '—' },
      { titolo: `Versato ${globalSelectedYear}`, icona: Coins, valore: versato(CRUSCOTTO_ANNO),
        sotto: `Nel ${annoPrima}`, sottoValore: rigaPrima ? formatEuro(versato(rigaPrima)) : '—' },
    ]} />
  );
}

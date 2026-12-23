import React from 'react';
import { Wallet, TrendingUp, Award, Coins } from 'lucide-react';
import KpiInvestimenti from './KpiInvestimenti';

// Le 4 card in alto del Cruscotto: i numeri di sempre (e dell'anno scelto), con il mese sotto.
interface CruscottoKpiGroupsProps {
  CRUSCOTTO_GENERALE: any;
  CRUSCOTTO_ANNO: any;
  calculatedRendimentoAnnuo: number | undefined;
  elapsedMonthsForSelectedYear: number;
  globalSelectedYear: string;
  cruscottoRows: any[];
  formatEuro: (val: any) => string;
  formatPercent: (val: any) => string;
  lastValidRendimento: any;
  investitoMeseCorrente: number;
  portafoglioStimatoAttuale: number;
  contributoMeseCorrente: number;
}

export default function CruscottoKpiGroups({
  CRUSCOTTO_GENERALE,
  CRUSCOTTO_ANNO,
  calculatedRendimentoAnnuo,
  elapsedMonthsForSelectedYear,
  globalSelectedYear,
  cruscottoRows,
  formatEuro,
  formatPercent,
  lastValidRendimento,
  investitoMeseCorrente,
  portafoglioStimatoAttuale,
  contributoMeseCorrente
}: CruscottoKpiGroupsProps) {
  const previousYearRow = cruscottoRows.find((r: any) => Number(r.anno) === Number(globalSelectedYear) - 1);
  const contributo = (riga: any) => Number(riga?.azioniInvestitoAnno || 0) + Number(riga?.obbligazioniInvestitoAnno || 0) + Number(riga?.monetariInvestitoAnno || 0);
  const annoPrima = contributo(previousYearRow);

  return (
    <KpiInvestimenti voci={[
      { titolo: 'Portafoglio attuale', icona: Wallet, valore: portafoglioStimatoAttuale,
        percentuale: lastValidRendimento?.rendimentoMensilePerc, sotto: 'Investito', sottoValore: formatEuro(investitoMeseCorrente) },
      { titolo: 'Plusvalenza cumulata', icona: TrendingUp, valore: CRUSCOTTO_GENERALE.rendimentoCumulativoEuro, conSegno: true,
        esito: [lastValidRendimento?.rendimentoCumulativoPerc, 15],
        percentuale: lastValidRendimento?.rendimentoCumulativoPerc, sotto: `Nel mese ${lastValidRendimento?.mese || ''}`, sottoValore: formatEuro(lastValidRendimento?.rendimentoMensileEuro) },
      { titolo: `Rendimento ${globalSelectedYear}`, icona: Award, valore: CRUSCOTTO_ANNO.rendimentoAnnualeEuro, conSegno: true,
        esito: [calculatedRendimentoAnnuo, 8],
        percentuale: calculatedRendimentoAnnuo, sotto: `Media mensile (${elapsedMonthsForSelectedYear}m)`, sottoValore: formatPercent(CRUSCOTTO_ANNO.rendimentoMedioMensilePerc) },
      // Il riquadrino confronta il contributo con quello dell'anno prima.
      { titolo: `Contributo ${globalSelectedYear}`, icona: Coins, valore: contributo(CRUSCOTTO_ANNO),
        esito: [annoPrima > 0 ? (contributo(CRUSCOTTO_ANNO) / annoPrima - 1) * 100 : undefined, 20],
        percentuale: annoPrima > 0 ? (contributo(CRUSCOTTO_ANNO) / annoPrima - 1) * 100 : undefined, sotto: 'Versato nel mese', sottoValore: formatEuro(contributoMeseCorrente) },
    ]} />
  );
}

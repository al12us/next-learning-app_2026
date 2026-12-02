export type CalculatorMode = 'math' | 'converter' | 'financial';
export type FinancialSubMode = 'invest' | 'credit' | 'inflation' | 'currency' | 'budget';
export type CurrencyCode = 'RON' | 'EUR' | 'USD' | 'GBP' | 'CHF';
export type Timeframe = '7d' | '30d' | '1y';

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
}

export interface RatePoint {
  label: string;
  val: number;
}

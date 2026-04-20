export type StockTick = {
  symbol: string;
  price: number;
  change: number;
};

export type TickMessage = {
  type: string;
  data: StockTick[];
};

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

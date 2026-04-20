use std::time::Duration;

use rand::{rngs::StdRng, Rng, SeedableRng};
use tokio::{sync::broadcast, time::sleep};

use crate::models::{StockTick, TickMessage};

const MIN_DELAY_MS: u64 = 10;
const MAX_DELAY_MS: u64 = 25;

#[derive(Debug, Clone)]
struct StockState {
    symbol: &'static str,
    price: f64,
}

pub struct MarketSimulator {
    stocks: Vec<StockState>,
}

impl MarketSimulator {
    pub fn new() -> Self {
        Self {
            stocks: vec![
                StockState {
                    symbol: "TCS",
                    price: 3821.45,
                },
                StockState {
                    symbol: "INFY",
                    price: 1498.20,
                },
                StockState {
                    symbol: "RELIANCE",
                    price: 2941.10,
                },
                StockState {
                    symbol: "HDFCBANK",
                    price: 1674.80,
                },
                StockState {
                    symbol: "ICICIBANK",
                    price: 1129.35,
                },
                StockState {
                    symbol: "SBIN",
                    price: 812.60,
                },
                StockState {
                    symbol: "BHARTIARTL",
                    price: 1365.90,
                },
                StockState {
                    symbol: "LT",
                    price: 3728.50,
                },
                StockState {
                    symbol: "HINDUNILVR",
                    price: 2410.75,
                },
                StockState {
                    symbol: "ITC",
                    price: 428.15,
                },
            ],
        }
    }

    pub async fn run(mut self, tx: broadcast::Sender<TickMessage>) {
        let mut rng = StdRng::from_os_rng();

        loop {
            let index = rng.random_range(0..self.stocks.len());
            let stock = &mut self.stocks[index];

            // Use a small random walk so prices feel live but stable.
            let change = rng.random_range(-5.0..=5.0);
            stock.price = (stock.price + change).max(1.0);

            let tick = StockTick {
                symbol: stock.symbol.to_string(),
                price: round_to_2(stock.price),
                change: round_to_2(change),
            };

            let message = TickMessage::from_tick(tick);

            if tx.send(message).is_err() {
                println!("market: no active websocket subscribers right now");
            }

            let delay_ms = rng.random_range(MIN_DELAY_MS..=MAX_DELAY_MS);
            sleep(Duration::from_millis(delay_ms)).await;
        }
    }
}

fn round_to_2(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

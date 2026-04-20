use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StockTick {
    pub symbol: String,
    pub price: f64,
    pub change: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TickMessage {
    #[serde(rename = "type")]
    pub message_type: String,
    pub data: Vec<StockTick>,
}

impl TickMessage {
    pub fn from_tick(tick: StockTick) -> Self {
        Self {
            message_type: "TICK".to_string(),
            data: vec![tick],
        }
    }
}

#[derive(Debug, Deserialize)]
pub struct ClientSubscription {
    pub symbols: Vec<String>,
}

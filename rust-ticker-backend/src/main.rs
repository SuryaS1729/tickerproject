mod market;
mod models;
mod ws;

use std::net::SocketAddr;

use axum::{extract::State, response::IntoResponse, routing::get, Router};
use tokio::sync::broadcast;

use crate::{market::MarketSimulator, models::TickMessage, ws::ws_handler};

#[derive(Clone)]
pub struct AppState {
    pub tx: broadcast::Sender<TickMessage>,
}

#[tokio::main]
async fn main() {
    let (tx, _) = broadcast::channel(1_024);
    let app_state = AppState { tx: tx.clone() };

    tokio::spawn(async move {
        let simulator = MarketSimulator::new();
        simulator.run(tx).await;
    });

    let app = Router::new()
        .route("/", get(healthcheck))
        .route("/ws", get(ws_handler))
        .with_state(app_state);

    let addr = SocketAddr::from(([0, 0, 0, 0], 8080));
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("failed to bind TCP listener");

    println!("stock ticker server listening on http://{addr}");
    println!("websocket endpoint available at ws://{addr}/ws");

    axum::serve(listener, app)
        .await
        .expect("axum server exited unexpectedly");
}

async fn healthcheck(State(_state): State<AppState>) -> impl IntoResponse {
    "stock ticker backend is running"
}

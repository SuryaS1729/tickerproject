use std::{collections::HashSet, sync::Arc};

use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        State,
    },
    response::IntoResponse,
};
use futures::{sink::SinkExt, stream::StreamExt};
use tokio::sync::{broadcast, RwLock};

use crate::{
    models::{ClientSubscription, TickMessage},
    AppState,
};

pub async fn ws_handler(ws: WebSocketUpgrade, State(state): State<AppState>) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, state))
}

async fn handle_socket(socket: WebSocket, state: AppState) {
    println!("ws: client connected");

    let mut rx = state.tx.subscribe();
    let subscriptions = Arc::new(RwLock::new(HashSet::<String>::new()));
    let (mut sender, mut receiver) = socket.split();

    let receive_subscriptions = Arc::clone(&subscriptions);
    let mut receive_task = tokio::spawn(async move {
        while let Some(result) = receiver.next().await {
            match result {
                Ok(Message::Text(text)) => {
                    match serde_json::from_str::<ClientSubscription>(&text) {
                        Ok(request) => {
                            let normalized = request
                                .symbols
                                .into_iter()
                                .map(|symbol| symbol.trim().to_uppercase())
                                .filter(|symbol| !symbol.is_empty())
                                .collect::<HashSet<_>>();

                            let mut guard = receive_subscriptions.write().await;
                            *guard = normalized;
                            println!("ws: updated client subscription");
                        }
                        Err(err) => {
                            println!("ws: ignoring invalid subscription payload: {err}");
                        }
                    }
                }
                Ok(Message::Close(_)) => break,
                Ok(Message::Ping(_)) | Ok(Message::Pong(_)) | Ok(Message::Binary(_)) => {}
                Err(err) => {
                    println!("ws: receive error: {err}");
                    break;
                }
            }
        }
    });

    let send_subscriptions = Arc::clone(&subscriptions);
    let mut send_task = tokio::spawn(async move {
        loop {
            match rx.recv().await {
                Ok(message) => {
                    if should_skip_message(&message, &send_subscriptions).await {
                        continue;
                    }

                    let payload = match serde_json::to_string(&message) {
                        Ok(json) => json,
                        Err(err) => {
                            println!("ws: serialization error: {err}");
                            continue;
                        }
                    };

                    if sender.send(Message::Text(payload.into())).await.is_err() {
                        break;
                    }
                }
                Err(broadcast::error::RecvError::Lagged(skipped)) => {
                    println!("ws: client lagged and skipped {skipped} messages");
                }
                Err(broadcast::error::RecvError::Closed) => {
                    println!("ws: broadcast channel closed");
                    break;
                }
            }
        }
    });

    tokio::select! {
        _ = &mut receive_task => send_task.abort(),
        _ = &mut send_task => receive_task.abort(),
    }

    println!("ws: client disconnected");
}

async fn should_skip_message(
    message: &TickMessage,
    subscriptions: &Arc<RwLock<HashSet<String>>>,
) -> bool {
    let guard = subscriptions.read().await;

    if guard.is_empty() {
        return false;
    }

    !message
        .data
        .iter()
        .any(|tick| guard.contains(&tick.symbol.to_uppercase()))
}

import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LineGraph, type GraphPoint } from 'react-native-graph';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MARKET_SYMBOLS } from '@/constants/market';
import { useStockTicker } from '@/hooks/use-stock-ticker';

const STATUS_LABELS = {
  connected: 'Live',
  connecting: 'Connecting',
  disconnected: 'Reconnecting',
  error: 'Offline',
} as const;

export default function HomeScreen() {
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>([...MARKET_SYMBOLS]);
  const [focusedSymbol, setFocusedSymbol] = useState<string>(MARKET_SYMBOLS[0]);
  const [selectedGraphPoint, setSelectedGraphPoint] = useState<GraphPoint | null>(null);
  const { ticks, history, status, error } = useStockTicker(selectedSymbols);

  const marketSummary = useMemo(() => {
    const advances = ticks.filter((tick) => tick.change > 0).length;
    const declines = ticks.filter((tick) => tick.change < 0).length;

    return {
      advances,
      declines,
      tracked: selectedSymbols.length,
    };
  }, [selectedSymbols.length, ticks]);

  useEffect(() => {
    if (!selectedSymbols.includes(focusedSymbol)) {
      setFocusedSymbol(selectedSymbols[0] ?? MARKET_SYMBOLS[0]);
      setSelectedGraphPoint(null);
    }
  }, [focusedSymbol, selectedSymbols]);

  const focusedTick = ticks.find((tick) => tick.symbol === focusedSymbol) ?? null;
  const focusedHistory = history[focusedSymbol] ?? [];
  const visiblePrice = selectedGraphPoint?.value ?? focusedTick?.price ?? 0;
  const chartHigh = focusedHistory.reduce(
    (highest, point) => (point.value > highest ? point.value : highest),
    Number.NEGATIVE_INFINITY
  );
  const chartLow = focusedHistory.reduce(
    (lowest, point) => (point.value < lowest ? point.value : lowest),
    Number.POSITIVE_INFINITY
  );

  const toggleSymbol = (symbol: string) => {
    setSelectedSymbols((current) => {
      if (current.includes(symbol)) {
        if (current.length === 1) {
          return current;
        }

        return current.filter((entry) => entry !== symbol);
      }

      return [...current, symbol];
    });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedView style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroCopy}>
              <ThemedText style={styles.eyebrow}>Realtime NSE-style simulator</ThemedText>
              <ThemedText type="title" style={styles.heroTitle}>
                Market Pulse
              </ThemedText>
              <ThemedText style={styles.heroSubtitle}>
                Streaming stock ticks from the Rust backend over websockets.
              </ThemedText>
            </View>
            <View style={[styles.statusPill, styles[`status_${status}`]]}>
              <ThemedText style={styles.statusText}>{STATUS_LABELS[status]}</ThemedText>
            </View>
          </View>

          <View style={styles.summaryRow}>
            <SummaryTile label="Tracking" value={`${marketSummary.tracked}`} accent="#1D4ED8" />
            <SummaryTile label="Advances" value={`${marketSummary.advances}`} accent="#0F9D58" />
            <SummaryTile label="Declines" value={`${marketSummary.declines}`} accent="#D93025" />
          </View>

          {error ? <ThemedText style={styles.errorText}>{error}</ThemedText> : null}
        </ThemedView>

        <View style={styles.sectionHeader}>
          <ThemedText type="subtitle">Watchlist</ThemedText>
          <ThemedText style={styles.sectionMeta}>Tap to subscribe or mute symbols</ThemedText>
        </View>

        <View style={styles.chipGrid}>
          {MARKET_SYMBOLS.map((symbol) => {
            const isSelected = selectedSymbols.includes(symbol);

            return (
              <Pressable
                key={symbol}
                onPress={() => toggleSymbol(symbol)}
                style={[styles.chip, isSelected ? styles.chipSelected : styles.chipMuted]}>
                <ThemedText style={[styles.chipText, isSelected ? styles.chipTextSelected : null]}>
                  {symbol}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <ThemedText type="subtitle">Live Graph</ThemedText>
          <ThemedText style={styles.sectionMeta}>
            Scrub the chart to inspect the rolling price history
          </ThemedText>
        </View>

        <ThemedView style={styles.graphCard}>
          <View style={styles.graphHeader}>
            <View>
              <ThemedText type="defaultSemiBold" style={styles.graphSymbol}>
                {focusedSymbol}
              </ThemedText>
              <ThemedText style={styles.graphContext}>Last 120 streamed points</ThemedText>
            </View>
            <View style={[styles.changeBadge, (focusedTick?.change ?? 0) >= 0 ? styles.positiveBadge : styles.negativeBadge]}>
              <ThemedText style={styles.changeBadgeText}>
                {(focusedTick?.change ?? 0) >= 0 ? '+' : ''}
                {(focusedTick?.change ?? 0).toFixed(2)}
              </ThemedText>
            </View>
          </View>

          <View style={styles.graphPriceRow}>
            <ThemedText style={styles.graphCurrency}>Rs</ThemedText>
            <ThemedText style={styles.graphPrice}>{visiblePrice.toFixed(2)}</ThemedText>
          </View>

          <View style={styles.graphMetaRow}>
            <MetricPill label="Low" value={Number.isFinite(chartLow) ? chartLow.toFixed(2) : '--'} />
            <MetricPill label="High" value={Number.isFinite(chartHigh) ? chartHigh.toFixed(2) : '--'} />
            <MetricPill label="Points" value={`${focusedHistory.length}`} />
          </View>

          {focusedHistory.length > 1 ? (
            <LineGraph
              points={focusedHistory}
              animated
              color="#38BDF8"
              gradientFillColors={['#38BDF833', '#38BDF808']}
              style={styles.graph}
              lineThickness={4}
              enablePanGesture
              enableIndicator
              indicatorPulsating
              onGestureStart={() => {
                void Haptics.selectionAsync();
              }}
              onPointSelected={(point) => {
                setSelectedGraphPoint(point);
              }}
              onGestureEnd={() => {
                setSelectedGraphPoint(null);
              }}
            />
          ) : (
            <View style={styles.graphEmpty}>
              <ThemedText style={styles.graphEmptyText}>Waiting for enough ticks to draw.</ThemedText>
            </View>
          )}
        </ThemedView>

        <View style={styles.sectionHeader}>
          <ThemedText type="subtitle">Live Ticks</ThemedText>
          <ThemedText style={styles.sectionMeta}>
            {ticks.length ? `${ticks.length} symbols updating` : 'Waiting for first ticks'}
          </ThemedText>
        </View>

        <View style={styles.tickerList}>
          {ticks.map((tick) => {
            const isUp = tick.change >= 0;
            const isFocused = tick.symbol === focusedSymbol;

            return (
              <Pressable key={tick.symbol} onPress={() => setFocusedSymbol(tick.symbol)}>
                <ThemedView style={[styles.tickerCard, isFocused ? styles.tickerCardFocused : null]}>
                  <View style={styles.tickerHeader}>
                    <View>
                      <ThemedText type="defaultSemiBold" style={styles.symbol}>
                        {tick.symbol}
                      </ThemedText>
                      <ThemedText style={styles.exchangeTag}>
                        {isFocused ? 'GRAPH IN FOCUS' : 'SIMULATED FEED'}
                      </ThemedText>
                    </View>
                    <View style={[styles.changeBadge, isUp ? styles.positiveBadge : styles.negativeBadge]}>
                      <ThemedText style={styles.changeBadgeText}>
                        {isUp ? '+' : ''}
                        {tick.change.toFixed(2)}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.priceRow}>
                    <ThemedText style={styles.currency}>Rs</ThemedText>
                    <ThemedText style={styles.price}>{tick.price.toFixed(2)}</ThemedText>
                  </View>
                </ThemedView>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MetricPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricPill}>
      <ThemedText style={styles.metricLabel}>{label}</ThemedText>
      <ThemedText style={styles.metricValue}>{value}</ThemedText>
    </View>
  );
}

function SummaryTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <ThemedView style={styles.summaryTile}>
      <View style={[styles.summaryAccent, { backgroundColor: accent }]} />
      <ThemedText style={styles.summaryLabel}>{label}</ThemedText>
      <ThemedText style={styles.summaryValue}>{value}</ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#06131E',
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 36,
    paddingTop: 18,
    gap: 18,
  },
  heroCard: {
    borderRadius: 28,
    padding: 20,
    gap: 18,
    backgroundColor: '#0E2433',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  heroCopy: {
    flex: 1,
    gap: 8,
  },
  eyebrow: {
    color: '#7DD3FC',
    fontSize: 13,
    lineHeight: 18,
    textTransform: 'uppercase',
    letterSpacing: 1.4,
    fontWeight: '700',
  },
  heroTitle: {
    color: '#F8FAFC',
    fontSize: 36,
    lineHeight: 40,
  },
  heroSubtitle: {
    color: '#BFDBFE',
    fontSize: 15,
    lineHeight: 22,
  },
  statusPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  status_connected: {
    backgroundColor: '#163B2B',
  },
  status_connecting: {
    backgroundColor: '#3A2E13',
  },
  status_disconnected: {
    backgroundColor: '#3B2630',
  },
  status_error: {
    backgroundColor: '#4A1D1F',
  },
  statusText: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 13,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryTile: {
    flex: 1,
    borderRadius: 20,
    padding: 14,
    backgroundColor: '#133044',
    gap: 6,
  },
  summaryAccent: {
    width: 28,
    height: 4,
    borderRadius: 999,
  },
  summaryLabel: {
    color: '#93C5FD',
    fontSize: 13,
  },
  summaryValue: {
    color: '#F8FAFC',
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '800',
  },
  errorText: {
    color: '#FECACA',
    fontSize: 14,
    lineHeight: 20,
  },
  sectionHeader: {
    gap: 4,
  },
  sectionMeta: {
    color: '#94A3B8',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
  },
  chipSelected: {
    backgroundColor: '#E0F2FE',
    borderColor: '#7DD3FC',
  },
  chipMuted: {
    backgroundColor: '#0F172A',
    borderColor: '#1E293B',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  chipTextSelected: {
    color: '#0C4A6E',
  },
  tickerList: {
    gap: 12,
  },
  graphCard: {
    borderRadius: 28,
    padding: 18,
    gap: 16,
    backgroundColor: '#081A28',
  },
  graphHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
  },
  graphSymbol: {
    color: '#F8FAFC',
    fontSize: 20,
  },
  graphContext: {
    color: '#7DD3FC',
    fontSize: 13,
  },
  graphPriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  graphCurrency: {
    color: '#94A3B8',
    fontSize: 18,
    lineHeight: 26,
    paddingBottom: 5,
    fontWeight: '700',
  },
  graphPrice: {
    color: '#F8FAFC',
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '900',
  },
  graphMetaRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricPill: {
    flex: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#11293A',
    gap: 4,
  },
  metricLabel: {
    color: '#93C5FD',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '700',
  },
  metricValue: {
    color: '#F8FAFC',
    fontWeight: '800',
    fontSize: 16,
  },
  graph: {
    width: '100%',
    height: 220,
  },
  graphEmpty: {
    height: 220,
    borderRadius: 20,
    backgroundColor: '#0F2534',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  graphEmptyText: {
    color: '#7DD3FC',
    textAlign: 'center',
  },
  tickerCard: {
    borderRadius: 24,
    padding: 18,
    backgroundColor: '#F8FAFC',
    gap: 14,
  },
  tickerCardFocused: {
    borderWidth: 2,
    borderColor: '#38BDF8',
  },
  tickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  symbol: {
    fontSize: 18,
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  exchangeTag: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1,
  },
  changeBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  positiveBadge: {
    backgroundColor: '#DCFCE7',
  },
  negativeBadge: {
    backgroundColor: '#FEE2E2',
  },
  changeBadgeText: {
    color: '#0F172A',
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  currency: {
    color: '#475569',
    fontSize: 16,
    lineHeight: 24,
    paddingBottom: 4,
    fontWeight: '700',
  },
  price: {
    color: '#020617',
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '900',
  },
});

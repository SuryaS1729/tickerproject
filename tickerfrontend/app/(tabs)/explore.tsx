import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MARKET_SYMBOLS } from '@/constants/market';
import { getBackendBaseUrl, getTickerWebSocketUrl } from '@/lib/backend';

export default function DetailsScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedView style={styles.panel}>
          <ThemedText style={styles.overline}>Frontend integration</ThemedText>
          <ThemedText type="title" style={styles.title}>
            Connection Details
          </ThemedText>
          <ThemedText style={styles.body}>
            This screen reflects the live contract the frontend is using to subscribe to the Rust
            backend.
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.panel}>
          <ThemedText type="subtitle">Endpoints</ThemedText>
          <InfoRow label="HTTP base" value={getBackendBaseUrl()} />
          <InfoRow label="WebSocket" value={getTickerWebSocketUrl()} />
          <InfoRow label="Payload" value='{"symbols":["TCS","INFY"]}' />
        </ThemedView>

        <ThemedView style={styles.panel}>
          <ThemedText type="subtitle">Universe</ThemedText>
          <View style={styles.symbolGrid}>
            {MARKET_SYMBOLS.map((symbol) => (
              <View key={symbol} style={styles.symbolPill}>
                <ThemedText style={styles.symbolText}>{symbol}</ThemedText>
              </View>
            ))}
          </View>
        </ThemedView>

        <ThemedView style={styles.panel}>
          <ThemedText type="subtitle">Running on a real device?</ThemedText>
          <ThemedText style={styles.body}>
            If the app is not reaching your machine over localhost, set
            `EXPO_PUBLIC_TICKER_BACKEND_URL` to your computer&apos;s LAN URL before starting Expo.
          </ThemedText>
        </ThemedView>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <ThemedText style={styles.infoLabel}>{label}</ThemedText>
      <ThemedText style={styles.infoValue}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 32,
    paddingTop: 18,
    gap: 16,
  },
  panel: {
    borderRadius: 24,
    padding: 18,
    gap: 14,
    backgroundColor: '#FFFFFF',
  },
  overline: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.3,
  },
  title: {
    color: '#0F172A',
  },
  body: {
    color: '#475569',
  },
  infoRow: {
    gap: 4,
  },
  infoLabel: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  infoValue: {
    color: '#0F172A',
    fontSize: 15,
    lineHeight: 22,
  },
  symbolGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  symbolPill: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#E2E8F0',
  },
  symbolText: {
    color: '#0F172A',
    fontWeight: '700',
  },
});

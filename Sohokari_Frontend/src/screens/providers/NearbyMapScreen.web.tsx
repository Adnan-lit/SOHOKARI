import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Colors } from '@theme/colors';

/**
 * Expo web: native maps are unavailable. Prefer Sohokari_Web for map UX.
 */
export default function NearbyMapScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Map unavailable on Expo web</Text>
      <Text style={styles.sub}>
        Use the Sohokari Web app for nearby map search, or open this screen on iOS/Android.
      </Text>
      <ActivityIndicator color={Colors.primary} style={{ marginTop: 16 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: Colors.background,
  },
  title: { fontSize: 18, fontWeight: '700', color: Colors.text },
  sub: { marginTop: 8, textAlign: 'center', color: Colors.textMuted, lineHeight: 20 },
});

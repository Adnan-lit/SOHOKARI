import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  Dimensions, Animated, PanResponder, TextInput, Platform,
} from 'react-native';
import MapView, { Marker, Region, PROVIDER_GOOGLE } from 'react-native-maps';
import { FlashList } from '@shopify/flash-list';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { providersApi } from '@api/providers';
import type { ProviderSummaryResponse } from '@api/providers';
import { Colors } from '@theme/colors';
import { DEFAULT_LOCATION, ServiceCategory } from '@constants/config';
import CategoryPills from '@components/common/CategoryPills';
import ProviderCard from '@components/common/ProviderCard';
import type { RootNavProp } from '@app-types/navigation.types';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SNAP_COLLAPSED = 90;
const SNAP_HALF = SCREEN_HEIGHT * 0.42;
const SNAP_FULL = SCREEN_HEIGHT * 0.82;

const CATEGORY_COLORS: Record<string, string> = {
  ELECTRICIAN: '#F59E0B', PLUMBER: '#3B82F6', CLEANER: '#10B981',
  BUA: '#EC4899', AC_CLEANER: '#06B6D4', REPAIRMAN: '#D97706',
  TECHNICIAN: '#8B5CF6', OTHER: '#6B7280',
};

export default function NearbyMapScreen() {
  const navigation = useNavigation<RootNavProp>();
  const mapRef = useRef<MapView>(null);

  const [mapCenter, setMapCenter] = useState(DEFAULT_LOCATION);
  const [category, setCategory] = useState<ServiceCategory | null>(null);
  const [keyword, setKeyword] = useState('');
  const [providers, setProviders] = useState<ProviderSummaryResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  const sheetHeight = useRef(new Animated.Value(SNAP_COLLAPSED)).current;
  const lastSheetH = useRef(SNAP_COLLAPSED);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 5,
      onPanResponderMove: (_, g) => {
        const newH = Math.max(SNAP_COLLAPSED, Math.min(lastSheetH.current - g.dy, SNAP_FULL));
        sheetHeight.setValue(newH);
      },
      onPanResponderRelease: (_, g) => {
        const cur = lastSheetH.current - g.dy;
        const snaps = [SNAP_COLLAPSED, SNAP_HALF, SNAP_FULL];
        let nearest = snaps[0];
        let minDist = Infinity;
        for (const s of snaps) {
          if (Math.abs(cur - s) < minDist) {
            minDist = Math.abs(cur - s);
            nearest = s;
          }
        }
        if (g.vy < -0.5) nearest = snaps.find((s) => s > cur) ?? nearest;
        else if (g.vy > 0.5) nearest = [...snaps].reverse().find((s) => s < cur) ?? nearest;
        lastSheetH.current = nearest;
        Animated.spring(sheetHeight, {
          toValue: nearest,
          useNativeDriver: false,
          damping: 20,
          stiffness: 200,
        }).start();
      },
    }),
  ).current;

  const fetchProviders = useCallback(
    async (lat: number, lng: number) => {
      setLoading(true);
      try {
        const data = await providersApi.search({
          latitude: lat,
          longitude: lng,
          maxDistanceKm: 15,
          category: category ?? undefined,
          keyword: keyword.trim() || undefined,
        });
        setProviders(data);
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    },
    [category, keyword],
  );

  const getMyLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      const next = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
      setMapCenter(next);
      mapRef.current?.animateToRegion(next, 500);
      await fetchProviders(next.latitude, next.longitude);
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    void getMyLocation();
  }, []);

  useEffect(() => {
    void fetchProviders(mapCenter.latitude, mapCenter.longitude);
  }, [category, fetchProviders, mapCenter.latitude, mapCenter.longitude]);

  const onRegionChangeComplete = (region: Region) => {
    setMapCenter({
      latitude: region.latitude,
      longitude: region.longitude,
      latitudeDelta: region.latitudeDelta,
      longitudeDelta: region.longitudeDelta,
    });
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={{
          latitude: DEFAULT_LOCATION.latitude,
          longitude: DEFAULT_LOCATION.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        onRegionChangeComplete={onRegionChangeComplete}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {providers
          .filter((p) => p.latitude != null && p.longitude != null)
          .map((p) => (
            <Marker
              key={p.providerId}
              coordinate={{ latitude: p.latitude!, longitude: p.longitude! }}
              pinColor={CATEGORY_COLORS[p.serviceCategory] ?? Colors.primary}
              title={p.name}
              description={p.serviceCategory}
              onCalloutPress={() =>
                navigation.navigate('ProviderProfile', { providerId: p.providerId })
              }
            />
          ))}
      </MapView>

      <View style={styles.overlay}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search area…"
            value={keyword}
            onChangeText={setKeyword}
            onSubmitEditing={() =>
              void fetchProviders(mapCenter.latitude, mapCenter.longitude)
            }
            returnKeyType="search"
          />
        </View>
        <CategoryPills selected={category} onSelect={setCategory} />
      </View>

      <TouchableOpacity style={styles.locateBtn} onPress={() => void getMyLocation()}>
        {locating ? (
          <ActivityIndicator color={Colors.primary} />
        ) : (
          <Ionicons name="locate" size={22} color={Colors.primary} />
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.searchAreaBtn}
        onPress={() => void fetchProviders(mapCenter.latitude, mapCenter.longitude)}
      >
        <Text style={styles.searchAreaText}>
          {loading ? 'Searching…' : 'Search this area'}
        </Text>
      </TouchableOpacity>

      <Animated.View style={[styles.sheet, { height: sheetHeight }]} {...panResponder.panHandlers}>
        <View style={styles.handle} />
        <Text style={styles.sheetTitle}>
          {providers.length} providers nearby
        </Text>
        <FlashList
          data={providers}
          keyExtractor={(item) => item.providerId}
          renderItem={({ item }) => (
            <ProviderCard
              provider={item}
              onPress={() =>
                navigation.navigate('ProviderProfile', { providerId: item.providerId })
              }
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          ListEmptyComponent={
            !loading ? (
              <Text style={styles.empty}>No providers in this area</Text>
            ) : null
          }
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  overlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    elevation: 3,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.text },
  locateBtn: {
    position: 'absolute',
    right: 16,
    bottom: SNAP_HALF + 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  searchAreaBtn: {
    position: 'absolute',
    alignSelf: 'center',
    top: 120,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  searchAreaText: { color: Colors.white, fontWeight: '600', fontSize: 13 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    elevation: 12,
    paddingTop: 8,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginBottom: 8,
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  empty: { textAlign: 'center', color: Colors.textMuted, marginTop: 24 },
});

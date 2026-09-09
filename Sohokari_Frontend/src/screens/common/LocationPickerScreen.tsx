import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform,
} from 'react-native';
import MapView, { Region, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Colors } from '@theme/colors';
import { DEFAULT_LOCATION } from '@constants/config';
import Button from '@components/common/Button';
import type { RootStackParamList, RootNavProp } from '@app-types/navigation.types';

type LocationPickerRouteProp = RouteProp<RootStackParamList, 'LocationPicker'>;

export default function LocationPickerScreen() {
  const navigation = useNavigation<RootNavProp>();
  const route = useRoute<LocationPickerRouteProp>();
  const { returnScreen, currentLat, currentLng } = route.params;
  const mapRef = useRef<MapView>(null);

  const [region, setRegion] = useState({
    latitude: currentLat || DEFAULT_LOCATION.latitude,
    longitude: currentLng || DEFAULT_LOCATION.longitude,
  });
  const [isLocating, setIsLocating] = useState(false);

  const getMyLocation = async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      const next = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      };
      setRegion(next);
      mapRef.current?.animateToRegion(
        { ...next, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        400,
      );
    } finally {
      setIsLocating(false);
    }
  };

  useEffect(() => {
    if (!currentLat || !currentLng) void getMyLocation();
  }, []);

  const onRegionChangeComplete = (r: Region) => {
    setRegion({ latitude: r.latitude, longitude: r.longitude });
  };

  const handleConfirm = () => {
    navigation.navigate(returnScreen as keyof RootStackParamList, {
      pickedLocation: region,
    } as never);
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={{
          latitude: region.latitude,
          longitude: region.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        onRegionChangeComplete={onRegionChangeComplete}
      />
      <View pointerEvents="none" style={styles.centerPin}>
        <Ionicons name="location" size={40} color="#E84C3D" />
      </View>

      <TouchableOpacity style={styles.myLocBtn} onPress={() => void getMyLocation()} disabled={isLocating}>
        {isLocating ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : (
          <Ionicons name="locate" size={24} color={Colors.primary} />
        )}
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.coordinatesText}>
          Lat: {region.latitude.toFixed(5)}, Lng: {region.longitude.toFixed(5)}
        </Text>
        <Button title="Confirm Location" onPress={handleConfirm} style={styles.confirmBtn} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  map: { flex: 1 },
  centerPin: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -20,
    marginTop: -40,
  },
  myLocBtn: {
    position: 'absolute',
    right: 16,
    bottom: 140,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.surface,
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    gap: 10,
  },
  coordinatesText: { fontSize: 12, color: Colors.textMuted, textAlign: 'center' },
  confirmBtn: { marginTop: 4 },
});

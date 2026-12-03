import { useState, useEffect, useRef } from 'react';
import { Text, View, StatusBar, Vibration, Modal, TouchableOpacity, SafeAreaView, ScrollView } from "react-native";
import  MapView, { Marker, Polyline,PROVIDER_GOOGLE } from 'react-native-maps';
import { StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons"
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import tw from 'twrnc';
import axios from "axios"
import RescueForm from "D:/uddhar/crisislink1/app/components/rescueForm.js"

const API_URL = "http://192.168.1.6:5000/api/flood-zones";

const MapScreen = () => {
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [floodZones, setFloodZones] = useState([]);
  const [floodAlerts, setFloodAlerts] = useState([]); // ADDED: you were using this
  const [notificationInterval, setNotificationInterval] = useState(null);
  const [highRiskAlert, setHighRiskAlert] = useState(false);
  const [divertedRoutes, setDivertedRoutes] = useState([]);
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);

  const locationWatcherRef = useRef(null);

  useEffect(() => {
    let foregroundSub = null;
    let watcher = null;

    const setupPermissions = async () => {
      try {
        const notifPerm = await Notifications.getPermissionsAsync();
        if (notifPerm.status !== 'granted') {
          await Notifications.requestPermissionsAsync();
        }

        const locPerm = await Location.requestForegroundPermissionsAsync();
        if (locPerm.status !== 'granted') {
          setErrorMsg('Permission to access location was denied');
          return;
        }

        const currentLoc = await Location.getCurrentPositionAsync({});
        if (currentLoc?.coords) {
          setLocation(currentLoc.coords);
        }

        watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 10000,
            distanceInterval: 10,
          },
          (newLocation) => {
            if (newLocation?.coords) {
              setLocation(newLocation.coords);
            }
          }
        );
        locationWatcherRef.current = watcher;
      } catch (err) {
        console.error("setupPermissions error:", err);
        setErrorMsg('Failed to get permissions or location.');
      }
    };

    setupPermissions();

    foregroundSub = Notifications.addNotificationReceivedListener(notification => {
      // don't re-present automatically — just log or handle as needed
      console.log("Notification received:", notification?.request?.content);
      // If you need to show local notification differently, schedule it explicitly.
    });

    return () => {
      if (foregroundSub && foregroundSub.remove) foregroundSub.remove();
      if (locationWatcherRef.current && typeof locationWatcherRef.current.remove === 'function') {
        locationWatcherRef.current.remove();
      }
    };
  }, []);

  useEffect(() => {
    fetchFloodZones();
    const interval = setInterval(() => {
      fetchFloodZones();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (location && floodZones.length) {
      checkFloodZone(location);
    }
  }, [location, floodZones]);

  const fetchFloodZones = async () => {
    try {
      const response = await axios.get(API_URL);
      setFloodZones(Array.isArray(response.data) ? response.data : []);
      setErrorMsg(null);
    } catch (error) {
      console.error('Error fetching flood zones:', error.message || error);
      setErrorMsg('⚠️ Failed to load flood zones. Map will still work.');
    }
  };

  const getDistance = (lat1, lon1, lat2, lon2) => {
    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371e3;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const checkFloodZone = (userCoords) => {
    if (!floodZones.length) return;

    let closestZone = null;
    let minDistance = Infinity;

    floodZones.forEach((zone) => {
      if (!zone) return;
      if (!zone.resolved) {
        const coords = zone.location?.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) return;
        const [zoneLat, zoneLng] = coords;
        const distance = getDistance(userCoords.latitude, userCoords.longitude, zoneLat, zoneLng);
        if (distance < 1000 && distance < minDistance) {
          closestZone = zone;
          minDistance = distance;
        }
      }
    });

    if (closestZone) {
      const newRoutes = calculateMultipleRoutes(userCoords, closestZone);
      setDivertedRoutes(newRoutes);

      if (!notificationInterval) {
        const interval = setInterval(() => {
          sendRiskLevelNotification(closestZone.riskLevel);
        }, 10000);
        setNotificationInterval(interval);
      }

      setOverlayVisible(true);
      setTimeout(() => {
        setOverlayVisible(false);
      }, 5000);
    } else if (notificationInterval) {
      clearInterval(notificationInterval);
      setNotificationInterval(null);
      setHighRiskAlert(false);
      setDivertedRoutes([]);
      Vibration.cancel();
    }
  };

  const calculateMultipleRoutes = (userCoords, floodZone) => {
    const baseLat = userCoords.latitude;
    const baseLng = userCoords.longitude;

    return [
      [
        { latitude: baseLat, longitude: baseLng },
        { latitude: baseLat + 0.004, longitude: baseLng + 0.005 },
        { latitude: baseLat + 0.008, longitude: baseLng + 0.008 },
      ],
      [
        { latitude: baseLat, longitude: baseLng },
        { latitude: baseLat + 0.006, longitude: baseLng - 0.002 },
        { latitude: baseLat + 0.012, longitude: baseLng - 0.003 },
      ],
      [
        { latitude: baseLat, longitude: baseLng },
        { latitude: baseLat - 0.004, longitude: baseLng - 0.004 },
        { latitude: baseLat - 0.008, longitude: baseLng - 0.006 },
      ],
    ];
  };

  const sendRiskLevelNotification = async (riskLevel) => {
    let title = "🌧️ Flood Alert";
    let body = "You are near a flood-prone area.";
    let vibratePattern = [500, 500];
    let sound = "default";

    if (riskLevel === "High") {
      title = "🚨 High Risk Flood Alert!";
      body = "⚠️ You are in a high-risk flood area. Take action immediately!";
      Vibration.vibrate([1000, 500, 1000], true);
      setHighRiskAlert(true);
    } else {
      Vibration.cancel();
      setHighRiskAlert(false);
      if (riskLevel === "Medium") {
        title = "⚠️ Medium Risk Flood Area";
        body = "Moderate flood risk nearby.";
      } else if (riskLevel === "Low") {
        title = "ℹ️ Low Risk Flood Zone";
        body = "Minimal flood risk in your area.";
      }
    }

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound,
          vibrate: vibratePattern,
          priority: Notifications.AndroidNotificationPriority.MAX,
        },
        trigger: null,
      });
    } catch (err) {
      console.error("Failed to schedule notification:", err);
    }
  };

  if (!location) {
    return <Text style={tw`text-center mt-20`}>Fetching your location...</Text>;
  }

  // handle rescue submit
  const handleRescueSubmit = (alertData) => {
    console.log("Submitting Rescue Request:", alertData);

    const newAlert = {
      id: Date.now(),
      locationName: alertData.location,
      address: alertData.address,
      coordinates: alertData.coordinates,
      timestamp: new Date().toISOString(),
      isUserReported: true,
    };

    // Use a defensive update
    setFloodAlerts(prev => [newAlert, ...(Array.isArray(prev) ? prev : [])]);
  };

  // wired to modal form
  const handleFormSubmit = (alertData) => {
    handleRescueSubmit(alertData);
    setReportModalVisible(false);
  };

  return (
    <View style={tw`flex-1 justify-start items-center bg-blue-100`}>
      <StatusBar backgroundColor="#6488EA" barStyle="dark-content" translucent={true} />

      <MapView
        provider={PROVIDER_GOOGLE}
  style={StyleSheet.absoluteFillObject}
        

       initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        showsUserLocation={true}
        followsUserLocation={true}
      >
         
        {floodZones.length > 0 ? (
          floodZones.map((zone, index) => {
            const coords = zone.location?.coordinates;
            if (!coords || !Array.isArray(coords) || coords.length < 2) return null;
            const [lat, lng] = coords;
            const pinColor =
              zone.riskLevel === "High" ? "red" :
                zone.riskLevel === "Medium" ? "orange" : "yellow";

            return (
              <Marker
                key={zone._id || index}
                coordinate={{ latitude: lat, longitude: lng }}
                title={zone.name || 'Flood Zone'}
                description={`Address: ${zone.location?.address || 'Unknown'}\nRisk Level: ${zone.riskLevel || 'Unknown'}`}
                pinColor={pinColor}
              />
            );
          })
        ) : null}

        <Marker
          coordinate={{ latitude: location.latitude, longitude: location.longitude }}
          title="Your Location"
          description={`Lat: ${location.latitude}, Lng: ${location.longitude}`}
          pinColor="blue"
        />

        {divertedRoutes.map((route, idx) => (
          <Polyline
            key={idx}
            coordinates={route}
            strokeColor={['green', 'blue', 'purple'][idx % 3]} // string values
            strokeWidth={5}
            lineDashPattern={idx === 0 ? undefined : [10, 5]}
          />
        ))}
      </MapView>

      {errorMsg && (
        <View style={tw`absolute top-12 bg-red-100 border border-red-400 px-4 py-2 rounded z-50`}>
          <Text style={tw`text-red-800 text-sm`}>{errorMsg}</Text>
        </View>
      )}

      {overlayVisible && (
        <View style={tw`absolute inset-0 bg-red-900 bg-opacity-90 z-50 justify-center items-center`}>
          <Text style={tw`text-white text-2xl font-bold mb-2`}>🚨 HIGH RISK FLOOD ALERT 🚨</Text>
          <Text style={tw`text-white text-center text-lg px-6`}>
            You are in a high-risk flood zone. Please evacuate or take immediate safety measures.
          </Text>
        </View>
      )}

      {divertedRoutes.length > 0 && (
        <View style={tw`absolute bottom-4 left-4 bg-white px-3 py-2 rounded-xl shadow`}>
          <Text style={tw`text-black font-bold`}>Evacuation Routes:</Text>
          <Text style={tw`text-green-700`}>● Route A (Recommended)</Text>
          <Text style={tw`text-blue-700`}>● Route B</Text>
          <Text style={tw`text-purple-700`}>● Route C</Text>
        </View>
      )}

      <TouchableOpacity
        style={tw`absolute bottom-6 right-6 w-14 h-14 rounded-full bg-white items-center justify-center shadow-lg`}
        onPress={() => setReportModalVisible(true)}
      >
        <Ionicons name="help-buoy" size={24} color="black" />
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={reportModalVisible === true} // explicit boolean check
        onRequestClose={() => setReportModalVisible(false)}
      >
        <SafeAreaView style={tw`flex-1 justify-end bg-black bg-opacity-50`}>
          <View style={tw`bg-white rounded-t-3xl max-h-[90%]`}>
            <View style={tw`w-16 h-1 bg-gray-300 rounded-full mx-auto my-3`} />

            <ScrollView style={tw`px-4 pb-8`}>
              <View style={tw`flex-row justify-between items-center py-2`}>
                <Text style={tw`text-xl font-bold text-purple-800`}> Request Rescue </Text>
                <TouchableOpacity onPress={() => setReportModalVisible(false)}>
                  <Text style={tw`text-gray-500 text-lg`}>Cancel</Text>
                </TouchableOpacity>
              </View>

              <RescueForm onSubmit={handleFormSubmit} />
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

export default MapScreen;


// import React from "react";
// import { View, StyleSheet } from "react-native";
// import MapView from "react-native-maps";

// export default function TestMap() {
//   return (
//     <View style={styles.container}>
//       <MapView
//         style={StyleSheet.absoluteFillObject}
//         initialRegion={{
//           latitude: 27.7172,
//           longitude: 85.3240,
//           latitudeDelta: 0.5,
//           longitudeDelta: 0.5,
//         }}
//       />
//     </View>
//   );
// }

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

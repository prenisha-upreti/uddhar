import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import tw from 'twrnc';
import { Picker } from '@react-native-picker/picker';
import { Ionicons,FontAwesome6 } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';

export default function FloodAlertForm({ onSubmit }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [floodStatus, setFloodStatus] = useState('');
  const [location, setLocation] = useState({
    latitude: 40.7128,
    longitude: -74.006,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [isGeocodingAddress, setIsGeocodingAddress] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  
  // Use a ref to track if address was changed by user or by pin movement
  const addressChangedByUser = useRef(false);
  const pinMovedByUser = useRef(false);
  
  // Debounce timer for address geocoding
  const geocodeTimer = useRef(null);
  //add location permission
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Location permission is needed to fetch your address from the map.'
        
        );
        return;
      }
      try {
        const currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(prev => ({
          ...prev,
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
        }));
      } catch (error) {
        console.error('Error getting current location:', error);
      }
    })();
  }, []);
   
  
  // Convert pin location to address
  const getAddressFromCoordinates = async (latitude, longitude) => {
    if (isReverseGeocoding || addressChangedByUser.current) return;
    
    try {
      setIsReverseGeocoding(true);
      
      const [addressData] = await Location.reverseGeocodeAsync({
        latitude,
        longitude
      });
      
      if (addressData) {
        const fullAddress = [
          addressData.street,
          addressData.district,
          addressData.city,
          addressData.region,
          addressData.postalCode,
          addressData.country
        ].filter(Boolean).join(', ');
        
        setAddress(fullAddress);
        if (addressData.city) {
          setCity(addressData.city);
        }
      }
    } catch (error) {
      console.error('Error getting address from coordinates:', error);
    } finally {
      setIsReverseGeocoding(false);
      pinMovedByUser.current = false;
    }
  };

  // Convert address to coordinates
  const getCoordinatesFromAddress = async (addressText) => {
    if (isGeocodingAddress || pinMovedByUser.current) return;
    
    // Clear any existing timer
    if (geocodeTimer.current) {
      clearTimeout(geocodeTimer.current);
    }
    
    // Set a new timer to debounce the geocoding request
    geocodeTimer.current = setTimeout(async () => {
      try {
        setIsGeocodingAddress(true);
        
        const locations = await Location.geocodeAsync(addressText);
        
        if (locations && locations.length > 0) {
          setLocation(prev => ({
            ...prev,
            latitude: locations[0].latitude,
            longitude: locations[0].longitude,
          }));
        }
      } catch (error) {
        console.error('Error getting coordinates from address:', error);
      } finally {
        setIsGeocodingAddress(false);
        addressChangedByUser.current = false;
      }
    }, 1000); // Wait 1 second after typing stops
  };

  // Handle map press
  const handleMapPress = (event) => {
    const { coordinates } = event.nativeEvent;
    pinMovedByUser.current = true;
    
    setLocation(prevLocation => ({
      ...prevLocation,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    }));
    
    // Get address from the new pin location
    getAddressFromCoordinates(coordinates.latitude, coordinates.longitude);
  };

  // Handle marker drag
  const handleMarkerDrag = (e) => {
    pinMovedByUser.current = true;
    
    setLocation(prevLocation => ({
      ...prevLocation,
      latitude: e.nativeEvent.coordinates.latitude,
      longitude: e.nativeEvent.coordinates.longitude,
    }));
  };

  // Handle marker drag end
  const handleMarkerDragEnd = (e) => {
    const { latitude, longitude } = e.nativeEvent.coordinates;
    
    // Get address from the final pin location
    getAddressFromCoordinates(latitude, longitude);
  };

  // Handle address change
  const handleAddressChange = (text) => {
    addressChangedByUser.current = true;
    setAddress(text);
    
    // Get coordinates from the new address
    getCoordinatesFromAddress(text);
  };



  // Effect to update address when location changes
  useEffect(() => {
    if (pinMovedByUser.current) {
      getAddressFromCoordinates(location.latitude, location.longitude);
    }
  }, [location.latitude, location.longitude]);

  const validateForm = () => {
    const newErrors = {};

    if (!name.trim()) newErrors.name = 'Name is required';
    if (!phone.trim()) newErrors.phone = 'Phone number is required';
    if (!floodStatus) newErrors.floodStatus = 'Flood status is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
  
    setIsSubmitting(true);
  
    try {
      const alertData = {
        name, // e.g., "Flood Zone Area A"
        location: {
          coordinates: [location.latitude, location.longitude], // latitude and longitude from the map
          address, // Address fetched from reverse geocoding
        },
        riskLevel: floodStatus, // Use flood status as risk level (minor, moderate, etc.)
        description: "Evidence of frequent flooding in the area.", // You can make this dynamic if needed
        proof: "https://example.com/proof-image.jpg", // Static proof image URL
        initiator: "604c1f7f5311230015e6b8b1", // Replace with actual user ID if needed
      };
      
  
      const response = await fetch('http://192.168.1.6:5000/api/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(alertData),
      });
  
      if (!response.ok) {
        throw new Error('Failed to submit alert');
      }
  
      Alert.alert('Success', 'Flood alert submitted successfully!');
  
      // Reset form
      setName('');
      setPhone('');
      setAddress('');
      setFloodStatus('');
    } catch (error) {
      console.error('Error submitting alert:', error);
      Alert.alert('Submission Failed', 'There was a problem submitting your alert. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };
  

  return (
    <View style={tw`mt-2`}>
      {/* Name Input */}
      <View style={tw`mb-4`}>
        <View style={tw`flex-row items-center mb-1`}>
          <Ionicons name="person" size={20} color="#7e22ce" />
          <Text style={tw`ml-2 text-base font-small`}>Name</Text>
        </View>
        <TextInput
          style={tw`border ${errors.name ? 'border-red-500' : 'border-gray-300'} rounded-md p-3 text-base`}
          placeholder="Your Name"
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (errors.name) {
              setErrors({ ...errors, name: null });
            }
          }}
        />
        {errors.name && <Text style={tw`text-red-500 text-sm mt-1`}>{errors.name}</Text>}
      </View>

      {/* Phone Input */}
      <View style={tw`mb-4`}>
        <View style={tw`flex-row items-center mb-1`}>
          <Ionicons name="call" size={20} color="#7e22ce" />
          <Text style={tw`ml-2 text-base font-small`}>Phone Number</Text>
        </View>
        <TextInput
          style={tw`border ${errors.phone ? 'border-red-500' : 'border-gray-300'} rounded-md p-3 text-base`}
          placeholder="Phone Number"
          value={phone}
          onChangeText={(text) => {
            setPhone(text);
            if (errors.phone) {
              setErrors({ ...errors, phone: null });
            }
          }}
          keyboardType="phone-pad"
        />
        {errors.phone && <Text style={tw`text-red-500 text-sm mt-1`}>{errors.phone}</Text>}
      </View>

      {/* Address Input */}
      <View style={tw`mb-4`}>
        <View style={tw`flex-row items-center mb-1`}>
          <Ionicons name="home" size={20} color="#7e22ce" />
          <Text style={tw`ml-2 text-base font-small`}>Address</Text>
        </View>
        <TextInput
          style={tw`border border-gray-300 rounded-md p-3 text-base`}
          placeholder="Enter address"
          value={address}
          onChangeText={handleAddressChange}
        />
        {isGeocodingAddress && (
          <Text style={tw`text-gray-500 text-xs mt-1`}>Searching location...</Text>
        )}
      </View>

      

      {/* Flood Status */}
      <View style={tw`mb-4`}>
      <View style={tw`flex-row items-center mb-1`}>
        <FontAwesome6 name="house-flood-water" size={20} color="#7e22ce" />
        <Text style={tw`ml-2 text-base font-small mb-1`}>Flood Status</Text>
        </View>
        <View
          style={tw`border ${errors.floodStatus ? 'border-red-500' : 'border-gray-300'} rounded-md overflow-hidden`}
        >
          <Picker
            selectedValue={floodStatus}
            onValueChange={(itemValue) => {
              setFloodStatus(itemValue);
              if (errors.floodStatus) {
                setErrors({ ...errors, floodStatus: null });
              }
            }}
            style={tw`h-12`}
          >
            <Picker.Item label="Select flood severity" value="" />
            <Picker.Item label="Minor Flooding" value="Low" />
            <Picker.Item label="Moderate Flooding" value="Medium" />
            <Picker.Item label="Major Flooding" value="High" />
          </Picker>
        </View>
        {errors.floodStatus && <Text style={tw`text-red-500 text-sm mt-1`}>{errors.floodStatus}</Text>}
      </View>

      {/* Map */}
      <View style={tw`mb-4`}>
        <View style={tw`flex-row justify-between items-center mb-1`}>
          <Text style={tw`text-base font-medium`}>Pin Location on Map</Text>
          <Text style={tw`text-sm text-gray-500`}>
            {isReverseGeocoding ? 'Getting address...' : 'Tap or drag pin'}
          </Text>
        </View>
        <View style={tw`h-48 border border-gray-300 rounded-md overflow-hidden`}>
          <MapView 
            style={tw`w-full h-full`} 
            region={location} 
            onPress={handleMapPress}
          >
            <Marker
              coordinate={{
                latitude: location.latitude,
                longitude: location.longitude,
              }}
              draggable
              onDragStart={handleMarkerDrag}
              onDragEnd={handleMarkerDragEnd}
            />
          </MapView>
        </View>
        <Text style={tw`text-xs text-gray-500 mt-1`}>
          Coordinates: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
        </Text>
      </View>

      {/* Submit Button */}
      <TouchableOpacity
        style={tw`bg-purple-700 p-4 rounded-md items-center mt-2 ${isSubmitting ? 'opacity-70' : ''}`}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={tw`text-white font-medium text-base`}>Submit Alert</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
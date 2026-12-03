"use client"

import { useState, useEffect, useRef } from "react"
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, Modal } from "react-native"
import tw from "twrnc"
import { Picker } from "@react-native-picker/picker"
import { Ionicons, FontAwesome6 } from "@expo/vector-icons"
import MapView, { Marker } from "react-native-maps"
import * as Location from "expo-location"

export default function RescueForm({ onSubmit }) {
  const [name, setName] = useState("")
  
  const [address, setAddress] = useState("")
  const [city, setCity] = useState("")
  const [rescueStatus, setRescueStatus] = useState("")
  const [location, setLocation] = useState({
    latitude: 40.7128,
    longitude: -74.006,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [isGeocodingAddress, setIsGeocodingAddress] = useState(false)
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false)

  // New state for rescue modal
  const [rescueModalVisible, setRescueModalVisible] = useState(false)
  const [rescueCoordinates, setRescueCoordinates] = useState(null)

  // Use a ref to track if address was changed by user or by pin movement
  const addressChangedByUser = useRef(false)
  const pinMovedByUser = useRef(false)

  // Debounce timer for address geocoding
  const geocodeTimer = useRef(null)

  //add location permission
  useEffect(() => {
    ;(async () => {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== "granted") {
        Alert.alert("Permission Required", "Location permission is needed to fetch your address from the map.")
        return
      }
      try {
        const currentLocation = await Location.getCurrentPositionAsync({})
        setLocation((prev) => ({
          ...prev,
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
        }))
      } catch (error) {
        console.error("Error getting current location:", error)
      }
    })()
  }, [])

  // Convert pin location to address
  const getAddressFromCoordinates = async (latitude, longitude) => {
    if (isReverseGeocoding || addressChangedByUser.current) return

    try {
      setIsReverseGeocoding(true)

      const [addressData] = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      })

      if (addressData) {
        const fullAddress = [
          addressData.street,
          addressData.district,
          addressData.city,
          addressData.region,
          addressData.postalCode,
          addressData.country,
        ]
          .filter(Boolean)
          .join(", ")

        setAddress(fullAddress)
        if (addressData.city) {
          setCity(addressData.city)
        }
      }
    } catch (error) {
      console.error("Error getting address from coordinates:", error)
    } finally {
      setIsReverseGeocoding(false)
      pinMovedByUser.current = false
    }
  }

  // Convert address to coordinates
  const getCoordinatesFromAddress = async (addressText) => {
    if (isGeocodingAddress || pinMovedByUser.current) return

    // Clear any existing timer
    if (geocodeTimer.current) {
      clearTimeout(geocodeTimer.current)
    }

    // Set a new timer to debounce the geocoding request
    geocodeTimer.current = setTimeout(async () => {
      try {
        setIsGeocodingAddress(true)

        const locations = await Location.geocodeAsync(addressText)

        if (locations && locations.length > 0) {
          setLocation((prev) => ({
            ...prev,
            latitude: locations[0].latitude,
            longitude: locations[0].longitude,
          }))
        }
      } catch (error) {
        console.error("Error getting coordinates from address:", error)
      } finally {
        setIsGeocodingAddress(false)
        addressChangedByUser.current = false
      }
    }, 1000) // Wait 1 second after typing stops
  }

  // Handle map press
  const handleMapPress = (event) => {
    const coordinate = event?.nativeEvent?.coordinate;
  
    if (!coordinate) {
      console.warn('Map press event missing coordinate:', event);
      return;
    }
  
    pinMovedByUser.current = true;
  
    setLocation(prev => ({
      ...prev,
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
    }));
  // Get address from the new pin location
    getAddressFromCoordinates(coordinate.latitude, coordinate.longitude);
  };
  // Handle marker drag
  const handleMarkerDrag = (e) => {
    pinMovedByUser.current = true;
  
    const coords = e?.nativeEvent?.coordinate;
    if (!coords) return;
  
    setLocation(prevLocation => ({
      ...prevLocation,
      latitude: coords.latitude,
      longitude: coords.longitude,
    }));
  };
  
  const handleMarkerDragEnd = (e) => {
    const coords = e?.nativeEvent?.coordinate;
    if (!coords) return;
  
    getAddressFromCoordinates(coords.latitude, coords.longitude);
  };
  // Handle address change
  const handleAddressChange = (text) => {
    addressChangedByUser.current = true
    setAddress(text)

    // Get coordinates from the new address
    getCoordinatesFromAddress(text)
  }

  // Effect to update address when location changes
  useEffect(() => {
    if (pinMovedByUser.current) {
      getAddressFromCoordinates(location.latitude, location.longitude)
    }
  }, [location.latitude, location.longitude])

  const validateForm = () => {
    const newErrors = {}

    if (!name.trim()) newErrors.name = "Name is required"
    if (!rescueStatus) newErrors.rescueStatus = "Rescue status is required"

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      const alertData = {
        name, // e.g., "Flood Zone Area A"
        location: {
          coordinates: {
            lat: location.latitude,
            lng: location.longitude,
          }, // latitude and longitude from the map
          address, // Address fetched from reverse geocoding
        },
        risk: rescueStatus, // Use rescue status as risk level (minor, moderate, etc.)
        initiator: "604c1f7f5311230015e6b8b1", // Replace with actual user ID if needed
        action: "Unresolved",
        status: "Active",
      }

      const response = await fetch("http://192.168.1.6:5000/api/rescues", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(alertData),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server Error: ${response.status} - ${errorText}`);
      }

      Alert.alert("Success", "Rescue alert submitted successfully!")

      // Reset form
      setName("")
      setAddress("")
      setRescueStatus("")
    } catch (error) {
      console.error("Error submitting alert:", error)
      Alert.alert("Submission Failed", "There was a problem submitting your alert. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  // New function to handle rescue request
  const handleRescueRequest = async () => {
    try {
      // Get current location for rescue
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      })

      setRescueCoordinates({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      })

      // Show the rescue modal
      setRescueModalVisible(true)
    } catch (error) {
      console.error("Error getting location for rescue:", error)
      Alert.alert("Location Error", "Unable to get your current location. Please try again.")
    }
  }

  // Function to submit rescue request
  const submitRescueRequest = async () => {
    if (!rescueCoordinates) return

    setIsSubmitting(true)

    try {
      // Get address from coordinates for the rescue request
      const [addressData] = await Location.reverseGeocodeAsync({
        latitude: rescueCoordinates.latitude,
        longitude: rescueCoordinates.longitude,
      })

      const rescueAddress = addressData
        ? [addressData.street, addressData.district, addressData.city, addressData.region, addressData.postalCode]
            .filter(Boolean)
            .join(", ")
        : "Unknown location"

      const rescueData = {
        name: name || "Emergency Rescue",
        location: {
          coordinates: {
      lat: rescueCoordinates.latitude,
      lng: rescueCoordinates.longitude,
    },
          address: rescueAddress,
        },
        status: "Active",
        action: "Unresolved",
        risk:"High"
      }

      // You would replace this with your actual API endpoint for rescue requests
      const response = await fetch("http://192.168.1.6:5000/api/rescues", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(rescueData),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error("Server responded with:", errorText)
        throw new Error(`Failed to submit rescue request: ${response.status} - ${errorText}`)
      }

      Alert.alert(
        "Rescue Request Sent",
        `Your rescue request has been submitted. Emergency services have been notified of your location at:\n\nLatitude: ${rescueCoordinates.latitude.toFixed(6)}\nLongitude: ${rescueCoordinates.longitude.toFixed(6)}\n\nAddress: ${rescueAddress}`,
      )

      // Close the modal
      setRescueModalVisible(false)
    } catch (error) {
      console.error("Error submitting rescue request:", error)
      Alert.alert("Submission Failed", "There was a problem submitting your rescue request. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <View style={tw`mt-2`}>
      {/* Name Input */}
      <View style={tw`mb-4`}>
        <View style={tw`flex-row items-center mb-1`}>
          <Ionicons name="person" size={20} color="#7e22ce" />
          <Text style={tw`ml-2 text-base font-small`}>Name</Text>
        </View>
        <TextInput
          style={tw`border ${errors.name ? "border-red-500" : "border-gray-300"} rounded-md p-3 text-base`}
          placeholder="Your Name"
          value={name}
          onChangeText={(text) => {
            setName(text)
            if (errors.name) {
              setErrors({ ...errors, name: null })
            }
          }}
        />
        {errors.name && <Text style={tw`text-red-500 text-sm mt-1`}>{errors.name}</Text>}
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
        {isGeocodingAddress && <Text style={tw`text-gray-500 text-xs mt-1`}>Searching location...</Text>}
      </View>

      {/* Rescue Status */}
      <View style={tw`mb-4`}>
        <View style={tw`flex-row items-center mb-1`}>
          <FontAwesome6 name="house-flood-water" size={20} color="#7e22ce" />
          <Text style={tw`ml-2 text-base font-small mb-1`}>Rescue Level</Text>
        </View>
        <View
          style={tw`border ${errors.rescueStatus ? "border-red-500" : "border-gray-300"} rounded-md overflow-hidden`}
        >
          <Picker
            selectedValue={rescueStatus}
            onValueChange={(itemValue) => {
              setRescueStatus(itemValue)
              if (errors.floodStatus) {
                setErrors({ ...errors, rescueStatus: null })
              }
            }}
            style={tw`h-12`}
          >
            <Picker.Item label="Select Rescue Level" value="" />
            <Picker.Item label="Minor" value="Low" />
            <Picker.Item label="Emergency" value="High" />
          </Picker>
        </View>
        {errors.rescueStatus && <Text style={tw`text-red-500 text-sm mt-1`}>{errors.rescueStatus}</Text>}
      </View>

      {/* Map */}
      <View style={tw`mb-4`}>
        <View style={tw`flex-row justify-between items-center mb-1`}>
          <Text style={tw`text-base font-medium`}>Pin Location on Map</Text>
          <Text style={tw`text-sm text-gray-500`}>{isReverseGeocoding ? "Getting address..." : "Tap or drag pin"}</Text>
        </View>
        <View style={tw`h-48 border border-gray-300 rounded-md overflow-hidden`}>
          <MapView style={tw`w-full h-full`} region={location} onPress={handleMapPress}>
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

      {/* Request Rescue Button - NEW */}
      <TouchableOpacity style={tw`bg-red-600 p-4 rounded-md items-center mt-2 mb-4`} onPress={handleRescueRequest}>
        <View style={tw`flex-row items-center`}>
          <Ionicons name="warning" size={20} color="#fff" style={tw`mr-2`} />
          <Text style={tw`text-white font-bold text-base`}>REQUEST IMMEDIATE RESCUE</Text>
        </View>
      </TouchableOpacity>

      {/* Submit Button */}
      <TouchableOpacity
        style={[
  tw`bg-purple-700 p-4 rounded-md items-center mt-2`,
  isSubmitting && { opacity: 0.7 }
]}

        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={tw`text-white font-medium text-base`}>Submit Request</Text>
        )}
      </TouchableOpacity>

      {/* Rescue Request Modal - NEW */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={rescueModalVisible}
        onRequestClose={() => setRescueModalVisible(false)}
      >
        <View style={tw`flex-1 justify-center items-center bg-black bg-opacity-50`}>
          <View style={tw`bg-white rounded-lg p-6 w-5/6 max-w-md`}>
            <View style={tw`items-center mb-4`}>
              <Ionicons name="warning" size={48} color="#dc2626" />
              <Text style={tw`text-xl font-bold mt-2 text-center`}>Emergency Rescue Request</Text>
            </View>

            {rescueCoordinates && (
              <View style={tw`mb-4 p-3 bg-gray-100 rounded-md`}>
                <Text style={tw`text-base font-medium mb-2`}>Your Current Location:</Text>
                <Text style={tw`text-sm`}>Latitude: {rescueCoordinates.latitude.toFixed(6)}</Text>
                <Text style={tw`text-sm`}>Longitude: {rescueCoordinates.longitude.toFixed(6)}</Text>
              </View>
            )}

            <Text style={tw`text-base mb-4 text-center`}>
              This will send your current location to emergency services. Are you sure you want to request immediate
              rescue?
            </Text>

            <View style={tw`flex-row justify-between`}>
              <TouchableOpacity
                style={tw`bg-gray-300 py-3 px-6 rounded-md flex-1 mr-2`}
                onPress={() => setRescueModalVisible(false)}
              >
                <Text style={tw` mt-2 text-center font-medium`}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={tw`bg-red-600 py-3 px-6 rounded-md flex-1 ml-2`}
                onPress={submitRescueRequest}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={tw`text-white text-center font-medium`}>Confirm Rescue</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

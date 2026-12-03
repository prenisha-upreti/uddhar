"use client"

import { useState, useEffect } from "react"
import {
  View,
  Text,
  SafeAreaView,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Image
} from "react-native"
import { StatusBar } from "expo-status-bar"
import tw from "twrnc"
import { Ionicons, FontAwesome5, Feather, MaterialIcons,MaterialCommunityIcons,FontAwesome } from "@expo/vector-icons"
import { LinearGradient } from "expo-linear-gradient"
import axios from "axios"
import FloodAlertForm from "D:/uddhar/crisislink1/app/components/floodAlertForm.js"
import  ProfileSidebar from "D:/uddhar/crisislink1/app/components/ProfileSidebar.js"
import AsyncStorage from "@react-native-async-storage/async-storage"

console.log("modalVisible TYPE:", typeof modalVisible);
console.log("isDarkMode TYPE:", typeof isDarkMode);
console.log("location TYPE:", typeof location);
console.log("weather TYPE:", typeof weather);

// Get screen dimensions for responsive design
const { width, height } = Dimensions.get("window")

// API keys and endpoints
const WEATHER_API_KEY = "9e7f8ffc53a6f67f8c8e662ba2adbf3a"
const WEATHER_API_URL = "https://api.openweathermap.org/data/2.5/weather"
const FLOOD_API_URL = "http://192.168.1.6:5000/api/flood-zones" // Example API endpoint

// Weather icon mapping
const getWeatherIcon = (weather) => {
  switch (weather) {
    case "Clear":
      return "sun"
    case "Clouds":
      return "cloud"
    case "Rain":
      return "cloud-rain"
    case "Drizzle":
      return "cloud-drizzle"
    case "Thunderstorm":
      return "cloud-lightning"
    case "Snow":
      return "cloud-snow"
    case "Mist":
    case "Smoke":
    case "Haze":
    case "Dust":
    case "Fog":
      return "cloud-fog"
    default:
      return "cloud"
  }
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState("dashboard")
  const [weatherData, setWeatherData] = useState(null)
  const [floodAlerts, setFloodAlerts] = useState([])
  const [weatherLoading, setWeatherLoading] = useState(true)
  const [floodLoading, setFloodLoading] = useState(true)
  const [weatherError, setWeatherError] = useState(null)
  const [floodError, setFloodError] = useState(null)
  const [city, setCity] = useState("Kathmandu")


  // Fetch weather data
  useEffect(() => {
    const fetchWeatherData = async () => {
      setWeatherLoading(true)
      try {
        const response = await axios.get(WEATHER_API_URL, {
          params: {
            q: city,
            appid: WEATHER_API_KEY,
            units: "metric",
          },
        })

        // Process the weather data
        const processedData = {
          ...response.data,
          name: response.data.name || "Unknown Location",
        }

        setWeatherData(processedData)
        setWeatherError(null)
      } catch (err) {
        console.error("Error fetching weather data:", err)
        setWeatherError("Failed to fetch weather data. Please try again.")
      } finally {
        setWeatherLoading(false)
      }
    }

    fetchWeatherData()
  }, [city])

  // Fetch flood alerts data
  useEffect(() => {
    const fetchFloodAlerts = async () => {
      setFloodLoading(true)
      try {
        const response = await axios.get(`${FLOOD_API_URL}?city=${city}`)

        const processedAlerts = response.data.map((alert) => {
          let locationName = "Unknown Location"
          let address = ""
          
          let coordinates= null
          
          if (alert.name) {
            locationName = alert.name || "Unknown Location"
            if (alert.location.address) {
              address = alert.location.address
              
            }
            
          } else {
            locationName = alert.location
          }
          if (
            Array.isArray(alert.location.coordinates) &&
            alert.location.coordinates.length === 2 &&
            typeof alert.location.coordinates[0] === "number" &&
            typeof alert.location.coordinates[1] === "number"
          ) {
            const latitude = alert.location.coordinates[0]
            const longitude = alert.location.coordinates[1]
          
            coordinates = [latitude, longitude] // or keep as is
          }
        
          return {
            ...alert,
            locationName,
            address,
            coordinates,
            description: typeof alert.description === "object" ? JSON.stringify(alert.description) : alert.description,
          }
        })

        setFloodAlerts(processedAlerts)
        setFloodError(null)
      } catch (err) {
        console.error("Error fetching flood alerts:", err)
        setFloodError("Using local flood data as API is unavailable")

        const fallbackAlerts = [
          {
            id: 1,
            locationName: "Teku",
            address: "Central Kathmandu, Ward 12",
            severity: "HIGH",
            description: "Heavy rainfall expected in the next 24 hours. Residents are advised to stay alert.",
          },
          {
            id: 2,
            locationName: "Kalimati",
            address: "Western Kathmandu, Ward 13",
            severity: "MODERATE",
            description: "Water levels rising near Narayan River. Evacuate if necessary.",
          },
          {
            id: 3,
            locationName: "Thapathali",
            address: "Southern Kathmandu, Ward 9",
            severity: "LOW",
            description: "Moderate rain and potential waterlogging.",
          },
          {
            id: 4,
            locationName: "Balaju",
            address: "Northern Kathmandu, Ward 16",
            severity: "HIGH",
            description: "Flash flood warning due to upstream rainfall. Prepare for evacuation.",
          },
          {
            id: 5,
            locationName: "Kalanki",
            address: "Western Ring Road, Ward 14",
            severity: "MODERATE",
            description: "Drainage systems may be overwhelmed. Move valuables to higher ground.",
          },
          {
            id: 6,
            locationName: "Patan",
            address: "Lalitpur District, South of Bagmati River",
            severity: "LOW",
            description: "Minor flooding possible in low-lying areas. Stay informed.",
          },
        ]
        setFloodAlerts(fallbackAlerts)
      } finally {
        setFloodLoading(false)
      }
    }

    if (weatherData) {
      fetchFloodAlerts()
    }
  }, [weatherData, city])

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "High":
      case "HIGH":
        return "#FF4D4D"
      case "Medium":
      case "MODERATE":
        return "#FFB800"
      case "Low":
      case "LOW":
        return "#4CAF50"
      default:
        return "#4CAF50"
    }
  }

  const isLoading = weatherLoading || floodLoading

  const getErrorMessage = () => {
    if (weatherError && floodError) {
      return "Failed to fetch weather and flood data. Please try again."
    } else if (weatherError) {
      return weatherError
    } else if (floodError) {
      return floodError
    }
    return null
  }

 
  // Function to handle flood alert submission
  const handleFloodAlertSubmit = (alertData) => {
    // In a real app, you would send this to your API
    console.log("Submitting flood alert:", alertData)

    // Add the new alert to the existing alerts
    const newAlert = {
      id: Date.now(), // Generate a temporary ID
      locationName: alertData.location,
      address: alertData.address,
      coordinates:alertData.coordinates,
      severity: alertData.severity,
      description: alertData.description,
      timestamp: new Date().toISOString(),
      isUserReported: true,
    }

    setFloodAlerts([newAlert, ...floodAlerts])
  }

  return (
    <SafeAreaView style={tw`flex-1`}>
      <StatusBar backgroundColor="blue-100" />
      
      <View style={tw`flex-1 bg-blue-100`}>
        {activeScreen === "dashboard" ? (
          <DashboardScreen
            weatherData={weatherData}
            floodAlerts={floodAlerts}
            loading={isLoading}
            error={getErrorMessage()}
            getSeverityColor={getSeverityColor}
            setActiveScreen={setActiveScreen}
            floodError={floodError}
            onSubmitFloodAlert={handleFloodAlertSubmit}
          />
        ) : (
          <FloodAlertsScreen
            weatherData={weatherData}
            floodAlerts={floodAlerts}
            loading={isLoading}
            error={getErrorMessage()}
            getSeverityColor={getSeverityColor}
            setActiveScreen={setActiveScreen}
            floodError={floodError}
            onSubmitFloodAlert={handleFloodAlertSubmit}
          />
        
        )}
        
         
      </View>
    </SafeAreaView>
  )
}


function DashboardScreen({
  weatherData,
  floodAlerts,
  loading,
  error,
  getSeverityColor,
  setActiveScreen,
  floodError,
  onSubmitFloodAlert,
}) {
  const [modalVisible, setModalVisible] = useState(false)
  const [selectedAlert, setSelectedAlert] = useState(null)
  const [reportModalVisible, setReportModalVisible] = useState(false)

//to open sidebar
const openSidebar = () => setIsSidebarOpen(true)
const closeSidebar = () => setIsSidebarOpen(false)
const [user, setUser] = useState(null)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  useEffect(() => {
  const loadUserFromStorage = async () => {
    try {
      const storedUser = await AsyncStorage.getItem("user")
      if (storedUser) {
        setUser(JSON.parse(storedUser))
      }
    } catch (error) {
      console.error("Failed to load user from storage:", error)
    }
  }

  loadUserFromStorage()
}, [])
 
  if (loading && !weatherData) {
    return (
      <View style={tw`flex-1 justify-center items-center`}>
        <ActivityIndicator size="large" color="white" />
        <Text style={tw`text-white mt-4`}>Loading data...</Text>
      </View>
    )
  }

  if (error && !weatherData && !floodAlerts.length) {
    return (
      <View style={tw`flex-1 justify-center items-center px-6`}>
        <FontAwesome5 name="exclamation-circle" size={50} color="white" />
        <Text style={tw`text-white text-center mt-4`}>{error}</Text>
        <TouchableOpacity style={tw`mt-6 bg-white py-2 px-4 rounded-lg`} onPress={() => window.location.reload()}>
          <Text style={tw`text-purple-800 font-bold`}>Retry</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const safeRenderText = (text) => {
    if (text === null || text === undefined) return ""
    if (typeof text === "object") return JSON.stringify(text)
    return String(text)
  }

  const handleFormSubmit = (alertData) => {
    // Call the parent's onSubmit handler
    onSubmitFloodAlert(alertData)

    // Close the modal
    setReportModalVisible(false)
  }

  const handleAlertPress = (alert) => {
    setSelectedAlert(alert)
    setModalVisible(true)
  }


  return (
    <View style={tw`flex-1 mt-2 px-6 pt-2`}>
      
       {/* profile button*/}
        
        <TouchableOpacity
        style={tw` flex-row rounded-full absolute right-6 w-10 h-10 bg-white items-center justify-center shadow-lg mb-3 z-50 `}
        onPress={openSidebar}
      >
          <FontAwesome name="user-circle" size={30} color="black" />
          <ProfileSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        id={user?._id}
        email={user?.email}
      />
        </TouchableOpacity>
        <Image
                        source={require("D:/uddhar/crisislink1/assets/Uddharr.png" )}
                        style={tw`flex-row  absolute  left-7 w-40 h-12 `} // adjust width & height as needed
                        resizeMode="contain" 
                        
                      />

      {weatherData && (
        <View style={tw`mt-12 bg-white/90 rounded-3xl overflow-hidden`}>
          <LinearGradient colors={["#4361ee", "#3f37c9"]} style={tw`px-5 py-4`}>
            <View style={tw`flex-row justify-between items-center`}>
              <View>
                <Text style={tw`text-white text-lg font-bold`}>{safeRenderText(weatherData.name)}</Text>
                <Text style={tw`text-white/80 text-xs`}>{new Date().toDateString()}</Text>
              </View>
              <FontAwesome5 name={getWeatherIcon(weatherData.weather[0].main)} size={36} color="#FFD700" />
            </View>

            <View style={tw`flex-row items-end mt-3`}>
              <Text style={tw`text-white text-5xl font-bold`}>{Math.round(weatherData.main.temp)}°</Text>
              <Text style={tw`text-white/90 text-lg ml-2 mb-1`}>
                {safeRenderText(weatherData.weather[0].description)}
              </Text>
            </View>
          </LinearGradient>
        </View>
      )}

      <View style={tw`mt-6 flex-row justify-between items-center`}>
        <Text style={tw`text-black text-lg font-semibold`}>Flood Alerts</Text>
        <TouchableOpacity onPress={() => setActiveScreen("floodAlerts")}>
          <Text style={tw`text-black`}>View all →</Text>
        </TouchableOpacity>
      </View>

      {floodError && (
        <View style={tw`bg-yellow-100 rounded-lg p-2 mt-2 mb-1`}>
          <Text style={tw`text-yellow-800 text-xs`}>{floodError}</Text>
        </View>
      )}

      {loading && floodAlerts.length === 0 ? (
        <View style={tw`flex-1 justify-center items-center py-10`}>
          <ActivityIndicator size="small" color="white" />
          <Text style={tw`text-black mt-2`}>Loading flood alerts...</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} style={tw`flex-1 mt-2 bg-red`} contentContainerStyle={tw`pb-6`}>
          {floodAlerts.map((alert) => (
            <TouchableOpacity key={alert.id || alert._id} onPress={() => handleAlertPress(alert)}>
              <SimpleFloodAlertCard
                location={safeRenderText(alert.locationName)}
                address={safeRenderText(alert.address)}
                coordinates={(alert.coordinates)}
                severity={safeRenderText(alert.severity || alert.riskLevel)}
                description={safeRenderText(alert.description)}
                color={getSeverityColor(alert.severity || alert.riskLevel)}
                isUserReported={alert.isUserReported}
              />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Alert Detail Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={tw`flex-1 justify-end bg-black bg-opacity-50`}>
          <View style={tw`bg-white rounded-t-3xl max-h-[80%]`}>
            <View style={tw`w-16 h-1 bg-gray-300 rounded-full mx-auto my-3`} />

            <ScrollView style={tw`px-4 pb-8`}>
              {selectedAlert && (
                <View style={tw`py-4`}>
                  <View style={tw`flex-row justify-between items-center mb-4`}>
                    <Text style={tw`text-2xl font-bold text-gray-800`}>
                      {safeRenderText(selectedAlert.locationName)}
                    </Text>
                    <View
                      style={[
                        tw`px-3 py-1 rounded-full`,
                        { backgroundColor: getSeverityColor(selectedAlert.severity || selectedAlert.riskLevel) },
                      ]}
                    >
                      <Text style={tw`text-white text-xs font-bold`}>
                        {safeRenderText(selectedAlert.severity || selectedAlert.riskLevel)}
                      </Text>
                    </View>
                  </View>

                  {selectedAlert.address && (
                    <View style={tw`flex-row items-center mb-4`}>
                      <Feather name="map-pin" size={16} color="#666" style={tw`mr-2`} />
                      <Text style={tw`text-gray-600`}>{safeRenderText(selectedAlert.address)}</Text>
                    </View>
                  )}
                  {selectedAlert.riskLevel && (
                    <View> 
                    <Text style={tw`text-black font-semibold mb-2`}> Risk Level </Text>
                    <View style={tw`flex-row items-center mb-4`}>
                      <MaterialCommunityIcons name="speedometer-medium" size={16} color="#666" style={tw`mr-2`} />
                      <Text style={tw`text-gray-600`}>{safeRenderText(selectedAlert.riskLevel)}</Text>
                    </View>
                    </View>
                  )}
                  {selectedAlert.coordinates && (
                    <View> 
                    <Text style={tw`text-black font-semibold mb-2 `}>Latitude and Longitude  </Text>
                    <View style={tw`flex-row items-center mb-4`}>
                     
                      <Feather name="globe" size={16} color="#666" style={tw`mr-2`} />
                      <Text style={tw`text-gray-600`}>{safeRenderText(selectedAlert.coordinates)}</Text>
                    </View>
                    </View>
                  )}
                  <View style={tw`mb-4`}>
                    <Text style={tw`text-black font-semibold mb-2`}>Description</Text>
                    <Text style={tw`text-gray-600 leading-relaxed`}>{safeRenderText(selectedAlert.description)}</Text>
                  </View>

                  {selectedAlert.timestamp && (
                    <View style={tw`mb-4`}>
                      <Text style={tw`text-gray-700 font-semibold mb-2`}>Time Reported</Text>
                      <Text style={tw`text-gray-600`}>{new Date(selectedAlert.timestamp).toLocaleString()}</Text>
                    </View>
                  )}

                  {selectedAlert.isUserReported && (
                    <View style={tw`mb-4 bg-blue-50 p-2 rounded-lg`}>
                      <Text style={tw`text-blue-600 text-sm`}>This alert was reported by a community member</Text>
                    </View>
                  )}

                  <TouchableOpacity style={tw`mt-6 bg-gray-200 py-3 rounded-xl`} onPress={() => setModalVisible(false)}>
                    <Text style={tw`text-gray-800 font-semibold text-center`}>Close</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={tw`absolute bottom-6 right-6 w-14 h-14 rounded-full bg-white items-center justify-center shadow-lg`}
        onPress={() => setReportModalVisible(true)}
      >
        <MaterialIcons name="flood" size={24} color="black" />
      </TouchableOpacity>

      {/* Modal Popup with Flood Alert Form */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={reportModalVisible}
        onRequestClose={() => setReportModalVisible(false)}
      >
        <SafeAreaView style={tw`flex-1 justify-end bg-black bg-opacity-50`}>
          <View style={tw`bg-white rounded-t-3xl max-h-[90%]`}>
            <View style={tw`w-16 h-1 bg-gray-300 rounded-full mx-auto my-3`} />

            <ScrollView style={tw`px-4 pb-8`}>
              <View style={tw`flex-row justify-between items-center py-2`}>
                <Text style={tw`text-xl font-bold text-purple-800`}>Report Flood Alert</Text>
                <TouchableOpacity onPress={() => setReportModalVisible(false)}>
                  <Text style={tw`text-gray-500 text-lg`}>Cancel</Text>
                </TouchableOpacity>
              </View>

              <FloodAlertForm onSubmit={handleFormSubmit} />
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  )
}

function FloodAlertsScreen({
  weatherData,
  floodAlerts,
  loading,
  error,
  getSeverityColor,
  setActiveScreen,
  floodError,
  onSubmitFloodAlert,
}) {
  const [modalVisible, setModalVisible] = useState(false)
  const [selectedAlert, setSelectedAlert] = useState(null)
  const [reportModalVisible, setReportModalVisible] = useState(false)

  if (loading && !weatherData && !floodAlerts.length) {
    return (
      <View style={tw`flex-1 justify-center items-center`}>
        <ActivityIndicator size="large" color="white" />
        <Text style={tw`text-black mt-4`}>Loading data...</Text>
      </View>
    )
  }

  if (error && !weatherData && !floodAlerts.length) {
    return (
      <View style={tw`flex-1 justify-center items-center px-6`}>
        <FontAwesome5 name="exclamation-circle" size={50} color="white" />
        <Text style={tw`text-black text-center mt-4`}>{error}</Text>
        <TouchableOpacity style={tw`mt-6 bg-white py-2 px-4 rounded-lg`} onPress={() => window.location.reload()}>
          <Text style={tw`text-purple-800 font-bold`}>Retry</Text>
        </TouchableOpacity>
      </View>
    )
  }

  // Helper function to safely render text
  const safeRenderText = (text) => {
    if (text === null || text === undefined) return ""
    if (typeof text === "object") return JSON.stringify(text)
    return String(text)
  }

  const handleAlertPress = (alert) => {
    setSelectedAlert(alert)
    setModalVisible(true)
  }

  const handleFormSubmit = (alertData) => {
    // Call the parent's onSubmit handler
    onSubmitFloodAlert(alertData)

    // Close the modal
    setReportModalVisible(false)
  }

  return (
    <View style={tw`flex-1 px-6 pt-12`}>
      <TouchableOpacity style={tw`mb-6`} onPress={() => setActiveScreen("dashboard")}>
        <Ionicons name="chevron-back" size={24} color="white" />
      </TouchableOpacity>
 
      <View style={tw`flex-row items-center`}>
        <View style={tw`w-8 h-0.5 bg-white opacity-50 rounded-full`} />
      </View>

      
      {weatherData && (
        <View style={tw`bg-white rounded-xl p-4 mt-5`}>
          <Text style={tw`text-teal-600 text-lg font-bold`}>Weather</Text>
          <View style={tw`flex-row items-center justify-between mt-2`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-gray-800`}>
                <Text style={tw`font-semibold`}>Location:</Text> {safeRenderText(weatherData.name)}
              </Text>
              <Text style={tw`text-gray-800 mt-1`}>
                <Text style={tw`font-semibold`}>Temperature:</Text> {Math.round(weatherData.main.temp)}°C
              </Text>
              <Text style={tw`text-gray-800 mt-1`}>
                <Text style={tw`font-semibold`}>Condition:</Text> {safeRenderText(weatherData.weather[0].description)}
              </Text>
              <Text style={tw`text-gray-800 mt-1`}>
                <Text style={tw`font-semibold`}>Wind Speed:</Text> {safeRenderText(weatherData.wind.speed)} km/h
              </Text>
              <Text style={tw`text-gray-800 mt-1`}>
                <Text style={tw`font-semibold`}>Humidity:</Text> {safeRenderText(weatherData.main.humidity)}%
              </Text>
            </View>
            <View style={tw`ml-4`}>
              <FontAwesome5 name={getWeatherIcon(weatherData.weather[0].main)} size={40} color="#FFB800" />
            </View>
          </View>
        </View>
      )}

      <View style={tw`mt-6 flex-1`}>
        <View style={tw`flex-row justify-between items-center mb-4`}>
          <Text style={tw`text-black text-lg font-semibold`}>Flood Alerts</Text>
          {floodError && (
            <View style={tw`bg-yellow-100 rounded-lg px-2 py-1`}>
              <Text style={tw`text-yellow-800 text-xs`}>Using local data</Text>
            </View>
          )}
        </View>

        {loading && floodAlerts.length === 0 ? (
          <View style={tw`flex-1 justify-center items-center py-10`}>
            <ActivityIndicator size="small" color="white" />
            <Text style={tw`text-white mt-2`}>Loading flood alerts...</Text>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={tw`pb-6`}>
            {floodAlerts.map((alert) => (
              <TouchableOpacity key={alert.id || alert._id} onPress={() => handleAlertPress(alert)}>
                <SimpleFloodAlertCard
                  location={safeRenderText(alert.locationName)}
                  address={safeRenderText(alert.address)}
                  coordinates={(alert.coordinates)}
                  severity={safeRenderText(alert.severity || alert.riskLevel)}
                  description={safeRenderText(alert.description)}
                  color={getSeverityColor(alert.severity || alert.riskLevel)}
                  isUserReported={alert.isUserReported}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Alert Detail Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={tw`flex-1 justify-end bg-black bg-opacity-50`}>
          <View style={tw`bg-white rounded-t-3xl max-h-[80%]`}>
            <View style={tw`w-16 h-1 bg-gray-300 rounded-full mx-auto my-3`} />

            <ScrollView style={tw`px-4 pb-8`}>
              {selectedAlert && (
                <View style={tw`py-4`}>
                  <View style={tw`flex-row justify-between items-center mb-4`}>
                    <Text style={tw`text-2xl font-bold text-gray-800`}>
                      {safeRenderText(selectedAlert.locationName)}
                    </Text>
                    <View
                      style={[
                        tw`px-3 py-1 rounded-full`,
                        { backgroundColor: getSeverityColor(selectedAlert.severity || selectedAlert.riskLevel) },
                      ]}
                    >
                      <Text style={tw`text-white text-xs font-bold`}>
                        {safeRenderText(selectedAlert.severity || selectedAlert.riskLevel)}
                      </Text>
                    </View>
                  </View>

                  {selectedAlert.address && (
                    <View style={tw`flex-row items-center mb-4`}>
                      <Feather name="map-pin" size={16} color="#666" style={tw`mr-2`} />
                      <Text style={tw`text-gray-600`}>{safeRenderText(selectedAlert.address)}</Text>
                    </View>
                  )}
                  {selectedAlert.riskLevel && (
                    <View> 
                    <Text style={tw`text-black font-semibold mb-2`}> Risk Level </Text>
                    <View style={tw`flex-row items-center mb-4`}>
                      <MaterialCommunityIcons name="speedometer-medium" size={16} color="#666" style={tw`mr-2`} />
                      <Text style={tw`text-gray-600`}>{safeRenderText(selectedAlert.riskLevel)}</Text>
                    </View>
                    </View>
                  )}
                  {selectedAlert.coordinates && (
                    <View> 
                    <Text style={tw`text-black font-semibold mb-2 `}>Latitude and Longitude  </Text>
                    <View style={tw`flex-row items-center mb-4`}>
                     
                      <Feather name="globe" size={16} color="#666" style={tw`mr-2`} />
                      <Text style={tw`text-gray-600`}>{safeRenderText(selectedAlert.coordinates)}</Text>
                    </View>
                    </View>
                  )}

                  <View style={tw`mb-4`}>
                    <Text style={tw`text-gray-700 font-semibold mb-2`}>Description</Text>
                    <Text style={tw`text-gray-600 leading-relaxed`}>{safeRenderText(selectedAlert.description)}</Text>
                  </View>

                  {selectedAlert.timestamp && (
                    <View style={tw`mb-4`}>
                      <Text style={tw`text-gray-700 font-semibold mb-2`}>Time Reported</Text>
                      <Text style={tw`text-gray-600`}>{new Date(selectedAlert.timestamp).toLocaleString()}</Text>
                    </View>
                  )}

                  {selectedAlert.isUserReported && (
                    <View style={tw`mb-4 bg-blue-50 p-2 rounded-lg`}>
                      <Text style={tw`text-blue-600 text-sm`}>This alert was reported by a community member</Text>
                    </View>
                  )}

                  <TouchableOpacity style={tw`mt-6 bg-gray-200 py-3 rounded-xl`} onPress={() => setModalVisible(false)}>
                    <Text style={tw`text-gray-800 font-semibold text-center`}>Close</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={tw`absolute bottom-6 right-6 w-14 h-14 rounded-full bg-white items-center justify-center shadow-lg`}
        onPress={() => setReportModalVisible(true)}
      >
        <MaterialIcons name="flood" size={24} color="black" />
      </TouchableOpacity>

      {/* Modal Popup with Flood Alert Form */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={reportModalVisible}
        onRequestClose={() => setReportModalVisible(false)}
      >
        <SafeAreaView style={tw`flex-1 justify-end bg-black bg-opacity-50`}>
          <View style={tw`bg-white rounded-t-3xl max-h-[90%]`}>
            <View style={tw`w-16 h-1 bg-gray-300 rounded-full mx-auto my-3`} />

            <ScrollView style={tw`px-4 pb-8`}>
              <View style={tw`flex-row justify-between items-center py-2`}>
                <Text style={tw`text-xl font-bold text-purple-800`}>Report Flood Alert</Text>
                <TouchableOpacity onPress={() => setReportModalVisible(false)}>
                  <Text style={tw`text-gray-500 text-lg`}>Cancel</Text>
                </TouchableOpacity>
              </View>

              <FloodAlertForm onSubmit={handleFormSubmit} />
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  )
}

function SimpleFloodAlertCard({ location,coordinates, address, severity, description, color, isUserReported }) {
  return (
    <View style={tw`mb-3 bg-white rounded-xl overflow-hidden shadow-sm`}>
      <View style={tw`p-4 relative`}>
        {/* Location and Badge */}
        <View style={tw`flex-row justify-between items-center mb-1`}>
          <Text style={tw`text-gray-800 font-bold text-xl`}>{location}</Text>
          <View style={[tw`px-3 py-1 rounded-full`, { backgroundColor: color }]}>
            <Text style={tw`text-white text-xs font-bold`}>{severity}</Text>
          </View>
        </View>

        {/* Address (if available) */}
        {address ? (
          <View style={tw`flex-row items-center mb-2`}>
            <Feather name="map-pin" size={14} color="#666" style={tw`mr-1`} />
            <Text style={tw`text-gray-500 text-sm`}>{address}</Text>
          </View>
        ) : null}
        
        {/* Description */}
        <Text style={tw`text-gray-600`}>{description}</Text>

        {/* User reported indicator */}
        {isUserReported && (
          <View style={tw`mt-2`}>
            <Text style={tw`text-blue-600 text-xs`}>Community reported</Text>
          </View>
        )}

        {/* Touch indicator */}
        <View style={tw`mt-2 flex-row items-center justify-end`}>
          <Text style={tw`text-gray-400 text-xs`}>Tap for details</Text>
          <Feather name="chevron-right" size={12} color="#999" style={tw`ml-1`} />
        </View>
      </View>
    </View>
  )
}
 
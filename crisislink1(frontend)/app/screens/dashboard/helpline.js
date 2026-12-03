"use client"

import { useState, useEffect } from "react"
import { Text, View, TouchableOpacity, StatusBar, Image, SafeAreaView, FlatList, TextInput } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import axios from "axios"
import tw from "twrnc"
import * as Linking from "expo-linking"

const Helpline = () => {
  const [showHospitals, setShowHospitals] = useState(true)
  const [hospitals, setHospitals] = useState([])
  const [emergencyServices, setEmergencyServices] = useState([])
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    const fetchData = async () => {
      try {
        const hospitalRes = await axios.get("http://192.168.1.6:5000/api/helplines")
        const emergencyRes = await axios.get("http://192.168.1.6:5000/api/emergencies")

        if (hospitalRes && hospitalRes.data) {
          setHospitals(hospitalRes.data)
        }
        if (emergencyRes && emergencyRes.data) {
          setEmergencyServices(emergencyRes.data)
        }
      } catch (error) {
        console.error("Fetch error:", error.message)
      }
    }

    fetchData()
  }, [])

  const getStatusColor = (status) => {
    switch (status) {
      case "online":
        return "bg-blue-500"
      case "away":
        return "bg-yellow-400"
      default:
        return "bg-gray-400"
    }
  }

  const handleCall = (phoneNumber) => {
    Linking.openURL(`tel:${phoneNumber}`).catch((err) => console.error("Error opening URL:", err))
  }

  const renderContactCard = (item) => (
    <View style={tw`w-40 mx-1 mb-4 bg-white rounded-2xl border border-gray-200 p-4 items-center shadow-sm`}>
      {/* Avatar with status */}
      <View style={tw`relative mb-3`}>
        <Image
          source={require("D:/uddhar/crisislink1/assets/avatar.webp")}
          style={tw`w-16 h-16 rounded-full bg-gray-200`}
        />
        <View
          style={tw`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${getStatusColor(item.status)}`}
        />
      </View>

      {/* Name */}
      <Text style={tw`text-base font-semibold text-gray-900 text-center mb-1`}>{item.name}</Text>

      {/* Location/Role */}
      <Text style={tw`text-xs text-gray-500 text-center mb-2`}>{item.location}</Text>

      {/* Email */}
      <Text style={tw`text-xs text-purple-600 text-center mb-3 font-medium`}>{item.email || item.number}</Text>

      {/* Call Button */}
      <TouchableOpacity
        style={tw`bg-green-500 w-10 h-10 rounded-full items-center justify-center`}
        onPress={() => handleCall(item.number)}
      >
        <Ionicons name="call" size={20} color="white" />
      </TouchableOpacity>
    </View>
  )

  const renderList = (data) => (
    <FlatList
      data={data}
      renderItem={({ item }) => renderContactCard(item)}
      keyExtractor={(item, index) => index.toString()}
      scrollEnabled={true}
      showsVerticalScrollIndicator={true}
      contentContainerStyle={tw`py-4 px-4`}
      numColumns={2}
    />
  )

 const filterContacts = (data) => {
  if (!searchQuery.trim()) return data
  return data.filter((item) =>
    (item.name ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.location ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.email ?? "").toLowerCase().includes(searchQuery.toLowerCase())
  )
}


  return (
    <SafeAreaView style={tw`flex-1 bg-[#6488EA]`}>
      <StatusBar backgroundColor="#6488EA" />

      {/* Header */}
      <View style={tw`px-4 py-4 flex-row items-center justify-between`}>
        <View style={tw`w-8`} />
        <Text style={tw`text-white text-xl font-medium`}>CONTACT</Text>
        <View style={tw`w-8 flex-row justify-end`} />
      </View>

      {/* Toggle Buttons */}
      <View style={tw`flex-row px-4 py-2 bg-[#5856D6]`}>
        <TouchableOpacity
          style={tw`flex-1 py-1 items-center rounded-full ${showHospitals ? "bg-white bg-opacity-20" : ""}`}
          onPress={() => setShowHospitals(true)}
        >
          <Text style={tw`font-medium text-white`}>Hospitals</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={tw`flex-1 py-1 items-center rounded-full ${!showHospitals ? "bg-white bg-opacity-20" : ""}`}
          onPress={() => setShowHospitals(false)}
        >
          <Text style={tw`font-medium text-white`}>Emergency</Text>
        </TouchableOpacity>
      </View>

      <View style={tw`flex-1 bg-white rounded-t-3xl`}>
        <View style={tw`px-4 py-3 border-b border-gray-200`}>
          <View style={tw`flex-row items-center bg-gray-100 rounded-full px-3 py-2`}>
            <Ionicons name="search" size={18} color="#999" />
            <TextInput
              style={tw`flex-1 ml-2 text-gray-800`}
              placeholder="Search by name, location..."
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons name="close-circle" size={18} color="#999" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {showHospitals ? renderList(filterContacts(hospitals)) : renderList(filterContacts(emergencyServices))}
      </View>
    </SafeAreaView>
  )
}

export default Helpline

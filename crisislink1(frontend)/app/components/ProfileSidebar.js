"use client"

import { useRef, useEffect } from "react"
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  ScrollView,
  Image,
  Alert,
} from "react-native"
import { Ionicons, Feather } from "@expo/vector-icons"
import tw from "twrnc"
import { useRouter } from "expo-router"
import AsyncStorage from "@react-native-async-storage/async-storage"

export default function ProfileSidebar({ isOpen, onClose, id, email }) {
  const slideAnim = useRef(new Animated.Value(300)).current
  const router = useRouter()

  const handleProfilePress = () => {
    router.push("screens/home_page/login")
  }

  // ✅ LOGOUT HANDLER (NO UI CHANGE)
  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove(["token", "user", "email"])
              onClose()
              router.replace("screens/home_page/login")
            } catch (err) {
              Alert.alert("Error", "Failed to logout")
            }
          },
        },
      ]
    )
  }

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: isOpen ? 0 : 300,
      duration: 300,
      useNativeDriver: true,
    }).start()
  }, [isOpen])

  if (!isOpen) return null

  return (
    <View style={tw`absolute inset-0 z-40`}>
      {/* Overlay */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={onClose}
        style={tw`absolute inset-0 bg-black`}
      />

      {/* Sidebar */}
      <Animated.View
        style={[
          {
            position: "absolute",
            top: 0,
            right: 0,
            height: "450",
            width: "288",
            backgroundColor: "#accbff",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.25,
            shadowRadius: 10,
            elevation: 5,
            zIndex: 50,
            padding: 16,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        <View style={tw`flex-col h-full bg-[#accbff]`}>
          {/* Close */}
          <TouchableOpacity
            onPress={onClose}
            style={tw`absolute top-4 left-4 p-2 z-50`}
          >
            <Ionicons name="close" size={24} color="black" />
          </TouchableOpacity>

          {/* Profile Header */}
          <View style={tw`pt-12 pb-6 items-center`}>
            <View style={tw`relative w-24 h-24 mb-3`}>
              <Image
                source={require("D:/uddhar/crisislink1/assets/avatar.webp")}
                style={tw`w-24 h-24 rounded-full border-2 border-white bg-white`}
              />
              <TouchableOpacity
                style={tw`absolute bottom-0 right-0 bg-white rounded-full p-1`}
              >
                <Ionicons name="settings" size={16} color="black" />
              </TouchableOpacity>
            </View>
            {/* <Text style={tw`text-xl font-semibold mt-4`}>
              {id || "Guest"}
            </Text> */}
            <Text style={tw`text-gray-500 text-sm`}>
              {email || "guest@example.com"}
            </Text>
          </View>

          {/* Menu */}
          <ScrollView style={tw`flex-1 px-4 py-6`}>
            <TouchableOpacity
              style={tw`flex-row items-center mb-4`}
              onPress={handleProfilePress}
            >
              <Feather name="user" size={20} color="black" style={tw`mr-4`} />
              <Text style={tw`text-black`}>My Profile</Text>
            </TouchableOpacity>

            <TouchableOpacity style={tw`flex-row items-center mt-4`}>
              <Ionicons name="settings" size={20} color="black" style={tw`mr-4`} />
              <Text style={tw`text-black`}>Settings</Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Logout */}
          <View style={tw`px-4 py-6 border-t border-gray-200`}>
            <TouchableOpacity
              style={tw`flex-row items-center`}
              onPress={handleLogout}
            >
              <Feather name="log-out" size={20} color="black" style={tw`mr-4`} />
              <Text style={tw`text-black`}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </View>
  )
}

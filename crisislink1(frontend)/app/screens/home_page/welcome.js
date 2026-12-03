"use client"

import { useState } from "react"
import {
  View,
  TouchableOpacity,
  StatusBar,
  SafeAreaView,
  Dimensions,
  Text,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  Linking,
} from "react-native"

import tw from "twrnc"
import Animated, {
  FlipInEasyX,
  BounceIn,
  FadeInLeft,
  FadeInRight,
} from "react-native-reanimated"

import { useRouter } from "expo-router"
import { FileText, MapPin, Phone, AlertTriangle } from "react-native-feather"

const QuickActionsCard = ({ icon: Icon, label, onPress }) => (
  <TouchableOpacity onPress={onPress} style={tw`w-1/2 px-3 py-2`}>
    <View style={tw`w-full h-30 rounded-2xl border border-gray-200 py-8 items-center justify-center`}>
      <View style={tw`w-12 h-12 rounded-full bg-purple-100 items-center justify-center mb-2`}>
        <Icon width={30} height={30} color="#a855f7" />
      </View>
      <Text style={tw`text-sm font-semibold text-gray-900 text-center`}>
        {label}
      </Text>
    </View>
  </TouchableOpacity>
)

export default function WelcomeScreen() {
  const router = useRouter()
  const { width, height } = Dimensions.get("window")

  const [reportModalVisible, setReportModalVisible] = useState(false)
  const [activeScreen, setActiveScreen] = useState(null)
  const [loading, setLoading] = useState(false)

  // Drainage form states
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [issue, setIssue] = useState("")
  const [location, setLocation] = useState("")
  const [description, setDescription] = useState("")

  const handleDrainageSubmit = async () => {
    if (!name || !phone || !location || !description) {
      Alert.alert("Error", "Please fill all required fields")
      return
    }

    setLoading(true)

    try {
      const res = await fetch("http://192.168.1.6:5000/api/drainage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          area: location,
          latitude: 27.7172,
          longitude: 85.324,
          message: description,
        }),
      })

      if (!res.ok) throw new Error("Failed to submit report")

      Alert.alert("Success", "Drainage report submitted successfully")

      // Reset form
      setName("")
      setPhone("")
      setIssue("")
      setLocation("")
      setDescription("")
      setReportModalVisible(false)
    } catch (err) {
      Alert.alert("Error", err.message)
    } finally {
      setLoading(false)
    }
  }

  const actions = [
    {
      label: "Drainage Report",
      icon: FileText,
      onPress: () => setReportModalVisible(true),
    },
    {
      label: "Evacuation Centers",
      icon: MapPin,
      onPress: () => setActiveScreen("evacuation"),
    },
    {
      label: "Hotlines",
      icon: Phone,
      onPress: () =>
        Alert.alert("Emergency Hotlines", "", [
          { text: "Police (100)", onPress: () => Linking.openURL("tel:100") },
          { text: "Ambulance (102)", onPress: () => Linking.openURL("tel:102") },
          { text: "Fire (101)", onPress: () => Linking.openURL("tel:101") },
          { text: "Cancel", style: "cancel" },
        ]),
    },
    {
      label: "Safety Tips",
      icon: AlertTriangle,
      onPress: () => setActiveScreen("safety"),
    },
  ]

  return (
    <SafeAreaView style={tw`flex-1 bg-white`}>
      <StatusBar barStyle="dark-content" />

      {/* BACKGROUND */}
      <Animated.Image
        entering={FadeInRight.duration(200)}
        source={require("D:/uddhar/crisislink1/assets/background.png")}
        style={tw`absolute w-full h-full`}
        resizeMode="cover"
      />

      {/* LOGO */}
      <Animated.Image
        entering={FlipInEasyX.duration(300)}
        source={require("D:/uddhar/crisislink1/assets/Uddharr.png")}
        style={[tw`w-3/4 self-center`, { height: height * 0.15 }]}
        resizeMode="contain"
      />

      {/* WELCOME */}
      <Animated.Text
        entering={BounceIn.delay(300).duration(100).springify().damping(5)}
        style={[
          tw`text-black font-bold text-center`,
          { fontSize: Math.min(width, height) * 0.1, marginTop: height * 0.1 },
        ]}
      >
        WELCOME!
      </Animated.Text>

      {/* QUICK ACTIONS */}
      <View style={tw`px-4 pt-15 pb-2 mt-2`}>
        <Text style={tw`text-3xl font-bold text-white mb-2 text-center`}>
          Quick Actions
        </Text>

        <View style={tw`flex-row flex-wrap`}>
          {actions.map((item, index) => (
            <QuickActionsCard key={index} {...item} />
          ))}
        </View>
      </View>

      {/* DASHBOARD */}
      <View style={tw`flex-1 justify-center items-center mb-3`}>
        <TouchableOpacity
          style={[
            tw`bg-teal-500 rounded-3xl items-center justify-center`,
            { width: width * 0.5, paddingVertical: height * 0.012 },
          ]}
          onPress={() => router.push("screens/dashboard/home")}
        >
          <Text style={tw`text-white font-bold text-lg`}>DASHBOARD</Text>
        </TouchableOpacity>
      </View>

      {/* LOGIN */}
      <Animated.View entering={FadeInRight.delay(400)} style={tw`items-center mb-5`}>
        <TouchableOpacity
          style={[
            tw`bg-teal-500 rounded-3xl items-center justify-center`,
            { width: width * 0.5, paddingVertical: height * 0.015 },
          ]}
          onPress={() => router.push("screens/home_page/login")}
        >
          <Animated.Text entering={FadeInLeft.delay(400)} style={tw`text-white font-bold text-lg`}>
            LOGIN
          </Animated.Text>
        </TouchableOpacity>
      </Animated.View>

      {/* ================= DRAINAGE MODAL ================= */}
      <Modal visible={reportModalVisible} animationType="slide">
        <SafeAreaView style={tw`flex-1 bg-white p-4`}>
          <Text style={tw`text-2xl font-bold mb-4`}>Drainage Issue Report</Text>

          <TextInput placeholder="Full Name" style={tw`border rounded-xl p-3 mb-3`} value={name} onChangeText={setName} />
          <TextInput placeholder="Phone Number" keyboardType="phone-pad" style={tw`border rounded-xl p-3 mb-3`} value={phone} onChangeText={setPhone} />
          <TextInput placeholder="Issue type (Blocked / Overflow)" style={tw`border rounded-xl p-3 mb-3`} value={issue} onChangeText={setIssue} />
          <TextInput placeholder="Location" style={tw`border rounded-xl p-3 mb-3`} value={location} onChangeText={setLocation} />
          <TextInput placeholder="Description" multiline style={tw`border rounded-xl p-3 h-28 mb-4`} value={description} onChangeText={setDescription} />

          <TouchableOpacity style={tw`bg-teal-500 p-4 rounded-xl mb-3`} onPress={handleDrainageSubmit}>
            <Text style={tw`text-white text-center font-bold`}>
              {loading ? "Submitting..." : "SUBMIT"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setReportModalVisible(false)}>
            <Text style={tw`text-center text-red-500`}>Cancel</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>

      {/* SAFETY TIPS */}
      {activeScreen === "safety" && (
        <Modal visible animationType="slide">
          <SafeAreaView style={tw`flex-1 bg-white p-4`}>
            <Text style={tw`text-2xl font-bold mb-4`}>Flood Safety Tips</Text>
            <ScrollView>
              <Text>• Move to higher ground immediately</Text>
              <Text>• Avoid flood water</Text>
              <Text>• Switch off electricity</Text>
              <Text>• Keep emergency kit ready</Text>
              <Text>• Follow official alerts</Text>
            </ScrollView>
            <TouchableOpacity style={tw`mt-6 bg-teal-500 p-3 rounded-xl`} onPress={() => setActiveScreen(null)}>
              <Text style={tw`text-white text-center`}>Back</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </Modal>
      )}

      {/* EVACUATION */}
      {activeScreen === "evacuation" && (
        <Modal visible animationType="slide">
          <SafeAreaView style={tw`flex-1 bg-white p-4`}>
            <Text style={tw`text-2xl font-bold mb-4`}>Evacuation Centers</Text>
            <ScrollView>
              <Text>📍 School Ground – Ward 5</Text>
              <Text>📍 Community Hall – Ward 8</Text>
              <Text>📍 Municipality Office</Text>
              <Text>📍 Open Stadium</Text>
            </ScrollView>
            <TouchableOpacity style={tw`mt-6 bg-teal-500 p-3 rounded-xl`} onPress={() => setActiveScreen(null)}>
              <Text style={tw`text-white text-center`}>Back</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  )
}

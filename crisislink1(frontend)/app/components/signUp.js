"use client"

import { useState, useEffect } from "react"
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Alert,
} from "react-native"
import tw from "twrnc"
import { Ionicons } from "@expo/vector-icons"
import * as Location from "expo-location"
import * as Notifications from "expo-notifications"

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

export default function SignupForm({ onClose }) {
  // UI state
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState("User")
  const options = ["User", "Rescuer"]

  // Form state
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // OTP state
  const [step, setStep] = useState("register")
  const [otp, setOtp] = useState("")

  // Location
  const [location, setLocation] = useState(null)

  useEffect(() => {
    Notifications.requestPermissionsAsync()
  }, [])

  useEffect(() => {
    if (selected === "Rescuer") getLocation()
  }, [selected])

  const getLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync()
    if (status !== "granted") {
      Alert.alert("Location required", "Rescuer must allow location")
      return
    }

    const loc = await Location.getCurrentPositionAsync({})
    setLocation({
      lat: loc.coords.latitude,
      lng: loc.coords.longitude,
    })
  }

  // REGISTER
  const handleSignup = async () => {
    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match")
      return
    }

    if (!fullName || !phone || !password) {
      Alert.alert("Error", "Required fields missing")
      return
    }

    if (selected === "Rescuer" && !location) {
      Alert.alert("Error", "Location required for rescuer")
      return
    }

    setIsSubmitting(true)

    const body = {
      name: fullName,
      phone,
      password,
      role: selected.toLowerCase(),
      ...(email && { email }),
      ...(selected === "Rescuer" && { location }),
    }

    try {
      const res = await fetch("http://192.168.1.6:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        Alert.alert("Error", data.msg)
        return
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Account Created ✅",
          body: "OTP sent to phone/email",
        },
        trigger: null,
      })

      Alert.alert("Success", data.msg)
      setStep("otp")
    } catch (err) {
      Alert.alert("Error", err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // VERIFY OTP
  const verifyOtp = async () => {
    if (!otp) {
      Alert.alert("Error", "Enter OTP")
      return
    }

    try {
      const res = await fetch("http://192.168.1.6:5000/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp }),
      })

      const data = await res.json()

      if (!res.ok) {
        Alert.alert("Error", data.msg)
        return
      }

      Alert.alert("Verified", "OTP verified successfully")
    } catch (err) {
      Alert.alert("Error", err.message)
    }
  }

  // ================= OTP UI =================
  if (step === "otp") {
    return (
      <View style={tw`flex-1 justify-center bg-white px-6`}>
        <Text style={tw`text-2xl font-bold mb-4`}>Verify OTP</Text>
        <TextInput
          value={otp}
          onChangeText={setOtp}
          keyboardType="numeric"
          placeholder="Enter OTP"
          style={tw`border-b border-gray-300 pb-2 mb-6`}
        />
        <TouchableOpacity
          onPress={verifyOtp}
          style={tw`bg-[#6488EA] py-3 rounded-full`}
        >
          <Text style={tw`text-white text-center font-bold`}>VERIFY</Text>
        </TouchableOpacity>
      </View>
    )
  }

  // ================= REGISTER UI (UNCHANGED) =================
  return (
    <View style={tw`flex-1 bg-white`}>
      <StatusBar backgroundColor="#6488EA" barStyle="light-content" />

      <View style={tw`bg-[#6488EA] pt-12 pb-8 px-6 rounded-b-[40px]`}>
        <Text style={tw`text-white text-3xl font-bold`}>Create Your</Text>
        <Text style={tw`text-white text-3xl font-bold mt-1`}>Account</Text>
      </View>

      <ScrollView style={tw`px-6 pt-8 flex-1`}>
        <Input label="Full Name" value={fullName} onChange={setFullName} />
        <Input label="Phone" value={phone} onChange={setPhone} />
        <Input label="Email (optional)" value={email} onChange={setEmail} />

        <PasswordInput
          label="Password"
          value={password}
          onChange={setPassword}
          show={showPassword}
          toggle={() => setShowPassword(!showPassword)}
        />

        <PasswordInput
          label="Confirm Password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          show={showConfirmPassword}
          toggle={() => setShowConfirmPassword(!showConfirmPassword)}
        />

        {/* Role Dropdown */}
        <Text style={tw`text-rose-800 mb-1`}>Role</Text>
        <TouchableOpacity
          style={tw`border p-3 rounded-lg flex-row justify-between`}
          onPress={() => setOpen(!open)}
        >
          <Text>{selected}</Text>
          <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} />
        </TouchableOpacity>

        {open &&
          options.map((item) => (
            <TouchableOpacity
              key={item}
              style={tw`p-3 border-b`}
              onPress={() => {
                setSelected(item)
                setOpen(false)
              }}
            >
              <Text>{item}</Text>
            </TouchableOpacity>
          ))}

        <TouchableOpacity
          onPress={handleSignup}
          disabled={isSubmitting}
          style={tw`bg-[#6488EA] py-3 rounded-full items-center mt-8`}
        >
          <Text style={tw`text-white font-bold`}>
            {isSubmitting ? "SIGNING UP..." : "SIGN UP"}
          </Text>
        </TouchableOpacity>

        <View style={tw`flex-row justify-center mt-6`}>
          <Text>Already have an account? </Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={tw`text-rose-800 font-bold`}>Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  )
}

// ---------- Reusable Components ----------
const Input = ({ label, value, onChange }) => (
  <View style={tw`mb-5`}>
    <Text style={tw`text-rose-800 mb-1`}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChange}
      style={tw`border-b border-gray-300 pb-2`}
    />
  </View>
)

const PasswordInput = ({ label, value, onChange, show, toggle }) => (
  <View style={tw`mb-5`}>
    <Text style={tw`text-rose-800 mb-1`}>{label}</Text>
    <View style={tw`flex-row items-center border-b border-gray-300 pb-2`}>
      <TextInput
        value={value}
        onChangeText={onChange}
        secureTextEntry={!show}
        style={tw`flex-1`}
      />
      <TouchableOpacity onPress={toggle}>
        <Ionicons name={show ? "eye-off" : "eye"} size={20} />
      </TouchableOpacity>
    </View>
  </View>
)

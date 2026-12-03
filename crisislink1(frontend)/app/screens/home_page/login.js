"use client"

import { useState, useEffect } from "react"
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native"
import tw from "twrnc"
import { Ionicons } from "@expo/vector-icons"
import SignupForm from "D:/uddhar/crisislink1/app/components/signUp.js"
import { useRouter } from "expo-router"
import AsyncStorage from "@react-native-async-storage/async-storage"

export default function LoginScreen() {
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showSignupModal, setShowSignupModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 🔐 FORGOT PASSWORD STATES
  const [forgotVisible, setForgotVisible] = useState(false)
  const [fpPhone, setFpPhone] = useState("")
  const [otp, setOtp] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [step, setStep] = useState(1)
  const [loadingFP, setLoadingFP] = useState(false)

  const router = useRouter()

  // ✅ AUTO LOGIN
  useEffect(() => {
    const checkLogin = async () => {
      const token = await AsyncStorage.getItem("token")
      if (token) router.replace("/screens/dashboard/home")
    }
    checkLogin()
  }, [])

  // ✅ LOGIN
  const handleLogin = async () => {
    if (!phone || !password) {
      Alert.alert("Error", "Phone and password are required")
      return
    }

    setIsSubmitting(true)

    try {
      const res = await fetch("http://192.168.1.6:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.msg || "Login failed")

      await AsyncStorage.multiSet([
        ["token", data.token],
        ["user", JSON.stringify(data.user)],
        ["email", data.user?.email || ""],
      ])

      Alert.alert("Success", "Login successful")
      router.replace("/screens/dashboard/home")
    } catch (err) {
      Alert.alert("Login Error", err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // ✅ FORGOT PASSWORD OPEN
  const handleForgotPassword = () => {
    setStep(1)
    setFpPhone("")
    setOtp("")
    setNewPassword("")
    setForgotVisible(true)
  }

  // 📩 SEND OTP
  const sendOTP = async () => {
    if (!fpPhone) return Alert.alert("Error", "Phone is required")

    setLoadingFP(true)
    try {
      const res = await fetch(
        "http://192.168.1.6:5000/api/auth/forgot-password",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: fpPhone }),
        }
      )

      const data = await res.json()
      if (!res.ok) throw new Error(data.msg)

      Alert.alert("OTP Sent", "Check your phone")
      setStep(2)
    } catch (e) {
      Alert.alert("Error", e.message)
    } finally {
      setLoadingFP(false)
    }
  }

  // 🔑 RESET PASSWORD
  const resetPassword = async () => {
    if (!otp || !newPassword)
      return Alert.alert("Error", "OTP and password required")

    setLoadingFP(true)
    try {
      const res = await fetch(
        "http://192.168.1.6:5000/api/auth/reset-password",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: fpPhone,
            otp,
            newPassword,
          }),
        }
      )

      const data = await res.json()
      if (!res.ok) throw new Error(data.msg)

      Alert.alert("Success", "Password reset successful")
      setForgotVisible(false)
    } catch (e) {
      Alert.alert("Error", e.message)
    } finally {
      setLoadingFP(false)
    }
  }

  return (
    <ScrollView style={tw`flex-1 bg-white`} contentContainerStyle={tw`flex-grow`}>
      <StatusBar backgroundColor="#6488EA" barStyle="light-content" />

      {/* Header */}
      <View style={tw`bg-[#6488EA] pt-12 pb-8 px-6 rounded-b-[40px]`}>
        <Text style={tw`text-white text-3xl font-bold`}>Welcome</Text>
        <Text style={tw`text-white text-3xl font-bold mt-1`}>Login!</Text>
      </View>

      {/* Form */}
      <View style={tw`px-6 pt-8 flex-1`}>
        {/* Phone */}
        <View style={tw`mb-5`}>
          <Text style={tw`text-rose-800 mb-1`}>Phone</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            style={tw`border-b pb-2`}
            keyboardType="phone-pad"
            placeholder="+97798XXXXXXXX"
          />
        </View>

        {/* Password */}
        <View style={tw`mb-1`}>
          <Text style={tw`text-rose-800 mb-1`}>Password</Text>
          <View style={tw`flex-row border-b pb-2`}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              style={tw`flex-1`}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? "eye-off" : "eye"}
                size={20}
                color="#6488EA"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Forgot */}
        <View style={tw`items-end mb-8`}>
          <TouchableOpacity onPress={handleForgotPassword}>
            <Text style={tw`text-gray-500 text-sm`}>Forgot password?</Text>
          </TouchableOpacity>
        </View>

        {/* Login */}
        <TouchableOpacity
          onPress={handleLogin}
          style={tw`bg-[#6488EA] py-3.5 rounded-full items-center`}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={tw`text-white font-bold`}>LOGIN</Text>
          )}
        </TouchableOpacity>

        {/* Signup */}
        <View style={tw`flex-row justify-center mt-auto mb-8`}>
          <Text style={tw`text-gray-500`}>Don't have account? </Text>
          <TouchableOpacity onPress={() => setShowSignupModal(true)}>
            <Text style={tw`text-rose-800`}>Sign up</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SIGNUP MODAL */}
      <Modal transparent visible={showSignupModal}>
        <SignupForm
          onClose={() => setShowSignupModal(false)}
          onSignupSuccess={() => setShowSignupModal(false)}
        />
      </Modal>

      {/* 🔐 FORGOT PASSWORD MODAL */}
      <Modal visible={forgotVisible} transparent animationType="slide">
        <View style={tw`flex-1 bg-black/40 justify-center px-6`}>
          <View style={tw`bg-white rounded-xl p-5`}>
            <Text style={tw`text-lg font-bold mb-4`}>
              {step === 1 ? "Forgot Password" : "Reset Password"}
            </Text>

            {step === 1 && (
              <TextInput
                placeholder="Enter phone number"
                value={fpPhone}
                onChangeText={setFpPhone}
                keyboardType="phone-pad"
                style={tw`border-b mb-4 pb-2`}
              />
            )}

            {step === 2 && (
              <>
                <TextInput
                  placeholder="OTP"
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  style={tw`border-b mb-4 pb-2`}
                />
                <TextInput
                  placeholder="New Password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry
                  style={tw`border-b mb-4 pb-2`}
                />
              </>
            )}

            <TouchableOpacity
              onPress={step === 1 ? sendOTP : resetPassword}
              style={tw`bg-[#6488EA] py-3 rounded-full items-center`}
              disabled={loadingFP}
            >
              {loadingFP ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={tw`text-white font-bold`}>
                  {step === 1 ? "Send OTP" : "Reset Password"}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setForgotVisible(false)}
              style={tw`mt-3 items-center`}
            >
              <Text style={tw`text-gray-500`}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  )
}

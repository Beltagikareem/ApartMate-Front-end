import React, { useState, useEffect } from 'react';
import { View, Image, Text, SafeAreaView, TouchableOpacity, ScrollView, StatusBar, Alert, ImageBackground, Pressable, LogBox } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import tw from 'twrnc';
import { User, MessageSquare, Mail, ChevronRight } from 'lucide-react-native';
import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { FontAwesome } from '@expo/vector-icons'; // Import FontAwesome

type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Profile: { refresh?: number };
  AccountDetails: undefined;
  MyBookings: undefined;
  PropertyManagement: undefined;
  Wallet: undefined;
  EditProfile: undefined;
};

const Home = () => {

  LogBox.ignoreAllLogs();
  const navigation = useNavigation();
  const route = useRoute();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
  
      if (!token) {
        setError('Not authenticated');
        navigation.navigate('Login');  // Navigate if no token
        setLoading(false);
        return;
      }
  
      const response = await axios.get(
        'https://apartmate.sitevendor.online/profile', 
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
  
      setUserData(response.data.user);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching profile:', error);
      setLoading(false);
  
      // Handle 401 Unauthorized
      if (error.response?.status === 401) {
        await SecureStore.deleteItemAsync('verifyToken'); // Clear invalid token
        navigation.navigate('Login'); // Redirect to Login
      }
      // Other error handling remains the same
      else if (error.response?.status === 403) {
        setError('Account not verified. Please verify your account.');
      } else if (error.response?.status === 404) {
        setError('User not found.');
      } else {
        setError(error.message || 'Failed to load profile');
      }
    }
  };


  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={tw`flex-1`}>
        {/* Header Section with Image */}
        <View style={tw`relative`}>
          <Image 
            source={require('../assets/student-room.jpg')} 
            style={tw`w-full h-72 opacity-70`}
          />
          
          {/* Logo */}
          <View style={tw`absolute top-4 left-0 right-0 items-center`}>
            <Image 
              source={require('../assets/logo.png')} 
              style={tw`w-35 h-30 mt-[-40]`}
              resizeMode="contain"
            />
          </View>
          
          {/* User profile icon */}
          <TouchableOpacity 
            style={tw`absolute top-4 right-4`}
            onPress={() => navigation.navigate('Profile')}
          >
            <View style={tw`w-8 h-8 bg-[#1a1a1a]/80 rounded-md items-center justify-center`}>
              <User size={20} color="#ffe5b6" />
            </View>
          </TouchableOpacity>
          
          {/* Title Overlay - Centered */}
          <View style={tw`absolute top-0 bottom-0 left-0 right-0 items-center justify-center`}>
            <View>
             <Text style={tw`text-white text-2xl font-bold text-center`}>
              Your Home Away From Home,
              </Text>
              <Text style={tw`text-white text-2xl font-bold text-center`}>
              Made Simple.
              </Text>
            </View>
          </View>
        </View>
        
        {/* Features/Benefits Section - Rounded and Semi-transparent */}
        <View style={tw`mx-4 mt-[-110] mb-17 rounded-xl bg-[#1a1a1a]/90 shadow-lg`}>
          <View style={tw`flex-row justify-around py-4`}>
            <View style={tw`items-center`}>
              <Text style={tw`text-[#ffe5b6] text-xs`}>✓ Verified Listings</Text>
            </View>
            <View style={tw`items-center`}>
              <Text style={tw`text-[#ffe5b6] text-xs`}>✓ Price-Match Guarantee</Text>
            </View>
            <View style={tw`items-center`}>
              <Text style={tw`text-[#ffe5b6] text-xs`}>✓ 24/7 Assistance</Text>
            </View>
          </View>
        </View>
        
        {/* How to Book Section */}
        <View style={tw`px-5 py-6`}>
          <View style={tw`flex-row items-center justify-between mb-4`}>
            {userData?.role === 'renter' ? (
              <ImageBackground source={require("../assets/Students.png")} style={tw`w-full h-40 flex-row p-1 rounded-xl overflow-hidden justify-between items-end`} imageStyle={tw`rounded-xl`}>
                <View style={tw`items-center flex-row justify-between w-full`}>
                  <Text style={tw`text-xl text-white font-bold`}>
                    Book Yours Now
                  </Text>
                  <Pressable onPress={() => navigation.navigate('SearchProperty')}>
                    <ChevronRight size={40} color="#ffffff" />
                  </Pressable>
                </View>
              </ImageBackground>
            ) : (
              <ImageBackground source={require("../assets/Landlords.png")} style={tw`w-full h-40 flex-row p-1 rounded-xl overflow-hidden justify-between items-end`} imageStyle={tw`rounded-xl`}>
                <View style={tw`items-center flex-row justify-between w-full`}>
                  <Text style={tw`text-xl text-white font-bold`}>
                    Add Property 
                  </Text>
                  <Pressable onPress={() => navigation.navigate('AddProperty')}>
                    <ChevronRight size={40} color="#ffffff" />
                  </Pressable>
                </View>
              </ImageBackground>
            )}
          </View>
          
          {/* Get in Touch Section */}
          <View>
            <Text style={tw`text-[#ffe5b6] font-bold text-2xl text-center mb-1 mt-5`}>
              Get in Touch
            </Text>
            <Text style={tw`text-[#f4f4f4] text-center text-sm mb-4`}>
              If you have any questions, feel free to contact us
            </Text>
            
            {/* Contact Buttons - Modified to be left-aligned with chevron */}
            <TouchableOpacity 
              style={tw`border border-[#ffe5b6]/20 py-3 rounded-md mb-3 flex-row items-center justify-between px-4 bg-[#1a1a1a]`}
              onPress={() => navigation.navigate('Chat')}
            >
              <View style={tw`flex-row items-center`}>
                <MessageSquare size={22} color="#ffe5b6" style={tw`mr-3`} />
                <Text style={tw`text-[#ffe5b6] font-semibold`}>
                  Chat With Us
                </Text>
              </View>
              <ChevronRight size={18} color="#ffe5b6" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={tw`border border-[#ffe5b6]/20 py-3 rounded-md mb-3 flex-row items-center justify-between px-4 bg-[#1a1a1a]`}
              onPress={() => Linking.openURL("https://wa.me/+201149492200")}
            >
              <View style={tw`flex-row items-center`}>
                <FontAwesome name="whatsapp" size={22} color="#ffe5b6" style={tw`mr-3`} />
                <Text style={tw`text-[#ffe5b6] font-semibold`}>
                  Whatsapp
                </Text>
              </View>
              <ChevronRight size={18} color="#ffe5b6" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={tw`border border-[#ffe5b6]/20 py-3 rounded-md mb-6 flex-row items-center justify-between px-4 bg-[#1a1a1a]`}
              onPress={() => Linking.openURL("mailto:beltagiikareem@gmail.com")}
            >
              <View style={tw`flex-row items-center`}>
                <Mail size={22} color="#ffe5b6" style={tw`mr-3`} />
                <Text style={tw`text-[#ffe5b6] font-semibold`}>
                  Email
                </Text>
              </View>
              <ChevronRight size={18} color="#ffe5b6" />
            </TouchableOpacity>

          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Home;
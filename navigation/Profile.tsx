import React, { useState, useEffect } from 'react';
import { View, Image, Text, SafeAreaView, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import tw from 'twrnc';
import { ChevronLeft, ChevronRight, User, Calendar, Home, Wallet } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import axios from 'axios';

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

type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Profile'>;

type Props = {
  signOut: () => void;
  route?: {
    params?: {
      refresh?: number;
    };
  };
};

const getInitials = (name: string) => {
  if (!name) return '';
  const names = name.split(' ');
  let initials = names[0].substring(0, 1).toUpperCase();
  if (names.length > 1) {
    initials += names[names.length - 1].substring(0, 1).toUpperCase();
  }
  return initials;
};

const Profile = ({ signOut, route }: Props) => {
  const [userType, setUserType] = useState<string | null>(null);
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const [userData, setUserData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(Date.now());

  useFocusEffect(
    React.useCallback(() => {
      if (route?.params?.refresh) { // Check if route exists before accessing params
        setRefreshTrigger(route.params.refresh);
      }
      fetchProfile();
    }, [route?.params?.refresh]) // Include optional chaining in dependencies
  );

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      const response = await axios.get(
        `https://apartmate.sitevendor.online/profile?refresh=${refreshTrigger}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      setUserData(response.data.user);
      setUserType(response.data.user.role);
      setIsLoading(false);
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      if (error.response) {
        if (error.response.status === 403) {
          setError('Account not verified. Please verify your account.');
        } else if (error.response.status === 404) {
          setError('User not found.');
        } else {
          setError('Failed to load profile. Please try again.');
        }
      } else {
        setError('Network error. Please check your connection.');
      }
      setIsLoading(false);
    }
  };

  const renterMenuItems = [
    {
      id: 'account',
      title: 'Account Details',
      icon: <User size={22} color="#ffe5b6" />,
      onPress: () => navigation.navigate('AccountDetails'),
      availableTo: ['renter', 'landlord']
    },
    {
      id: 'bookings',
      title: 'My Bookings',
      icon: <Calendar size={22} color="#ffe5b6" />,
      onPress: () => navigation.navigate('MyBookings'),
      availableTo: ['renter']
    },
  ];

  const landlordMenuItems = [
    {
      id: 'account',
      title: 'Account Details',
      icon: <User size={22} color="#ffe5b6" />,
      onPress: () => navigation.navigate('AccountDetails'),
      availableTo: ['renter', 'landlord']
    },
    {
      id: 'property',
      title: 'Property Management',
      icon: <Home size={22} color="#ffe5b6" />,
      onPress: () => navigation.navigate('PropertyManagement'),
      availableTo: ['landlord']
    },
    {
      id: 'wallet',
      title: 'Wallet',
      icon: <Wallet size={22} color="#ffe5b6" />,
      onPress: () => navigation.navigate('Wallet'),
      availableTo: ['landlord']
    },
  ];

  const handleLogout = async () => {
    try {
      await SecureStore.deleteItemAsync('verifyToken');
      signOut();
    } catch (error) {
      console.log('Logout error:', error);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-[#ffe5b6] mt-4`}>Loading Account...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <ScrollView style={tw`flex-1`}>
        <View style={tw`p-5`}>
          <TouchableOpacity onPress={() => navigation.navigate('Home')}>
            <ChevronLeft size={24} color="#ffe5b6" style={tw`mb-9`} />
          </TouchableOpacity>

          <View style={tw`flex-row items-center mb-8`}>
            <View style={tw`relative`}>
              <View style={tw`rounded-full h-20 w-20 justify-center items-center overflow-hidden bg-[#1a1a1a] border-2 border-[#333333]`}>
                {userData?.profilePicture ? (
                  <Image 
                    source={{ uri: userData.profilePicture }} 
                    style={tw`h-full w-full`}
                  />
                ) : (
                  <Text style={tw`text-2xl font-bold text-[#ffe5b6]`}>
                    {getInitials(userData?.fullName || '')}
                  </Text>
                )}
              </View>
            </View>
            
            <View style={tw`ml-4`}>
              <Text style={tw`text-xl font-bold text-[#ffe5b6]`}>{userData?.fullName}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('EditProfile')}>
                <Text style={tw`text-[#f4f4f4] text-sm`}>@{userData?.username}</Text>
              </TouchableOpacity>
              <Text style={tw`text-[#f4f4f4] text-sm`}>User Type: {userData?.role}</Text>
            </View>
          </View>

          <View>
            {(userData?.role === 'renter' ? renterMenuItems : landlordMenuItems).map((item) => (
              <TouchableOpacity 
                key={item.id}
                onPress={item.onPress}
                style={tw`flex-row items-center justify-between p-4 mb-2 rounded-lg border border-[#ffe5b6]/20 bg-[#1a1a1a]`}
              >
                <View style={tw`flex-row items-center`}>
                  {item.icon}
                  <Text style={tw`ml-3 text-[#ffe5b6]`}>{item.title}</Text>
                </View>
                <ChevronRight size={20} color="#ffe5b6" />
              </TouchableOpacity>
            ))}
          </View>

          <View style={tw`items-center mt-8`}>
            <TouchableOpacity 
              style={tw`bg-red-700 px-8 py-3 rounded-md`}
              onPress={handleLogout}
            >
              <Text style={tw`text-white font-medium`}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Profile;
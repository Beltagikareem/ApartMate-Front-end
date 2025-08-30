import React, { useState, useEffect } from 'react';
import { View, Image, Text, SafeAreaView, TouchableOpacity, StatusBar, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import tw from 'twrnc';
import { ChevronLeft } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import axios from 'axios';

type RootStackParamList = {
  Home: undefined;
  Login: undefined;
  AccountDetails: undefined;
  EditProfile: undefined;
  Profile: undefined;
};

const AccountDetails = () => {
  const navigation = useNavigation();
  const [userData, setUserData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        setError('Not authenticated');
        setIsLoading(false);
        return;
      }

      const response = await axios.get('https://apartmate.sitevendor.online/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setUserData(response.data.user);
      setIsLoading(false);
    } catch (error: any) {
      console.error('Error:', error);
      setError(error.response?.data?.message || 'Failed to load profile');
      setIsLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchProfile();
    }, [])
  );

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
      <StatusBar barStyle="light-content" />
      <ScrollView style={tw`flex-1`}>
        <View style={tw`px-5 py-4`}>
          <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
            <ChevronLeft size={28} color="#ffe5b6" />
          </TouchableOpacity>
        </View>

        <View style={tw`items-center mt-2`}>
          <View style={tw`w-24 h-24 rounded-full overflow-hidden bg-[#ff6b4a] mb-2 border-2 border-[#ff6b4a]`}>
            <Image
              source={userData?.profilePicture ? { uri: userData.profilePicture } : require('../assets/avatar-placeholder.png')}
              style={tw`w-full h-full`}
              resizeMode="cover"
            />
          </View>
          <Text style={tw`text-[#ffe5b6] text-xl font-bold mt-2`}>
            {userData?.fullName}
          </Text>
          <Text style={tw`text-[#9e9e9e] text-sm mb-8`}>
            @{userData?.username}
          </Text>
        </View>

        <View style={tw`px-5 mb-8`}>
          {[
            { label: 'Email', value: userData?.email },
            { label: 'Phone Number', value: userData?.phone },
            { label: 'Password', value: '******************', secure: true },
            { label: 'Role', value: userData?.role }
          ].map((field, index) => (
            <View key={index} style={tw`mb-4`}>
              <Text style={tw`text-white mb-2`}>{field.label}</Text>
              <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
                {field.secure ? (
                  <TextInput
                    value={field.value}
                    secureTextEntry
                    style={tw`py-3 px-4 text-white`}
                    editable={false}
                  />
                ) : (
                  <Text style={tw`py-3 px-4 text-white`}>{field.value}</Text>
                )}
              </View>
            </View>
          ))}

          <TouchableOpacity 
            style={tw`bg-[#e6c587] py-3 rounded-md self-center px-10`}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <Text style={tw`text-black font-bold text-center`}>Edit</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AccountDetails;
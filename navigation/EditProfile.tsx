import React, { useState, useEffect } from 'react';
import { View, Image, Text, SafeAreaView, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import tw from 'twrnc';
import { ChevronLeft, Check } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';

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

type EditProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'EditProfile'>;

const EditProfile = () => {
  const navigation = useNavigation<EditProfileScreenNavigationProp>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(''); // Removed username state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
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

      const userData = response.data.user;
      setFullName(userData.fullName || '');
      setEmail(userData.email || '');
      setPhoneNumber(userData.phone || '');
      setProfileImage(userData.profilePicture);
      setIsLoading(false);
    } catch (error: any) {
      console.error('Error fetching profile data:', error);
      setError(error.response?.data?.message || 'Failed to load profile');
      setIsLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        setError('Not authenticated');
        setIsSaving(false);
        return;
      }

      const updateData: any = {};
      if (fullName) updateData.fullName = fullName;
      if (email) updateData.email = email;
      if (phoneNumber) updateData.phoneNumber = phoneNumber;
      if (password) updateData.password = password;

      await axios.put('https://apartmate.sitevendor.online/profile', updateData, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setIsSaving(false);
      Alert.alert('Success', 'Profile updated successfully');
      navigation.navigate('Profile', { refresh: Date.now() });
    } catch (error: any) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', error.response?.data?.message || 'Update failed');
      setIsSaving(false);
    }
  };

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Need photo library access');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      uploadProfilePicture(result.assets[0].uri);
    }
  };

  const uploadProfilePicture = async (imageUri: string) => {
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        Alert.alert('Error', 'Not authenticated');
        return;
      }

      const formData = new FormData();
      formData.append('profilePicture', {
        uri: imageUri,
        type: 'image/jpeg',
        name: 'profile-picture.jpg',
      } as any);

      await axios.post('https://apartmate.sitevendor.online/profile/picture', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        }
      });

      Alert.alert('Success', 'Profile picture updated');
      await fetchUserData();
    } catch (error: any) {
      console.error('Upload error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Upload failed');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-[#ffe5b6] mt-4`}>Loading Profile...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <ScrollView style={tw`flex-1`}>
        <View style={tw`p-5`}>
          <View style={tw`flex-row justify-between items-center mb-6`}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <ChevronLeft size={24} color="#ffe5b6" />
            </TouchableOpacity>
            <Text style={tw`text-xl font-bold text-[#ffe5b6]`}>Edit Profile</Text>
            <View style={tw`w-6`}></View>
          </View>

          <View style={tw`items-center mb-8`}>
            <TouchableOpacity onPress={pickImage}>
              <View style={tw`relative`}>
                <View style={tw`rounded-full h-24 w-24 justify-center items-center overflow-hidden border-2 border-[#ffe5b6] bg-[#1a1a1a]`}>
                  {profileImage && (
                    <Image 
                      source={{ uri: profileImage }} 
                      style={tw`h-full w-full`}
                    />
                  )}
                </View>
                <View style={tw`absolute bottom-0 right-0 bg-[#ffe5b6] p-2 rounded-full`}>
                  <Check size={14} color="#131313" />
                </View>
              </View>
            </TouchableOpacity>
            <Text style={tw`text-[#ffe5b6] mt-2`}>Tap to change profile picture</Text>
          </View>

          <View style={tw`gap-4`}> {/* Changed from space-y-4 to gap-4 for better control */}
          {['Full Name', 'Email', 'Phone Number', 'Password'].map((field, index) => (
            <View key={index} style={tw`mb-1`}> {/* Added margin-bottom between groups */}
              <Text style={tw`text-[#ffe5b6] mb-1.5`}>{field}</Text>
              <View style={tw`border border-[#ffe5b6]/20 rounded-lg overflow-hidden bg-[#1a1a1a] flex-row items-center`}>
                <TextInput
                  value={[fullName, email, phoneNumber, password][index]}
                  onChangeText={[setFullName, setEmail, setPhoneNumber, setPassword][index]}
                  style={tw`flex-1 p-3 text-[#f4f4f4]`}
                  placeholderTextColor="#666"
                  secureTextEntry={field === 'Password'}
                />
                <TouchableOpacity style={tw`p-3`}>
                  <Check size={18} color="#ffe5b6" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
           

          <View style={tw`items-center mt-8`}>
            <TouchableOpacity 
              style={tw`bg-[#60c17d] w-32 px-4 py-3 rounded-md flex-row justify-center items-center`}
              onPress={handleSaveProfile}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#131313" />
              ) : (
                <Text style={tw`text-[#131313] font-medium text-center`}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default EditProfile;
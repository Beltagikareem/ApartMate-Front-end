import React, { useState } from 'react';
import {
  View, Text, SafeAreaView, Image, Alert, ScrollView, KeyboardAvoidingView, 
  Platform, TouchableWithoutFeedback, Keyboard, TouchableOpacity
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNavigation } from '@react-navigation/native';
import tw from 'twrnc';
import { Input, InputField } from "@/components/ui/input";
import { Button, ButtonText } from "@/components/ui/button";
import { Link, LinkText } from "@/components/ui/link";
import { ChevronDown } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';

// Define navigation types
type RootStackParamList = {
  Login: undefined;
  SignIn: undefined;
  Signup: undefined;
  Home: undefined;
  VerifyMail: { 
    userId: string,
    email: string 
  };
};

const Signup = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList, 'Signup'>>();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');
  const [gender, setGender] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isInvalid, setIsInvalid] = useState(false);
  // Added state for dropdown visibility
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [isGenderDropdownOpen, setIsGenderDropdownOpen] = useState(false);
  
  // Added roleOptions array
  const roleOptions = ['landlord', 'renter'];
  // Added genderOptions array
  const genderOptions = ['Male', 'Female'];

  // Function to fetch userId by email after successful registration
  // const fetchUserIdByEmail = async (userEmail) => {
  //   try {
  //     const response = await axios.post(
  //       'https://apartmate.sitevendor.online/auth/get-user-id',
  //       { email: userEmail },
  //       {
  //         headers: {
  //           'Content-Type': 'application/json',
  //         },
  //       }
  //     );
      
  //     if (response.data && response.data.userId) {
  //       return response.data.userId;
  //     } else {
  //       throw new Error('Failed to retrieve user ID');
  //     }
  //   } catch (error) {
  //     console.error('Error fetching user ID:', error);
  //     throw error; // Re-throw to handle in the parent function
  //   }
  // };

  const handleSignup = async () => {
    if (
      !fullName.trim() ||
      !username.trim() ||
      !email.trim() ||
      !password.trim() ||
      !phone.trim() ||
      !role.trim() ||
      !gender.trim()
    ) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
  
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }
  
    if (!/^\d+$/.test(phone.trim())) {
      Alert.alert('Error', 'Phone number should contain only digits');
      return;
    }
  
    try {
      setIsLoading(true);
  
      const payload = {
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        username: username.trim(),
        phone: phone.trim(),
        role: role.trim(),
        gender: gender.trim(),
      };
  
      console.log('Sending registration data:', payload);
  
      const response = await axios.post(
        'https://apartmate.sitevendor.online/auth/register',
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
  
      // Save email to SecureStore
      await SecureStore.setItemAsync('email', email.trim());

      // Navigate to VerifyMail with response data
      navigation.navigate('VerifyMail', { 
        userId: response.data?.data?.userId || '',
        email: email.trim() 
      });
    
    } catch (error) {
      console.error('Registration error:', error);
      
      let errorMessage = 'Registration failed. Please try again.';
      
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 409) {
          errorMessage = 'An account with this email or username already exists. Please use different credentials or try logging in.';
        } else if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        } else if (error.response?.status === 400) {
          errorMessage = 'Invalid registration data. Please check your inputs and try again.';
        } else if (error.response?.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        }
      }
      
      Alert.alert('Registration Failed', errorMessage, [
        {
          text: 'Try Again',
          style: 'default'
        },
        {
          text: 'Go to Login',
          style: 'cancel',
          onPress: () => navigation.navigate('Login')
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={tw`flex-1`}
      >
        <TouchableWithoutFeedback onPress={() => {
          Keyboard.dismiss();
          setIsRoleDropdownOpen(false); // Close dropdowns when tapping outside
          setIsGenderDropdownOpen(false);
        }}>
          <ScrollView contentContainerStyle={tw`pb-10`} keyboardShouldPersistTaps="handled">
            <View style={tw`items-center px-8 pt-10`}>
              <Image
                source={require('../assets/logo.png')}
                style={tw`w-56 h-56 mb-[-50] mt-[-85]`}
                resizeMode="contain"
              />

              <Text style={tw`text-4xl font-bold text-[#ffe5b6] mb-8`}>
                Signup
              </Text>

              {/* Full Name */}
              <View style={tw`w-full mb-3`}>
                <Text style={tw`text-white mb-2`}>Full Name</Text>
                <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
                  <InputField
                    placeholder="Please Enter Your Full Name"
                    placeholderTextColor="#666"
                    autoCapitalize="words"
                    value={fullName}
                    onChangeText={(text) => {
                      setFullName(text);
                      setIsInvalid(false);
                    }}
                    style={tw`text-white py-3 px-4`}
                  />
                </Input>
              </View>

              {/* Username */}
              <View style={tw`w-full mb-3`}>
                <Text style={tw`text-white mb-2`}>Username</Text>
                <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
                  <InputField
                    placeholder="Choose a Username"
                    placeholderTextColor="#666"
                    autoCapitalize="none"
                    value={username}
                    onChangeText={(text) => {
                      setUsername(text);
                      setIsInvalid(false);
                    }}
                    style={tw`text-white py-3 px-4`}
                  />
                </Input>
              </View>

              {/* Email */}
              <View style={tw`w-full mb-3`}>
                <Text style={tw`text-white mb-2`}>Email</Text>
                <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
                  <InputField
                    placeholder="Please Enter Your Email"
                    placeholderTextColor="#666"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      setIsInvalid(false);
                    }}
                    style={tw`text-white py-3 px-4`}
                  />
                </Input>
              </View>

              {/* Password */}
              <View style={tw`w-full mb-3`}>
                <Text style={tw`text-white mb-2`}>Password</Text>
                <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
                  <InputField
                    secureTextEntry
                    placeholder="Please Enter Your Password"
                    placeholderTextColor="#666"
                    value={password}
                    onChangeText={(text) => {
                      setPassword(text);
                      setIsInvalid(false);
                    }}
                    style={tw`text-white py-3 px-4`}
                  />
                </Input>
              </View>

              {/* Phone */}
              <View style={tw`w-full mb-3`}>
                <Text style={tw`text-white mb-2`}>Phone Number</Text>
                <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
                  <InputField
                    placeholder="Please Enter Your Phone Number"
                    placeholderTextColor="#666"
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={(text) => {
                      setPhone(text);
                      setIsInvalid(false);
                    }}
                    style={tw`text-white py-3 px-4`}
                  />
                </Input>
              </View>

              {/* Gender Dropdown */}
              <View style={tw`w-full mb-3 relative`}>
                <Text style={tw`text-white mb-2`}>Gender</Text>
                <TouchableOpacity 
                  style={tw`border border-[#f4f4f4] rounded-lg py-3 px-4 flex-row justify-between items-center`}
                  onPress={() => {
                    setIsGenderDropdownOpen(!isGenderDropdownOpen);
                    setIsRoleDropdownOpen(false); // Close role dropdown if open
                  }}
                >
                  <Text style={tw`${gender ? 'text-white' : 'text-[#666]'}`}>
                    {gender || "Please Select Your Gender"}
                  </Text>
                  <ChevronDown size={20} color="#ffe5b6" />
                </TouchableOpacity>
                
                {isGenderDropdownOpen && (
                  <View style={tw`absolute top-[76px] left-0 right-0 border border-[#333333] bg-[#1a1a1a] rounded-md overflow-hidden z-10 mt-1`}>
                    {genderOptions.map(option => (
                      <TouchableOpacity 
                        key={option}
                        style={tw`py-3 px-4 border-b border-[#333333]`}
                        onPress={() => {
                          setGender(option);
                          setIsGenderDropdownOpen(false);
                          setIsInvalid(false);
                        }}
                      >
                        <Text style={tw`text-white`}>{option}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Role Dropdown */}
              <View style={tw`w-full mb-3 relative`}>
                <Text style={tw`text-white mb-2`}>Role</Text>
                <TouchableOpacity 
                  style={tw`border border-[#f4f4f4] rounded-lg py-3 px-4 flex-row justify-between items-center`}
                  onPress={() => {
                    setIsRoleDropdownOpen(!isRoleDropdownOpen);
                    setIsGenderDropdownOpen(false); // Close gender dropdown if open
                  }}
                >
                  <Text style={tw`${role ? 'text-white' : 'text-[#666]'}`}>
                    {role || "Please Select Your Role"}
                  </Text>
                  <ChevronDown size={20} color="#ffe5b6" />
                </TouchableOpacity>
                
                {isRoleDropdownOpen && (
                  <View style={tw`absolute top-[76px] left-0 right-0 border border-[#333333] bg-[#1a1a1a] rounded-md overflow-hidden z-10 mt-1`}>
                    {roleOptions.map(option => (
                      <TouchableOpacity 
                        key={option}
                        style={tw`py-3 px-4 border-b border-[#333333]`}
                        onPress={() => {
                          setRole(option);
                          setIsRoleDropdownOpen(false);
                          setIsInvalid(false);
                        }}
                      >
                        <Text style={tw`text-white`}>{option}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Signup Button */}
              <Button
                style={tw`w-[150px] bg-[#ffe5b6] rounded-xl py-3 mt-5`}
                onPress={handleSignup}
                isDisabled={isLoading}
              >
                <ButtonText style={tw`text-black text-center text-[16px] font-bold`}>
                  {isLoading ? 'Processing...' : 'Signup'}
                </ButtonText>
              </Button>

              {/* Login Link */}
              <Link onPress={() => navigation.navigate('Login')} style={tw`mt-7`}>
                <LinkText style={tw`text-white text-center underline`}>
                  Already a Member? <Text style={tw`text-[#ffe5b6] font-medium`}>Login</Text>
                </LinkText>
              </Link>

              {/* Terms */}
              <View style={tw`flex-row flex-wrap justify-center`}>
                <Text style={tw`text-white text-[12.5px] mt-6 text-center`}>
                  By continuing, you agree to our Privacy Policy & Terms of Service
                </Text>
              </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Signup;
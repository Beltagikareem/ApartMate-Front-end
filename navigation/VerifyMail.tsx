import React, { useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import tw from 'twrnc';
import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField } from "@/components/ui/input";
import { Link, LinkText } from "@/components/ui/link";
import { ChevronLeft } from 'lucide-react-native';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Define navigation types
type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  Home: undefined;
  VerifyMail: {
    userId: string;
    email: string;
  };
};

const VerifyMail = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { userId: routeUserId, email: routeEmail } = route.params || {};
  
  // State management with hooks
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [otp, setOtp] = useState('');
  const [userId, setUserId] = useState(routeUserId || '');
  const [email, setEmail] = useState(routeEmail || '');

  React.useEffect(() => {
    const loadEmail = async () => {
      const storedEmail = await SecureStore.getItemAsync('email');
      if (storedEmail) setEmail(storedEmail);
    };
    loadEmail();
  }, []);

  const onVerifyOTP = async () => {

    const email = await SecureStore.getItemAsync('email');

    if (!otp || otp.length < 4) {
      setIsError(true);
      setErrorMessage('Please enter a valid OTP code');
      return;
    }
    
    try {
      setLoading(true);
      
      const response = await axios.post(
        'https://apartmate.sitevendor.online/auth/verify-otp',
        { userId, otp, email },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      
      if (response.data && response.data.status === "VERIFIED") {
        // Store token for auto-login
        if (response.data.token) {
          await SecureStore.setItemAsync('userToken', response.data.token);
        }
        
        setLoading(false);
        setIsSuccess(true);
        setIsError(false);
        
        // Show success message before navigating
        Alert.alert(
          'Success',
          'Your email has been verified successfully!',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Login')
            }
          ]
        );
      } else {
        setLoading(false);
        setIsError(true);
        setErrorMessage('Verification failed. Please try again.');
      }
    } catch (error) {
      console.error('OTP verification error:', error);
      
      let errorMsg = 'Verification failed. Please try again.';
      
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        errorMsg = error.response.data.message;
      }
      
      setLoading(false);
      setIsError(true);
      setErrorMessage(errorMsg);
    }
  };

  const onResendOTP = async () => {
    if (!email) {
      setIsError(true);
      setErrorMessage('Email address is missing');
      return;
    }
    
    try {
      setLoading(true);
      
      const response = await axios.post(
        'https://apartmate.sitevendor.online/auth/resend-otp',
        { email },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      
      if (response.data && response.data.status === "PENDING") {
        setLoading(false);
        setIsSuccess(true);
        setIsError(false);
        setUserId(response.data.data.userId);
        
        Alert.alert('Success', 'Verification code has been resent to your email.');
      } else {
        setLoading(false);
        setIsError(true);
        setErrorMessage('Failed to resend verification code.');
      }
    } catch (error) {
      console.error('Resend OTP error:', error);
      
      let errorMsg = 'Failed to resend verification code.';
      
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        errorMsg = error.response.data.message;
      }
      
      setLoading(false);
      setIsError(true);
      setErrorMessage(errorMsg);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313] px-4`}> 
      {/* Back Button */}
      <TouchableOpacity onPress={() => navigation.navigate('Signup')} style={tw`mt-7 self-start`}>
        <ChevronLeft size={40} color="#ffe5b6" style={tw`ml-5 mb-[-20]`} />
      </TouchableOpacity>
      
      <View style={tw`flex-1 items-center justify-center px-8`}>
        {/* Verify Email Title */}
        <Text style={tw`text-4xl font-bold text-[#ffe5b6] mb-5 mt-[-300]`}>Verify Email</Text>
        <Text style={tw`text-lg font-normal text-[#f4f4f4] mb-5 text-center`}>
          Please verify your email address by entering the OTP sent to your email.
        </Text>

        <View style={tw`w-full mb-6`}>
          <Text style={tw`text-[#f4f4f4] mb-2`}>OTP</Text>
          <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
            <InputField
              placeholder="Enter the OTP sent to your email"
              placeholderTextColor="#666"
              keyboardType="numeric"
              maxLength={6}
              value={otp}
              onChangeText={(text) => {
                setOtp(text);
                setIsError(false);
              }}
              style={tw`text-white py-3 px-4 text-lg`}
            />
          </Input>
        </View>

        {/* Success Message */}
        {isSuccess && (
          <Text style={tw`text-green-500 mb-4 text-center`}>Verification email sent! Check your inbox.</Text>
        )}
        
        {/* Error Message */}
        {isError && (
          <Text style={tw`text-red-500 mb-4 text-center`}>{errorMessage}</Text>
        )}
        
        <Button 
          style={tw`w-[200px] bg-[#ffe5b6] rounded-xl py-3`} 
          onPress={onVerifyOTP}
          isDisabled={loading}
        >
          <ButtonText style={tw`text-black text-center text-[16px] font-bold`}>
            {loading ? 'Verifying...' : 'Verify OTP'}
          </ButtonText>
        </Button>
        
        <Link onPress={onResendOTP} style={tw`mt-7`} isDisabled={loading}>
          <LinkText style={tw`text-white text-center text-[16px] underline`}>
            Resend Verification Code
          </LinkText>
        </Link>
      </View>
    </SafeAreaView>
  );
};

export default VerifyMail;
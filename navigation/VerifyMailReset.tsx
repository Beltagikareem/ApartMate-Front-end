import React, { useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import tw from 'twrnc';
import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField } from "@/components/ui/input";
import { Link, LinkText } from "@/components/ui/link";
import { ChevronLeftIcon } from "@/components/ui/icon/";
import axios from 'axios';

type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  Home: undefined;
  VerifyMailReset: { email: string; userId: string };
  NewPassword: { resetToken: string };
  ResetPassword: undefined;
};

const VerifyMailReset = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { email, userId } = route.params || {};

  // State management with hooks
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [otp, setOtp] = useState('');

  const verifyOTP = async () => {
    console.log('Verify OTP called with:', { email, otp });
    
    if (!email) {
      console.error('Email is missing:', email);
      setIsError(true);
      setErrorMessage('Email is missing. Please try the reset process again.');
      return;
    }
  
    if (!otp) {
      console.error('OTP is missing:', otp);
      setIsError(true);
      setErrorMessage('Please enter the OTP code.');
      return;
    }
  
    if (otp.length < 4) {
      setIsError(true);
      setErrorMessage('Please enter a valid 4-digit OTP code');
      return;
    }

    setVerifying(true);
    setIsError(false);

    try {
      // Call verify-reset-otp with EMAIL and OTP (not userId)
      const response = await axios.post(
        'https://apartmate.sitevendor.online/auth/verify-reset-otp',
        { 
          email,  // ✅ API expects email, not userId
          otp 
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      setVerifying(false);

      console.log('OTP Verification Response:', response.data);

      if (response.data?.status === "VERIFIED") {
        navigation.navigate('NewPassword', {
          resetToken: response.data.resetToken
        });
      } else {
        setIsError(true);
        setErrorMessage('OTP verification failed. Please try again.');
      }
    } catch (error) {
      setVerifying(false);
      console.error('OTP verification error:', error);

      let errorMsg = 'Failed to verify OTP. Please try again.';
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        errorMsg = error.response.data.message;
      }

      setIsError(true);
      setErrorMessage(errorMsg);
    }
  };

  const resendOTP = async () => {
    if (!email) {
      setIsError(true);
      setErrorMessage('Email is missing. Please try the reset process again.');
      return;
    }

    setResending(true);
    setIsError(false);

    try {
      await axios.post(
        'https://apartmate.sitevendor.online/auth/resend-otp',
        { email },
        { headers: { 'Content-Type': 'application/json' } }
      );

      setResending(false);
      Alert.alert('Success', 'New OTP sent to your email');
    } catch (error) {
      setResending(false);
      console.error('Resend OTP error:', error);

      let errorMsg = 'Failed to resend OTP. Please try again.';
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        errorMsg = error.response.data.message;
      }

      setIsError(true);
      setErrorMessage(errorMsg);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313] px-4`}> 
      <TouchableOpacity onPress={() => navigation.navigate('ResetPassword')} style={tw`mt-7 self-start`}>
        <ChevronLeftIcon style={tw`w-10 h-10 ml-5 mb-[-20] text-[#ffe5b6]`} />
      </TouchableOpacity>
      
      <View style={tw`flex-1 items-center justify-center px-8`}>
        <Text style={tw`text-4xl font-bold text-[#ffe5b6] mb-5 mt-[-300]`}>Enter OTP</Text>
        <Text style={tw`text-lg font-regular text-[#f4f4f4] mb-5 text-center`}>
          Please enter the 4-digit OTP sent to {email} to reset your password.
        </Text>

        {isError && (
          <Text style={tw`text-red-500 mb-4 text-center`}>{errorMessage}</Text>
        )}

        <View style={tw`w-full mb-6`}>
          <Text style={tw`text-[#f4f4f4] mb-2`}>OTP</Text>
          <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
            <InputField
              placeholder="Enter OTP"
              placeholderTextColor="#666"
              keyboardType="numeric"
              maxLength={4}
              value={otp}
              onChangeText={(text) => {
                setOtp(text);
                setIsError(false);
              }}
              style={tw`text-white py-3 px-4 tracking-widest text-left`}
            />
          </Input>
        </View>

        <Button 
          style={tw`w-[200px] h-40px bg-[#ffe5b6] rounded-xl py-3`} 
          onPress={verifyOTP}
          isDisabled={verifying}
        >
          <ButtonText style={tw`text-black text-center text-[16px] font-bold`}>
            {verifying ? 'Verifying...' : 'Verify OTP'}
          </ButtonText>
        </Button>
        
        <Link onPress={resendOTP} style={tw`mt-7`} disabled={resending}>
          <LinkText style={tw`text-white text-center text-[16px] underline`}>
            {resending ? 'Sending...' : 'Resend OTP'}
          </LinkText>
        </Link>
      </View>
    </SafeAreaView>
  );
};

export default VerifyMailReset;
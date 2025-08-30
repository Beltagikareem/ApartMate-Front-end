import React, { useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import tw from 'twrnc';
import { Input, InputField } from "@/components/ui/input";
import { Button, ButtonText } from "@/components/ui/button";
import { ChevronLeft } from 'lucide-react-native';
import axios from 'axios';

type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  Home: undefined;
  ResetPassword: undefined;
  VerifyMailReset: { email: string; userId: string };
};

type ResetPasswordScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ResetPassword'>;

type Props = {
  navigation: ResetPasswordScreenNavigationProp;
};

const ResetPassword: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const onResetPassword = async () => {
    if (!email || !email.trim()) {
      setIsError(true);
      setErrorMessage('Please enter your email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setIsError(true);
      setErrorMessage('Please enter a valid email address');
      return;
    }

    setLoading(true);
    
    try {
      const response = await axios.post(
        'https://apartmate.sitevendor.online/auth/forgot-password',
        { email: email.trim() },
        { headers: { 'Content-Type': 'application/json' } }
      );

      setLoading(false);

      if (response.data?.status === "PENDING") {
        // Pass both email and userId to VerifyMailReset
        navigation.navigate('VerifyMailReset', {
          email: email.trim(),
          userId: response.data.data.userId
        });
      } else {
        setIsSuccess(true);
        setIsError(false);
      }
    } catch (error) {
      setLoading(false);
      console.error('Password reset error:', error);

      let message = 'Failed to send password reset email. Please try again.';
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        message = error.response.data.message;
      }

      setIsError(true);
      setIsSuccess(false);
      setErrorMessage(message);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313] px-4`}> 
      <TouchableOpacity onPress={() => navigation.navigate('Login')} style={tw`mt-7 self-start`}>
        <ChevronLeft size={40} color="#ffe5b6" style={tw`ml-5 mb-[-20]`} />
      </TouchableOpacity>
      
      <View style={tw`flex-1 items-center justify-center px-8`}>
        <Text style={tw`text-4xl font-bold text-[#ffe5b6] mb-5 mt-[-300]`}>Reset Password</Text>
        <Text style={tw`text-lg font-bold text-[#f4f4f4] mb-5`}>Enter your email to reset your password</Text>
        
        {isSuccess && (
          <Text style={tw`text-green-500 mb-4 text-center`}>Password reset email sent! Check your inbox.</Text>
        )}
        
        {isError && (
          <Text style={tw`text-red-500 mb-4 text-center`}>{errorMessage}</Text>
        )}
        
        <View style={tw`w-full mb-6`}>
          <Text style={tw`text-[#f4f4f4] mb-2`}>Email</Text>
          <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
            <InputField
              placeholder="Please Enter Your Email"
              placeholderTextColor="#666"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setIsError(false);
              }}
              style={tw`text-white py-3 px-4`}
            />
          </Input>
        </View>
     
        <Button 
          style={tw`w-[200px] bg-[#ffe5b6] rounded-xl py-3`}  
          onPress={onResetPassword}
          isDisabled={loading}
        >
          <ButtonText style={tw`text-black text-center text-[16px] font-bold`}>
            {loading ? 'Sending...' : 'Reset Password'}
          </ButtonText>
        </Button>
      </View>
    </SafeAreaView>
  );
};

export default ResetPassword;
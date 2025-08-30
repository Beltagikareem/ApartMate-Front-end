import React, { useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import tw from 'twrnc';
import { Input, InputField } from "@/components/ui/input";
import { Button, ButtonText } from "@/components/ui/button";
import { ChevronLeftIcon } from "@/components/ui/icon/";
import axios from 'axios';

// Define navigation types
type RootStackParamList = {
  Login: undefined;
  NewPassword: { resetToken: string };
  VerifyMailReset: undefined;
};

const NewPassword = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { resetToken } = route.params || {};
  
  // State management with hooks
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async () => {
    // Password validation
    if (!newPassword || !confirmPassword) {
      setIsError(true);
      setErrorMessage('Please enter and confirm your new password');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setIsError(true);
      setErrorMessage('Passwords do not match. Please try again.');
      return;
    }
    
    // Minimum password length check
    if (newPassword.length < 6) {
      setIsError(true);
      setErrorMessage('Password should be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      // Call the API to reset the password
      const response = await axios.post(
        'https://apartmate.sitevendor.online/auth/reset-password',
        { 
          resetToken,
          newPassword 
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      setLoading(false);

      if (response.data && response.data.status === "SUCCESS") {
        Alert.alert(
          'Success',
          'Your password has been reset successfully.',
          [
            {
              text: 'Login',
              onPress: () => navigation.navigate('Login')
            }
          ]
        );
      } else {
        setIsError(true);
        setErrorMessage('Failed to reset password. Please try again.');
      }
    } catch (error) {
      setLoading(false);
      console.error('Password reset error:', error);

      let errorMsg = 'Failed to reset password. Please try again.';
      
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        errorMsg = error.response.data.message;
      }

      setIsError(true);
      setErrorMessage(errorMsg);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313] px-4`}> 
      {/* Back Button */}
      <TouchableOpacity onPress={() => navigation.navigate('VerifyMailReset')} style={tw`mt-7 self-start`}>
        <ChevronLeftIcon style={tw`w-10 h-10 ml-5 mb-[-20] text-[#ffe5b6]`} />
      </TouchableOpacity>
      
      <View style={tw`flex-1 items-center justify-center px-8`}>
        {/* Title */}
        <Text style={tw`text-4xl font-bold text-[#ffe5b6] mb-5 mt-[-300]`}>Set New Password</Text>
        <Text style={tw`text-lg font-regular text-[#f4f4f4] mb-5 text-center`}>
          Enter and confirm your new password below.
        </Text>

        {/* Error Message */}
        {isError && (
          <Text style={tw`text-red-500 mb-4 text-center`}>{errorMessage}</Text>
        )}

        {/* New Password Input */}
        <View style={tw`w-full mb-3`}>
          <Text style={tw`text-[#f4f4f4] mb-2`}>New Password</Text>
          <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
            <InputField
              type="password"
              secureTextEntry
              placeholder="Enter new password"
              placeholderTextColor="#666"
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                setIsError(false);
              }}
              style={tw`text-white py-3 px-4`}
            />
          </Input>
        </View>

        {/* Confirm Password Input */}
        <View style={tw`w-full mb-6`}>
          <Text style={tw`text-[#f4f4f4] mb-2`}>Confirm Password</Text>
          <Input size="md" variant="outline" style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}>
            <InputField
              type="password"
              secureTextEntry
              placeholder="Confirm new password"
              placeholderTextColor="#666"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                setIsError(false);
              }}
              style={tw`text-white py-3 px-4`}
            />
          </Input>
        </View>
        
        {/* Submit Button */}
        <Button 
          style={tw`w-[200px] h-40px bg-[#ffe5b6] rounded-xl py-3`} 
          onPress={handleSubmit} 
          isDisabled={loading}
        >
          <ButtonText style={tw`text-black text-center text-[16px] font-bold`}>
            {loading ? 'Processing...' : 'Reset Password'}
          </ButtonText>
        </Button>
      </View>
    </SafeAreaView>
  );
};

export default NewPassword;
import React, { useState } from 'react';
import { View, Image, Text, SafeAreaView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import tw from 'twrnc';
import { Input, InputField } from "@/components/ui/input"
import { Button, ButtonText } from "@/components/ui/button"
import { Link, LinkText } from "@/components/ui/link";
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';

// Define navigation types
type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  Home: undefined;
  ResetPassword: undefined;
  VerifyMail: undefined;
  Profile: undefined;
};

// Use StackNavigationProp for consistency
type LoginScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Login'>;

type Props = {
  signIn: (token: string) => void;
};

const Login = ({ signIn }: Props) => {
  // Get navigation directly from the hook instead of props
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isInvalid, setIsInvalid] = useState(false);

  const saveToken = async (token: string) => {
    try {
      await SecureStore.setItemAsync('verifyToken', token);
    } catch (error) {
      console.log(error);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    try {
      const response = await axios.post('https://apartmate.sitevendor.online/auth/login', {
        email: email,
        password: password,
      });
      
      console.log(response.data);
      setLoading(false);
      
      if (response.data.token) {
        await saveToken(response.data.token);
        signIn(response.data.token);
      }
    } catch (err) {
      setLoading(false);
      setIsInvalid(true);
      console.log(err.response?.data || err.message);
    }
  };
  
  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <View style={tw`flex-1 items-center justify-center px-8`}>
        {/* Logo */}
        <Image 
          source={require('../assets/logo.png')} 
          style={tw`w-56 h-56 mb-6 mt-[-120px]`}
          resizeMode="contain"
        />
        
        {/* Login Title */}
        <Text style={tw`text-4xl font-bold text-[#ffe5b6] mb-5`}>
          Welcome Back!
        </Text>
        <Text style={tw`text-lg font-bold text-[#f4f4f4] mb-5`}>
          Login To Continue
        </Text>
        
        {/* Email Input */}
        <View style={tw`w-full mb-4`}>
          <Text style={tw`text-[#f4f4f4] mb-2`}>Email</Text>
          <Input 
            size="md" 
            variant="outline"
            style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}
          >
            <InputField
              placeholder="Please Enter Your Email"
              placeholderTextColor="#666"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={(e) => {
                setEmail(e);
                setIsInvalid(false);
              }}
              style={tw`text-white py-3 px-4`}
            />
          </Input>
        </View>
        
        {/* Password Input */}
        <View style={tw`w-full mb-6`}>
          <Text style={tw`text-[#f4f4f4] mb-2`}>Password</Text>
          <Input 
            size="md" 
            variant="outline"
            style={tw`bg-transparent border border-[#f4f4f4] rounded-lg`}
          >
            <InputField
              secureTextEntry
              placeholder="Please Enter Your Password"
              placeholderTextColor="#666"
              value={password}
              onChangeText={(e) => {
                setPassword(e);
                setIsInvalid(false);
              }}
              style={tw`text-white py-3 px-4`}
            />
          </Input>
          {isInvalid && (
            <Text style={tw`text-red-500 mt-1`}>Invalid email or password</Text>
          )}
        </View>
     
        <Button 
          style={tw`w-full bg-[#ffe5b6] rounded-xl py-3`} 
          onPress={handleLogin}
          isDisabled={loading}
        >
          <ButtonText style={tw`text-black text-center text-base font-bold`}>
            {loading ? 'Logging in...' : 'Login'}
          </ButtonText>
        </Button>
        
        <Link onPress={() => navigation.navigate('ResetPassword')} style={tw`mt-7`}>
          <LinkText style={tw`text-white text-center text-base underline`}>
            Forgot Your Password? <Text style={tw`text-[#ffe5b6] font-medium`}>Reset</Text>
          </LinkText>
        </Link>
        
        <Link onPress={() => navigation.navigate('Signup')} style={tw`mt-7`}>
          <LinkText style={tw`text-white text-center text-base underline`}>
            Don't Have an Account? <Text style={tw`text-[#ffe5b6] font-medium`}>Signup</Text>
          </LinkText>
        </Link>
      </View>
    </SafeAreaView>
  );
};

export default Login;
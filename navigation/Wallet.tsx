import React, { useState, useEffect } from 'react';
import { View, Image, Text, SafeAreaView, TouchableOpacity, StatusBar, TextInput, ScrollView, Modal, Alert, ActivityIndicator } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import tw from 'twrnc';
import { ChevronLeft, CreditCard, Building } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';

type RootStackParamList = {
  Home: undefined;
  Wallet: undefined;
  WithdrawalRequest: undefined;
  WithdrawalConfirmation: undefined;
};

type WalletNavigationProp = StackNavigationProp<RootStackParamList, 'Wallet'>;

type Props = {
  navigation: WalletNavigationProp;
};

interface WalletData {
  balance: number;
  currency: string;
  transactions: Transaction[];
}

interface Transaction {
  _id: string;
  type: string;
  amount: number;
  description: string;
  status: string;
  createdAt: string;
}

const Wallet: React.FC<Props> = ({ navigation }) => {
  const [screen, setScreen] = useState<'wallet' | 'withdrawal'>('wallet');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedOption, setSelectedOption] = useState<'account' | 'wallet' | null>(null);
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWalletData();
  }, []);

  const fetchWalletData = async () => {
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        setError('Authentication required');
        setIsLoading(false);
        return;
      }

      const response = await fetch('https://apartmate.sitevendor.online/wallet', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch wallet data');

      const data = await response.json();
      setWalletData(data.wallet);
      setIsLoading(false);
    } catch (error) {
      console.error('Wallet fetch error:', error);
      setError(error.message);
      setIsLoading(false);
    }
  };

  const handleWithdraw = async () => {
    try {
      if (!phoneNumber || !selectedOption) {
        Alert.alert('Error', 'Please fill all fields');
        return;
      }

      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        Alert.alert('Error', 'Authentication required');
        return;
      }

      const withdrawalData = {
        amount: walletData?.balance || 0,
        accountDetails: {
          bankName: selectedOption === 'wallet' ? 'Mobile Wallet' : 'Bank Account',
          accountNumber: phoneNumber,
          accountName: 'User Account'
        }
      };

      const response = await fetch('https://apartmate.sitevendor.online/wallet/withdraw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(withdrawalData)
      });

      if (!response.ok) throw new Error('Withdrawal failed');

      Alert.alert(
        "Success",
        "Withdrawal request submitted successfully",
        [{ text: "OK", onPress: () => {
          setScreen('wallet');
          fetchWalletData();
        }}]
      );
    } catch (error) {
      console.error('Withdrawal error:', error);
      Alert.alert('Error', error.message);
    }
  };

  const formatDate = (dateString: string) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const renderWalletScreen = () => {
    if (isLoading) {
      return (
        <View style={tw`flex-1 justify-center items-center`}>
          <ActivityIndicator size="large" color="#e6c587" />
        </View>
      );
    }

    if (error) {
      return (
        <View style={tw`flex-1 justify-center items-center p-4`}>
          <Text style={tw`text-red-500 mb-4`}>{error}</Text>
          <TouchableOpacity
            style={tw`bg-[#e6c587] px-6 py-3 rounded-md`}
            onPress={fetchWalletData}
          >
            <Text style={tw`text-black font-medium`}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <ScrollView style={tw`flex-1`}>
        <View style={tw`px-5 py-4`}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ChevronLeft size={28} color="#e6c587" />
          </TouchableOpacity>
        </View>

        <View style={tw`items-center mt-2 mb-6`}>
          <Text style={tw`text-white text-lg mb-1`}>Wallet Balance</Text>
          <Text style={tw`text-white text-3xl font-bold mb-4`}>
            EGP {walletData?.balance.toFixed(2)}
          </Text>

          <TouchableOpacity
            style={tw`border border-[#e6c587] rounded-full px-5 py-2 flex-row items-center`}
            onPress={() => setScreen('withdrawal')}
          >
            <Text style={tw`text-[#e6c587] font-bold mr-2`}>Withdraw</Text>
            <CreditCard size={18} color="#e6c587" />
          </TouchableOpacity>
        </View>

        <View style={tw`px-5`}>
          <Text style={tw`text-[#e6c587] text-lg mb-2`}>Recent Activities</Text>
          
          {walletData?.transactions.map(transaction => (
            <View key={transaction._id} style={tw`py-3 mb-4 border-b border-[#333333]`}>
              <View style={tw`flex-row justify-between items-center`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-white`}>{transaction.description}</Text>
                  <Text style={tw`text-[#9e9e9e] text-sm`}>
                    {formatDate(transaction.createdAt)}
                  </Text>
                </View>
                <Text style={[
                  tw`font-bold`,
                  transaction.type === 'deposit' ? tw`text-[#88E496]` : tw`text-[#FF5A5F]`
                ]}>
                  {transaction.type === 'deposit' ? '+ ' : '- '}
                  EGP {transaction.amount.toFixed(2)}
                </Text>
              </View>
              <Text style={tw`text-[#9e9e9e] text-sm`}>
                Status: {transaction.status}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  };

  const renderWithdrawalScreen = () => (
    <ScrollView style={tw`flex-1`}>
      <View style={tw`px-5 py-4`}>
        <TouchableOpacity onPress={() => setScreen('wallet')}>
          <ChevronLeft size={28} color="#e6c587" />
        </TouchableOpacity>
      </View>

      <View style={tw`px-5 mt-2`}>
        <Text style={tw`text-[#e6c587] text-2xl font-bold text-center mb-4`}>
          Withdrawal Request
        </Text>

        <View style={tw`mb-6`}>
          <Text style={tw`text-white mb-2`}>Phone Number</Text>
          <TextInput
            placeholder="Enter phone number"
            placeholderTextColor="#555555"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            style={tw`py-3 px-4 text-white border border-[#333333] rounded-md`}
            keyboardType="phone-pad"
          />
        </View>

        <View style={tw`flex-row justify-between mb-8`}>
          <TouchableOpacity
            style={tw`flex-1 py-3 px-4 rounded-full mr-2 ${
              selectedOption === 'account' ? 'bg-[#e6c587]' : 'border border-[#e6c587]'
            }`}
            onPress={() => setSelectedOption('account')}
          >
            <Text style={[
              tw`font-bold text-center`,
              selectedOption === 'account' ? tw`text-black` : tw`text-[#e6c587]`
            ]}>
              Bank Account
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={tw`flex-1 py-3 px-4 rounded-full ml-2 ${
              selectedOption === 'wallet' ? 'bg-[#e6c587]' : 'border border-[#e6c587]'
            }`}
            onPress={() => setSelectedOption('wallet')}
          >
            <Text style={[
              tw`font-bold text-center`,
              selectedOption === 'wallet' ? tw`text-black` : tw`text-[#e6c587]`
            ]}>
              Mobile Wallet
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={tw`bg-[#e6c587] py-3 rounded-md mb-6`}
          onPress={handleWithdraw}
        >
          <Text style={tw`text-black font-bold text-center`}>Confirm Withdrawal</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <StatusBar barStyle="light-content" />
      {screen === 'wallet' ? renderWalletScreen() : renderWithdrawalScreen()}
    </SafeAreaView>
  );
};

export default Wallet;
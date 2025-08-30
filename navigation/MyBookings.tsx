import React, { useState, useEffect } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, Image, ActivityIndicator } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNavigation } from '@react-navigation/native';
import tw from 'twrnc';
import { ChevronLeft } from 'lucide-react-native';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

type RootStackParamList = {
  Home: undefined;
  MyBookings: undefined;
  BookingDetails: { bookingId: string };
};

type MyBookingsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'MyBookings'>;

interface Booking {
  id: string;
  property: {
    name: string;
    city: string;
    propertyMedia: Array<{
      url: string;
      type: string;
    }>;
  };
  startDate: string;
  endDate: string;
  status: 'pending' | 'confirmed' | 'canceled' | 'completed';
}

enum BookingType {
  CURRENT = 'current',
  PENDING = 'pending',
  PREVIOUS = 'previous',
}

const API_BASE_URL = 'https://apartmate.sitevendor.online';

const MyBookings: React.FC = () => {
  const navigation = useNavigation<MyBookingsScreenNavigationProp>();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<{
    current: Booking[];
    pending: Booking[];
    previous: Booking[];
  }>({ current: [], pending: [], previous: [] });

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    setIsLoading(true);
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        setError('Not authenticated');
        setIsLoading(false);
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      
      const [activeRes, pendingRes, historyRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/bookings/active`, { headers }),
        axios.get(`${API_BASE_URL}/bookings/pending`, { headers }),
        axios.get(`${API_BASE_URL}/bookings/history`, { headers })
      ]);

      setBookings({
        current: activeRes.data.activeBookings,
        pending: pendingRes.data.pendingBookings,
        previous: historyRes.data.bookingHistory
      });
      
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setError('Failed to load bookings. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetails = (bookingId: string) => {
    navigation.navigate('BookingDetails', { bookingId });
  };

  const BookingCard = ({ booking, type }: { booking: Booking; type: BookingType }) => {
    const imageUrl = booking.property.propertyMedia?.find(m => m.type === 'image')?.url || 'https://via.placeholder.com/300x200';
    
    return (
      <View style={tw`mb-4 border border-[#ffe5b6]/30 rounded-lg overflow-hidden bg-[#1a1a1a]`}>
        <Image
          source={{ uri: imageUrl }}
          style={tw`w-full h-32`}
          resizeMode="cover"
        />
        <View style={tw`p-4`}>
          <Text style={tw`text-[#ffe5b6] text-base font-medium mb-3`}>
            {booking.property.name}, {booking.property.city}
          </Text>
          <View style={tw`flex-row`}>
            <TouchableOpacity
              onPress={() => handleViewDetails(booking._id)}
              style={tw`bg-blue-400 px-4 py-2 rounded-md`}
            >
              <Text style={tw`text-black text-sm font-medium`}>View Details</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const EmptyState = ({ message }: { message: string }) => (
    <View style={tw`py-4 items-center`}>
      <Text style={tw`text-gray-400 mb-2`}>{message}</Text>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-[#ffe5b6] mt-4`}>Loading Bookings...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center p-4`}>
        <Text style={tw`text-red-500 text-center mb-4`}>{error}</Text>
        <TouchableOpacity 
          style={tw`bg-[#ffe5b6] px-6 py-3 rounded-md`}
          onPress={fetchBookings}
        >
          <Text style={tw`text-black font-medium`}>Try Again</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <ScrollView style={tw`flex-1`}>
        <View style={tw`p-5`}>
          <TouchableOpacity 
            style={tw`mb-6`}
            onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color="#ffe5b6" />
          </TouchableOpacity>

          <Text style={tw`text-2xl font-semibold text-[#ffe5b6] mb-8`}>My Bookings</Text>

          <View style={tw`mb-8`}>
            <Text style={tw`text-white mb-4`}>Current</Text>
            {bookings.current.length > 0 ? (
              bookings.current.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  type={BookingType.CURRENT}
                />
              ))
            ) : (
              <EmptyState message="You Have No Current Bookings" />
            )}
          </View>

          <View style={tw`mb-8`}>
            <Text style={tw`text-white mb-4`}>Pending Requests</Text>
            {bookings.pending.length > 0 ? (
              bookings.pending.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  type={BookingType.PENDING}
                />
              ))
            ) : (
              <EmptyState message="You Have No Pending Booking Requests" />
            )}
          </View>

          <View style={tw`mb-8`}>
            <Text style={tw`text-white mb-4`}>Previous</Text>
            {bookings.previous.length > 0 ? (
              bookings.previous.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  type={BookingType.PREVIOUS}
                />
              ))
            ) : (
              <EmptyState message="You Have No Previous Bookings" />
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default MyBookings;
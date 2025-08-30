import React, { useState, useEffect } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import tw from 'twrnc';
import { ChevronLeft } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';

type RootStackParamList = {
  Home: undefined;
  PropertyManagement: undefined;
  PropertyDetails: { propertyId: string };
  LandlordBookingDetails: { propertyId: string };
};

type LandlordBookingDetailsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'LandlordBookingDetails'>;
type LandlordBookingDetailsScreenRouteProp = RouteProp<RootStackParamList, 'LandlordBookingDetails'>;

interface RenterDetails {
  fullName: string;
  email: string;
  phone?: string;
}

interface BookingDetails {
  id: string;
  renter: RenterDetails;
  startDate: string;
  endDate: string;
  rentPerMonth: string;
  status: string;
}

const API_URL = 'https://apartmate.sitevendor.online';

const getInitials = (name: string) => {
  const names = name.split(' ');
  let initials = names[0].substring(0, 1).toUpperCase();
  if (names.length > 1) {
    initials += names[names.length - 1].substring(0, 1).toUpperCase();
  }
  return initials;
};

const LandlordBookingDetails: React.FC = () => {
  const navigation = useNavigation<LandlordBookingDetailsScreenNavigationProp>();
  const route = useRoute<LandlordBookingDetailsScreenRouteProp>();
  const { propertyId } = route.params;
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingDetails, setBookingDetails] = useState<BookingDetails | null>(null);
  
  useEffect(() => {
    fetchBookingDetails();
  }, [propertyId]);

  const fetchBookingDetails = async () => {
    setIsLoading(true);
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        setError('Not authenticated');
        setIsLoading(false);
        return;
      }

      const response = await fetch(`${API_URL}/bookings/landlord/active`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch bookings');
      }

      const data = await response.json();
      const propertyBookings = data.activeBookings.filter(
        (booking: any) => booking.property._id === propertyId
      );

      if (propertyBookings.length === 0) {
        setError('No active bookings found for this property');
        setIsLoading(false);
        return;
      }

      const booking = propertyBookings[0];
      const formattedBooking: BookingDetails = {
        id: booking._id,
        renter: {
          fullName: booking.renter.fullName,
          email: booking.renter.email,
          phone: booking.renter.phone,
        },
        startDate: new Date(booking.startDate).toLocaleDateString('en-GB'),
        endDate: new Date(booking.endDate).toLocaleDateString('en-GB'),
        rentPerMonth: booking.property.rentPerMonth.toLocaleString('en-EG', {
          style: 'currency',
          currency: 'EGP',
        }),
        status: booking.status,
      };

      setBookingDetails(formattedBooking);
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching booking details:', error);
      setError('Failed to load booking details. Please try again.');
      setIsLoading(false);
    }
  };

  const InfoField = ({ label, value }: { label: string; value: string }) => (
    <View style={tw`mb-5`}>
      <Text style={tw`text-white mb-1`}>{label}</Text>
      <View style={tw`border border-white/20 rounded-lg overflow-hidden`}>
        <Text style={tw`text-white p-3`}>{value}</Text>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-[#ffe5b6] mt-4`}>Loading Booking Details...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center p-4`}>
        <Text style={tw`text-red-500 text-center mb-4`}>{error}</Text>
        <TouchableOpacity 
          style={tw`bg-[#ffe5b6] px-6 py-3 rounded-md`}
          onPress={fetchBookingDetails}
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
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color="#ffe5b6" />
          </TouchableOpacity>

          {bookingDetails && (
            <>
              <View style={tw`items-center mb-8`}>
                <View style={tw`w-24 h-24 rounded-full bg-[#ffe5b6]/10 border border-[#ffe5b6]/30 flex items-center justify-center`}>
                  <Text style={tw`text-3xl font-bold text-[#ffe5b6]`}>
                    {getInitials(bookingDetails.renter.fullName)}
                  </Text>
                </View>
              </View>

              <View style={tw`mb-8`}>
                <InfoField label="Full Name" value={bookingDetails.renter.fullName} />
                <InfoField label="Check-In Date" value={bookingDetails.startDate} />
                <InfoField label="Checkout Date" value={bookingDetails.endDate} />
                <InfoField label="Rent Per Month" value={bookingDetails.rentPerMonth} />
                <InfoField label="Status" value={bookingDetails.status.toUpperCase()} />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default LandlordBookingDetails;
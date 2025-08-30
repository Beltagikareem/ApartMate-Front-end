import React, { useState, useEffect } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import tw from 'twrnc';
import { ChevronLeft } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';

// API Base URL
const API_BASE_URL = 'https://apartmate.sitevendor.online';

// Navigation type definitions
type RootStackParamList = {
  Home: undefined;
  PropertyManagement: undefined;
  PropertyDetails: { id: string };
  BookingRequests: { id: string };
  ManageRequests: { requestId: string, id: string };
};

type BookingRequestsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'BookingRequests'>;
type BookingRequestsScreenRouteProp = RouteProp<RootStackParamList, 'BookingRequests'>;

// Types for booking requests based on your backend response
interface BookingRequest {
  _id: string;
  property: {
    _id: string;
    name: string;
    address: string;
    rentPerDay: number;
    rentPerMonth: number;
    propertyMedia?: Array<{
      url: string;
      type: string;
    }>;
  };
  renter: {
    _id: string;
    fullName: string;
    username: string;
    email: string;
    phone?: string;
  };
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'canceled' | 'completed';
  paymentStatus: 'pending' | 'paid';
  createdAt: string;
  updatedAt: string;
}

// API Response type
interface BookingRequestsResponse {
  pendingBookings: BookingRequest[];
}

const BookingRequests: React.FC = () => {
  const navigation = useNavigation<BookingRequestsScreenNavigationProp>();
  const route = useRoute<BookingRequestsScreenRouteProp>();
  const { id: propertyId } = route.params;
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingRequests, setBookingRequests] = useState<BookingRequest[]>([]);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Fetch booking requests on component mount
  useEffect(() => {
    fetchBookingRequests();
  }, []);

  // Function to fetch booking requests from API
  const fetchBookingRequests = async (isRefresh: boolean = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      
      if (!token) {
        setError('Authentication required. Please log in again.');
        if (isRefresh) {
          setRefreshing(false);
        } else {
          setIsLoading(false);
        }
        return;
      }

      console.log('Fetching pending bookings...');
      
      const response = await fetch(`${API_BASE_URL}/bookings/landlord/pending`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const responseText = await response.text();
      console.log('Raw response:', responseText);

      if (!response.ok) {
        let errorMessage = 'Failed to fetch booking requests';
        try {
          const errorData = JSON.parse(responseText);
          errorMessage = errorData.message || errorMessage;
        } catch (e) {
          // If parsing fails, use the status text
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      const data: BookingRequestsResponse = JSON.parse(responseText);
      console.log('Parsed booking requests:', data);

      // Filter bookings for the specific property if propertyId is provided
      let filteredBookings = data.pendingBookings;
      if (propertyId && propertyId !== 'all') {
        filteredBookings = data.pendingBookings.filter(
          booking => booking.property._id === propertyId
        );
      }

      setBookingRequests(filteredBookings);
      
    } catch (error) {
      console.error('Error fetching booking requests:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      setError(errorMessage);
      
      // Show alert for user feedback
      Alert.alert(
        'Error',
        errorMessage,
        [
          {
            text: 'Retry',
            onPress: () => fetchBookingRequests(isRefresh),
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    } finally {
      if (isRefresh) {
        setRefreshing(false);
      } else {
        setIsLoading(false);
      }
    }
  };


  // Handle view details - navigate to manage requests screen
  const handleViewDetails = (booking: BookingRequest) => {
    console.log(`View details for booking ${booking._id}`);
    navigation.navigate('ManageRequests', { 
      requestId: booking._id, 
      id: booking.property._id 
    });
  };

  // Format date helper
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Calculate stay duration
  const calculateStayDuration = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Request card component for booking requests
  const RequestCard = ({
    booking,
    onViewDetails,
  }: {
    booking: BookingRequest;
    onViewDetails: (booking: BookingRequest) => void;
  }) => {
    const stayDuration = calculateStayDuration(booking.startDate, booking.endDate);
    const propertyImage = booking.property.propertyMedia && booking.property.propertyMedia.length > 0 
      ? booking.property.propertyMedia[0].url 
      : null;

    return (
      <View style={tw`mb-4 border border-[#ffe5b6]/30 rounded-lg overflow-hidden bg-[#1a1a1a] p-4`}>
        <View style={tw`flex-row items-start`}>
          {/* Renter Profile Image */}
          <View style={tw`w-16 h-16 rounded-full overflow-hidden mr-4 border border-[#ffe5b6]/30`}>
            <Image
              source={require('../assets/avatar-placeholder.png')}
              style={tw`w-full h-full`}
              resizeMode="cover"
            />
          </View>
          
          {/* Request Details */}
          <View style={tw`flex-1`}>
            <Text style={tw`text-[#ffe5b6] text-lg font-semibold mb-1`}>
              {booking.renter.fullName}
            </Text>
            
            <Text style={tw`text-gray-300 text-sm mb-2`}>
              @{booking.renter.username}
            </Text>

            {/* Property Info */}
            <View style={tw`mb-3`}>
              <Text style={tw`text-white text-sm font-medium mb-1`}>
                {booking.property.name}
              </Text>
              <Text style={tw`text-gray-400 text-xs`}>
                {booking.property.address}
              </Text>
            </View>

            {/* Booking Details */}
            <View style={tw`mb-3`}>
              <Text style={tw`text-gray-300 text-xs mb-1`}>
                📅 {formatDate(booking.startDate)} - {formatDate(booking.endDate)}
              </Text>
              <Text style={tw`text-gray-300 text-xs mb-1`}>
                🏠 {stayDuration} day{stayDuration !== 1 ? 's' : ''}
              </Text>
              <Text style={tw`text-[#ffe5b6] text-sm font-medium`}>
                💰 EGP {booking.totalPrice.toLocaleString()}
              </Text>
            </View>

            {/* Contact Info */}
            {booking.renter.phone && (
              <Text style={tw`text-gray-400 text-xs mb-3`}>
                📞 {booking.renter.phone}
              </Text>
            )}

            {/* Action Button */}
            <TouchableOpacity
              onPress={() => onViewDetails(booking)}
              style={tw`bg-[#ffe5b6] px-4 py-2 rounded-md self-start`}
            >
              <Text style={tw`text-black text-sm font-medium`}>View Details</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Property Image (if available) */}
        {propertyImage && (
          <View style={tw`mt-3 rounded-md overflow-hidden`}>
            <Image
              source={{ uri: propertyImage }}
              style={tw`w-full h-32`}
              resizeMode="cover"
            />
          </View>
        )}
      </View>
    );
  };

  // EmptyState component for when there are no booking requests
  const EmptyState = () => (
    <View style={tw`py-16 items-center`}>
      <Text style={tw`text-gray-400 text-center text-lg mb-4`}>
        No Booking Requests
      </Text>
      <Text style={tw`text-gray-500 text-center text-sm px-8`}>
        You don't have any pending booking requests at the moment. 
        New requests will appear here when tenants book your properties.
      </Text>
      
      
    </View>
  );

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-[#ffe5b6] mt-4`}>Loading Booking Requests...</Text>
      </SafeAreaView>
    );
  }

  // Error state
  if (error && bookingRequests.length === 0) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center p-4`}>
        <Text style={tw`text-red-500 text-center mb-4 text-lg`}>
          ⚠️ Unable to Load Requests
        </Text>
        <Text style={tw`text-gray-400 text-center mb-6 px-4`}>
          {error}
        </Text>
        <TouchableOpacity 
          style={tw`bg-[#ffe5b6] px-6 py-3 rounded-md`}
          onPress={() => fetchBookingRequests()}
        >
          <Text style={tw`text-black font-medium`}>Try Again</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <ScrollView 
        style={tw`flex-1`}
      >
        {/* Header with back button */}
        <View style={tw`p-5`}>
          <TouchableOpacity 
            style={tw`mb-6`}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color="#ffe5b6" />
          </TouchableOpacity>

          {/* Title */}
          <View style={tw`flex-row justify-between items-center mb-4`}>
            <Text style={tw`text-2xl font-semibold text-[#ffe5b6]`}>
              Booking Requests
            </Text>
            
            {/* Request count badge */}
            {bookingRequests.length > 0 && (
              <View style={tw`bg-[#ffe5b6] px-3 py-1 rounded-full`}>
                <Text style={tw`text-black text-sm font-medium`}>
                  {bookingRequests.length}
                </Text>
              </View>
            )}
          </View>

          {/* Subtitle */}
          <Text style={tw`text-gray-400 mb-6`}>
            {bookingRequests.length > 0 
              ? 'Review and manage pending booking requests' 
              : 'Manage your property booking requests'
            }
          </Text>

          {/* Error banner (if there's an error but we have cached data) */}
          {error && bookingRequests.length > 0 && (
            <View style={tw`bg-red-900/30 border border-red-700 rounded-md p-3 mb-4`}>
              <Text style={tw`text-red-400 text-sm`}>
                ⚠️ {error}
              </Text>
            </View>
          )}

          {/* Booking Requests List */}
          <View style={tw`mb-8`}>
            {bookingRequests.length > 0 ? (
              bookingRequests.map((booking) => (
                <RequestCard
                  key={booking._id}
                  booking={booking}
                  onViewDetails={handleViewDetails}
                />
              ))
            ) : (
              <EmptyState />
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default BookingRequests;
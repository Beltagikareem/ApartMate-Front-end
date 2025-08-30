import React, { useState, useEffect } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import tw from 'twrnc';
import { ChevronLeft } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';

// Navigation type definitions
type RootStackParamList = {
  Home: undefined;
  PropertyManagement: undefined;
  PropertyDetails: { propertyId: string };
  BookingRequests: { propertyId: string };
  ManageRequests: { requestId: string, propertyId: string };
};

type ManageRequestsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ManageRequests'>;
type ManageRequestsScreenRouteProp = RouteProp<RootStackParamList, 'ManageRequests'>;

// Types for booking request details
interface BookingRequestDetails {
  _id: string;
  property: {
    _id: string;
    name: string;
    address: string;
    rentPerDay?: number;
    rentPerMonth?: number;
    propertyMedia?: string[];
  };
  renter: {
    _id: string;
    fullName: string;
    username: string;
    email: string;
    phone?: string;
    profilePicture?: string;
    gender?: string;
  };
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'canceled';
  paymentStatus: 'pending' | 'paid';
  createdAt: string;
  updatedAt: string;
}

// API Response types
interface ApiResponse<T> {
  message: string;
  booking?: T;
  paymentLink?: string;
}

interface ApiError {
  message: string;
  error?: string;
}

const ManageRequests: React.FC = () => {
  const navigation = useNavigation<ManageRequestsScreenNavigationProp>();
  const route = useRoute<ManageRequestsScreenRouteProp>();
  const { requestId, propertyId } = route.params;
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [requestDetails, setRequestDetails] = useState<BookingRequestDetails | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  
  // API Base URL
  const API_BASE_URL = 'https://apartmate.sitevendor.online';
  
  // Fetch booking request details on component mount
  useEffect(() => {
    fetchRequestDetails();
  }, [requestId]);

  // Get authentication token
  const getAuthToken = async (): Promise<string | null> => {
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  // Fetch booking request details from API
  const fetchRequestDetails = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const token = await getAuthToken();
      
      if (!token) {
        setError('Authentication required. Please log in again.');
        return;
      }

      // Fetch booking details - assuming there's an endpoint to get individual booking
      // Since the backend doesn't have a specific endpoint for single booking, 
      // we'll fetch pending bookings and filter by requestId
      const response = await fetch(`${API_BASE_URL}/bookings/landlord/pending`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData: ApiError = await response.json();
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      // Find the specific booking request
      const booking = data.pendingBookings?.find((booking: BookingRequestDetails) => 
        booking._id === requestId
      );
      
      if (!booking) {
        throw new Error('Booking request not found or no longer available.');
      }
      
      setRequestDetails(booking);
      
    } catch (error) {
      console.error('Error fetching request details:', error);
      setError(error instanceof Error ? error.message : 'Failed to load request details. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle accept booking request
  const handleAccept = async () => {
    if (!requestDetails) return;
    
    setIsProcessing(true);
    
    try {
      const token = await getAuthToken();
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      console.log(`Accepting booking request ${requestId}`);
      
      const response = await fetch(`${API_BASE_URL}/bookings/respond/${requestId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'accept'
        }),
      });

      if (!response.ok) {
        const errorData: ApiError = await response.json();
        throw new Error(errorData.message || `Failed to accept booking: ${response.status}`);
      }

      const data: ApiResponse<BookingRequestDetails> = await response.json();
      
      console.log('Booking accepted successfully:', data);
      
      // Show success alert with payment link if available
      const alertMessage = data.paymentLink 
        ? `The booking request has been accepted successfully. A payment link has been generated for the tenant.`
        : `The booking request has been accepted successfully.`;
      
      Alert.alert(
        "Booking Accepted",
        alertMessage,
        [
          { 
            text: "Return To Property Management", 
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'PropertyManagement' }],
              });
            }
          }
        ]
      );
      
    } catch (error) {
      console.error('Error accepting request:', error);
      
      Alert.alert(
        "Error", 
        error instanceof Error ? error.message : "Failed to accept booking request. Please try again.",
        [{ text: "OK" }]
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle reject booking request
  const handleReject = async () => {
    if (!requestDetails) return;
    
    // Show confirmation dialog first
    Alert.alert(
      "Reject Booking Request",
      "Are you sure you want to reject this booking request? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            setIsProcessing(true);
            
            try {
              const token = await getAuthToken();
              
              if (!token) {
                throw new Error('Authentication required. Please log in again.');
              }

              console.log(`Rejecting booking request ${requestId}`);
              
              const response = await fetch(`${API_BASE_URL}/bookings/respond/${requestId}`, {
                method: 'PUT',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  action: 'reject',
                  reason: 'Booking rejected by landlord'
                }),
              });

              if (!response.ok) {
                const errorData: ApiError = await response.json();
                throw new Error(errorData.message || `Failed to reject booking: ${response.status}`);
              }

              const data: ApiResponse<BookingRequestDetails> = await response.json();
              
              console.log('Booking rejected successfully:', data);
              
              Alert.alert(
                "Booking Request Rejected",
                "The booking request has been rejected successfully.",
                [
                  { 
                    text: "Return To Property Management", 
                    onPress: () => {
                      navigation.reset({
                        index: 0,
                        routes: [{ name: 'PropertyManagement' }],
                      });
                    }
                  }
                ]
              );
              
            } catch (error) {
              console.error('Error rejecting request:', error);
              
              Alert.alert(
                "Error", 
                error instanceof Error ? error.message : "Failed to reject booking request. Please try again.",
                [{ text: "OK" }]
              );
            } finally {
              setIsProcessing(false);
            }
          }
        }
      ]
    );
  };

  // Format date for display
  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (error) {
      return dateString;
    }
  };

  // Format currency
  const formatCurrency = (amount: number): string => {
    return `${amount.toLocaleString()} EGP`;
  };

  // Calculate duration in days
  const calculateDuration = (startDate: string, endDate: string): number => {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    } catch (error) {
      return 0;
    }
  };

  // InfoField component for displaying request details
  const InfoField = ({
    label,
    value,
  }: {
    label: string;
    value: string;
  }) => (
    <View style={tw`mb-5`}>
      <Text style={tw`text-white mb-1 font-medium`}>{label}</Text>
      <View style={tw`border border-white/20 rounded-lg overflow-hidden bg-white/5`}>
        <Text style={tw`text-white p-3`}>{value}</Text>
      </View>
    </View>
  );

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-[#ffe5b6] mt-4 text-center px-4`}>Loading Request Details...</Text>
      </SafeAreaView>
    );
  }

  // Error state
  if (error) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center p-4`}>
        <Text style={tw`text-red-500 text-center mb-4 text-base leading-6`}>{error}</Text>
        <TouchableOpacity 
          style={tw`bg-[#ffe5b6] px-6 py-3 rounded-md`}
          onPress={fetchRequestDetails}
        >
          <Text style={tw`text-black font-medium`}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={tw`mt-3 px-6 py-3`}
          onPress={() => navigation.goBack()}
        >
          <Text style={tw`text-[#ffe5b6] font-medium`}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Processing state
  if (isProcessing) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-[#ffe5b6] mt-4 text-center px-4`}>Processing Request...</Text>
      </SafeAreaView>
    );
  }

  // Main render
  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <ScrollView style={tw`flex-1`} showsVerticalScrollIndicator={false}>
        {/* Header with back button */}
        <View style={tw`p-5`}>
          <TouchableOpacity 
            style={tw`mb-6 p-2 -ml-2`}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color="#ffe5b6" />
          </TouchableOpacity>

          {/* Title */}
          <Text style={tw`text-white text-2xl font-bold mb-6`}>
            Booking Request Details
          </Text>

          {/* Profile Section */}
          {requestDetails && (
            <>
              <View style={tw`items-center mb-8`}>
                <View style={tw`w-24 h-24 rounded-full overflow-hidden border-2 border-[#ffe5b6]/30 mb-4`}>
                  {requestDetails.renter.profilePicture ? (
                    <Image
                      source={{ uri: requestDetails.renter.profilePicture }}
                      style={tw`w-full h-full`}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={tw`w-full h-full bg-gray-600 justify-center items-center`}>
                      <Text style={tw`text-white text-2xl font-bold`}>
                        {requestDetails.renter.fullName?.charAt(0)?.toUpperCase() || 'U'}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={tw`text-[#ffe5b6] text-lg font-semibold`}>
                  {requestDetails.renter.fullName}
                </Text>
                <Text style={tw`text-white/70 text-sm`}>
                  @{requestDetails.renter.username}
                </Text>
              </View>

              {/* Property Information */}
              <View style={tw`mb-6 p-4 bg-white/10 rounded-lg`}>
                <Text style={tw`text-[#ffe5b6] text-lg font-semibold mb-2`}>Property Details</Text>
                <Text style={tw`text-white font-medium`}>{requestDetails.property.name}</Text>
                <Text style={tw`text-white/70 text-sm mt-1`}>{requestDetails.property.address}</Text>
              </View>

              {/* Booking Details */}
              <View style={tw`mb-8`}>
                <Text style={tw`text-[#ffe5b6] text-lg font-semibold mb-4`}>Booking Information</Text>
                
                <InfoField 
                  label="Tenant Name" 
                  value={requestDetails.renter.fullName} 
                />
                
                {requestDetails.renter.gender && (
                  <InfoField 
                    label="Gender" 
                    value={requestDetails.renter.gender} 
                  />
                )}
                
               
                
                <InfoField 
                  label="Check-In Date" 
                  value={formatDate(requestDetails.startDate)} 
                />
                
                <InfoField 
                  label="Check-Out Date" 
                  value={formatDate(requestDetails.endDate)} 
                />
                
                <InfoField 
                  label="Duration" 
                  value={`${calculateDuration(requestDetails.startDate, requestDetails.endDate)} days`} 
                />
                
                <InfoField 
                  label="Total Amount" 
                  value={formatCurrency(requestDetails.totalPrice)} 
                />
                
                <InfoField 
                  label="Request Status" 
                  value={requestDetails.status.charAt(0).toUpperCase() + requestDetails.status.slice(1)} 
                />
                
                <InfoField 
                  label="Request Date" 
                  value={formatDate(requestDetails.createdAt)} 
                />
              </View>

              {/* Action Buttons - Only show if status is pending */}
              {requestDetails.status === 'pending' && (
                <View style={tw`flex-row justify-between mb-8 gap-3`}>
                  <TouchableOpacity
                    onPress={handleAccept}
                    style={tw`bg-green-500 flex-1 py-4 rounded-lg items-center shadow-lg`}
                    disabled={isProcessing}
                  >
                    <Text style={tw`text-white font-semibold text-base`}>Accept Request</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    onPress={handleReject}
                    style={tw`bg-red-500 flex-1 py-4 rounded-lg items-center shadow-lg`}
                    disabled={isProcessing}
                  >
                    <Text style={tw`text-white font-semibold text-base`}>Reject Request</Text>
                  </TouchableOpacity>
                </View>
              )}
              
              {/* Status Message for non-pending requests */}
              {requestDetails.status !== 'pending' && (
                <View style={tw`mb-8 p-4 rounded-lg ${
                  requestDetails.status === 'confirmed' ? 'bg-green-500/20 border border-green-500/30' : 
                  'bg-red-500/20 border border-red-500/30'
                }`}>
                  <Text style={tw`text-center font-medium ${
                    requestDetails.status === 'confirmed' ? 'text-green-400' : 'text-red-400'
                  }`}>
                    This booking request has been {requestDetails.status}
                  </Text>
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ManageRequests;
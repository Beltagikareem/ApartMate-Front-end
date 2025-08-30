import React, { useState, useEffect } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert, Linking } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import tw from 'twrnc';
import { ChevronLeft, MapPin, Calendar, Clock, CheckCircle, XCircle, Phone, MessageSquare, CreditCard, AlertCircle } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import WebView from 'react-native-webview';

const API_BASE_URL = 'https://apartmate.sitevendor.online';

type RootStackParamList = {
  MyBookings: undefined;
  BookingDetails: { bookingId: string };
  Home: undefined;
  PropertyDetails: { propertyId: string };
};

type BookingDetailsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'BookingDetails'>;
type BookingDetailsScreenRouteProp = RouteProp<RootStackParamList, 'BookingDetails'>;

interface Property {
  _id: string;
  title?: string;
  name: string;
  address: string;
  rentPerDay: number;
  rentPerMonth: number;
  propertyMedia: string[];
  amenities?: string[];
  landlord?: string;
}

interface User {
  _id: string;
  fullName: string;
  username: string;
  email: string;
  phone?: string;
}

interface BookingDetail {
  _id: string;
  property: Property;
  renter: string;
  landlordId?: string;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'completed' | 'canceled';
  paymentStatus: 'pending' | 'paid' | 'failed';
  createdAt: string;
  updatedAt: string;
  paymobOrderId?: string;
  rejectionReason?: string;
}

interface APIResponse<T> {
  message?: string;
  booking?: T;
  activeBookings?: T[];
  pendingBookings?: T[];
  bookingHistory?: T[];
  paymentLink?: string;
}

const BookingDetails: React.FC = () => {
  const navigation = useNavigation<BookingDetailsScreenNavigationProp>();
  const route = useRoute<BookingDetailsScreenRouteProp>();
  const { bookingId } = route.params;
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [landlordInfo, setLandlordInfo] = useState<User | null>(null);
  const [inPaymentProcess, setInPaymentProcess] = useState<boolean>(false);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchBookingDetails();
  }, [bookingId]);

  const getAuthToken = async (): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync('verifyToken');
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  const createAuthConfig = async () => {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Not authenticated');
    }
    return {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };
  };

  const fetchBookingDetails = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const config = await createAuthConfig();
      let foundBooking: BookingDetail | null = null;
      
      try {
        const activeResponse = await axios.get<APIResponse<BookingDetail>>(`${API_BASE_URL}/bookings/active`, config);
        foundBooking = activeResponse.data.activeBookings?.find(b => b._id === bookingId) || null;
      } catch (err) {}

      if (!foundBooking) {
        try {
          const pendingResponse = await axios.get<APIResponse<BookingDetail>>(`${API_BASE_URL}/bookings/pending`, config);
          foundBooking = pendingResponse.data.pendingBookings?.find(b => b._id === bookingId) || null;
        } catch (err) {}
      }

      if (!foundBooking) {
        try {
          const historyResponse = await axios.get<APIResponse<BookingDetail>>(`${API_BASE_URL}/bookings/history`, config);
          foundBooking = historyResponse.data.bookingHistory?.find(b => b._id === bookingId) || null;
        } catch (err) {}
      }

      if (!foundBooking) {
        setError('Booking not found');
        setIsLoading(false);
        return;
      }

      setBooking(foundBooking);

    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to load booking details. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelBooking = () => {
    if (!booking) return;
    const title = booking.status === 'confirmed' ? 'Cancel Booking' : 'Cancel Request';
    const message = booking.status === 'confirmed' 
      ? 'Are you sure you want to cancel this confirmed booking? This action cannot be undone.'
      : 'Are you sure you want to cancel this booking request?';

    Alert.alert(
      title,
      message,
      [
        { text: 'No', style: 'cancel' },
        { text: 'Yes, Cancel', style: 'destructive', onPress: confirmCancelBooking },
      ]
    );
  };

  const confirmCancelBooking = async () => {
    if (!booking) return;
    try {
      setIsActionLoading(true);
      const config = await createAuthConfig();
      const response = await axios.put<APIResponse<BookingDetail>>(
        `${API_BASE_URL}/bookings/cancel/${booking._id}`, 
        {}, 
        config
      );
      if (response.data.booking) {
        setBooking(response.data.booking);
        Alert.alert('Success', response.data.message || 'Your booking has been cancelled successfully.');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to cancel booking. Please try again.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const generatePaymentLink = async (bookingId: string): Promise<string | null> => {
    try {
      const config = await createAuthConfig();
      const paymentResponse = await axios.post(
        `${API_BASE_URL}/bookings/payment/${bookingId}`,
        {},
        config
      );
      return paymentResponse.data.paymentLink || null;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to generate payment link');
    }
  };

  const handlePayment = async () => {
    if (!booking) return;
    try {
      setIsActionLoading(true);
      if (booking.status === 'confirmed' && booking.paymentStatus === 'pending') {
        Alert.alert(
          'Complete Payment',
          `Please complete your payment of EGP ${booking.totalPrice.toLocaleString()} to secure your booking.`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Pay Now', onPress: async () => {
              try {
                setIsActionLoading(true);
                const paymentUrl = await generatePaymentLink(booking._id);
                if (paymentUrl) {
                  setPaymentUrl(paymentUrl);
                  setInPaymentProcess(true);
                  setTimeout(() => {
                    Alert.alert(
                      'Payment in Progress',
                      'You have been redirected to complete your payment. Once payment is successful, your booking status will be updated automatically.\n\nPlease return to the app after completing payment.',
                      [
                        { text: 'Refresh Status', onPress: () => fetchBookingDetails() },
                        { text: 'OK', style: 'cancel' }
                      ]
                    );
                  }, 1000);
                }
              } catch (paymentError: any) {
                Alert.alert(
                  'Payment Error',
                  paymentError.message || 'Unable to generate payment link. Please try again or contact support.',
                  [
                    { text: 'Contact Support', onPress: () => {
                      const supportEmail = 'support@apartmate.com';
                      const subject = `Payment Issue for Booking ${booking._id}`;
                      const body = `Hello,\n\nI am unable to generate a payment link for my confirmed booking.\n\nBooking ID: ${booking._id}\nProperty: ${booking.property.name}\nAmount: EGP ${booking.totalPrice}\nError: ${paymentError.message}\n\nPlease assist me with completing the payment.\n\nThank you.`;
                      Linking.openURL(`mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
                    }},
                    { text: 'Try Again', onPress: () => handlePayment() },
                    { text: 'OK', style: 'cancel' }
                  ]
                );
              } finally {
                setIsActionLoading(false);
              }
            }}
          ]
        );
      } else if (booking.paymentStatus === 'paid') {
        Alert.alert('Payment Complete', 'This booking has already been paid for.');
      } else {
        Alert.alert(
          'Payment Not Available',
          'Payment is only available for confirmed bookings. Please wait for landlord confirmation.',
          [{ text: 'OK' }]
        );
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to process payment request. Please try again or contact support.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const getStatusInfo = (status: string, paymentStatus: string) => {
    switch (status) {
      case 'confirmed':
        return paymentStatus === 'paid' 
          ? { style: tw`bg-green-700`, icon: <CheckCircle size={16} color="white" />, text: 'Confirmed & Paid' }
          : { style: tw`bg-blue-700`, icon: <CreditCard size={16} color="white" />, text: 'Confirmed - Payment Pending' };
      case 'pending':
        return { style: tw`bg-yellow-600`, icon: <Clock size={16} color="white" />, text: 'Pending Approval' };
      case 'completed':
        return { style: tw`bg-blue-700`, icon: <CheckCircle size={16} color="white" />, text: 'Completed' };
      case 'canceled':
        return { style: tw`bg-red-700`, icon: <XCircle size={16} color="white" />, text: 'Cancelled' };
      default:
        return { style: tw`bg-gray-600`, icon: <AlertCircle size={16} color="white" />, text: 'Unknown' };
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const calculateDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  };

  const calculateRent = () => {
    if (!booking) return { isMonthly: false, dailyTotal: 0 };
    const days = calculateDays(booking.startDate, booking.endDate);
    if (days < 30) {
      return {
        isMonthly: false,
        dailyTotal: booking.property.rentPerDay * days,
        monthlyTotal: 0,
        remainingDays: 0
      };
    }
    const months = Math.floor(days / 30);
    const remainingDays = days % 30;
    return {
      isMonthly: true,
      monthlyTotal: months * booking.property.rentPerMonth,
      dailyTotal: remainingDays * booking.property.rentPerDay,
      remainingDays,
      months
    };
  };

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
        <AlertCircle size={48} color="#ef4444" />
        <Text style={tw`text-red-500 text-center mb-4 mt-4`}>{error}</Text>
        <TouchableOpacity 
          style={tw`bg-[#ffe5b6] px-6 py-3 rounded-md mb-2`}
          onPress={fetchBookingDetails}
        >
          <Text style={tw`text-black font-medium`}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={tw`bg-gray-600 px-6 py-3 rounded-md`}
          onPress={() => navigation.goBack()}
        >
          <Text style={tw`text-white font-medium`}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }
  
  if (inPaymentProcess) {
    return paymentUrl ? (
      <SafeAreaView style={tw`flex-1 bg-[#131313] w-full`}>
        <View style={tw`p-4 bg-[#131313]`}>
          <TouchableOpacity onPress={() => {setInPaymentProcess(false); fetchBookingDetails();}}>
            <ChevronLeft size={28} color="#ffe5b6" />
          </TouchableOpacity>
        </View>
        <WebView
          source={{ uri: paymentUrl }}
          style={tw`flex-1 w-full`}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          onNavigationStateChange={(navState) => {
            if (navState.url.startsWith('https://accept.paymobsolutions.com/api/acceptance/post_pay')) {
              setInPaymentProcess(false);
              fetchBookingDetails();
            }
          }}
        />
      </SafeAreaView>
    ) : (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center p-4`}>
        <TouchableOpacity onPress={() => setInPaymentProcess(false)}>
          <Text style={tw`text-[#ffe5b6] text-lg mb-4`}>Close Payment</Text>
        </TouchableOpacity>
        <Text style={tw`text-red-500 text-center mb-4`}>Invalid payment URL</Text>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center p-4`}>
        <Text style={tw`text-red-500 text-center mb-4`}>Booking not found</Text>
        <TouchableOpacity 
          style={tw`bg-[#ffe5b6] px-6 py-3 rounded-md mb-4`}
          onPress={() => navigation.goBack()}
        >
          <Text style={tw`text-black font-medium`}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const statusInfo = getStatusInfo(booking.status, booking.paymentStatus);
  const days = calculateDays(booking.startDate, booking.endDate);
  const rentCalculation = calculateRent();
  const baseTotal = rentCalculation.isMonthly 
    ? rentCalculation.monthlyTotal + rentCalculation.dailyTotal
    : rentCalculation.dailyTotal;

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <ScrollView style={tw`flex-1`} showsVerticalScrollIndicator={false}>
        <View style={tw`p-5`}>
          <TouchableOpacity style={tw`mb-6`} onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color="#ffe5b6" />
          </TouchableOpacity>

          <Text style={tw`text-2xl font-semibold text-[#ffe5b6] mb-4`}>Booking Details</Text>
          
          <View style={tw`mb-6`}>
            <View style={[tw`self-start px-4 py-2 rounded-full flex-row items-center`, statusInfo.style]}>
              {statusInfo.icon}
              <Text style={tw`text-white text-sm font-medium ml-2`}>{statusInfo.text}</Text>
            </View>
          </View>

          <View style={tw`mb-6 border border-[#ffe5b6]/20 rounded-lg overflow-hidden`}>
            {booking.property.propertyMedia?.length > 0 ? (
              <Image
                source={{ uri: booking.property.propertyMedia[0].url }}
                style={tw`w-full h-48`}
                resizeMode="cover"
              />
            ) : (
              <View style={tw`w-full h-48 bg-gray-800 justify-center items-center`}>
                <Text style={tw`text-gray-400`}>No Image Available</Text>
              </View>
            )}
          </View>

          <View style={tw`mb-6 p-4 border border-[#ffe5b6]/20 rounded-lg bg-[#1a1a1a]`}>
            <Text style={tw`text-xl font-semibold text-[#ffe5b6] mb-2`}>
              {booking.property.title || booking.property.name}
            </Text>
            
            <View style={tw`flex-row items-center mb-3`}>
              <MapPin size={18} color="#ffe5b6" />
              <Text style={tw`text-gray-400 ml-2 flex-1`}>{booking.property.address}</Text>
            </View>

            <View style={tw`mb-3`}>
              <Text style={tw`text-[#ffe5b6] font-medium mb-2`}>Booking Period</Text>
              <View style={tw`flex-row items-center mb-2`}>
                <Calendar size={16} color="#ffe5b6" />
                <Text style={tw`text-gray-400 ml-2`}>Check-in: {formatDate(booking.startDate)}</Text>
              </View>
              <View style={tw`flex-row items-center mb-2`}>
                <Calendar size={16} color="#ffe5b6" />
                <Text style={tw`text-gray-400 ml-2`}>Check-out: {formatDate(booking.endDate)}</Text>
              </View>
              <Text style={tw`text-gray-400 text-sm`}>Duration: {days} day{days !== 1 ? 's' : ''}</Text>
            </View>
            
            <View style={tw`mt-2 pt-3 border-t border-[#ffe5b6]/20`}>
              <Text style={tw`text-[#ffe5b6] font-medium mb-2`}>Price Breakdown</Text>
              
              {rentCalculation.isMonthly ? (
                <>
                  <View style={tw`flex-row justify-between mb-1`}>
                    <Text style={tw`text-gray-400`}>
                      EGP {booking.property.rentPerMonth} × {rentCalculation.months} month{rentCalculation.months !== 1 ? 's' : ''}
                    </Text>
                    <Text style={tw`text-gray-400`}>EGP {rentCalculation.monthlyTotal}</Text>
                  </View>
                  {rentCalculation.remainingDays > 0 && (
                    <View style={tw`flex-row justify-between mb-1`}>
                      <Text style={tw`text-gray-400`}>
                        EGP {booking.property.rentPerDay} × {rentCalculation.remainingDays} day{rentCalculation.remainingDays !== 1 ? 's' : ''}
                      </Text>
                      <Text style={tw`text-gray-400`}>EGP {rentCalculation.dailyTotal}</Text>
                    </View>
                  )}
                </>
              ) : (
                <View style={tw`flex-row justify-between mb-1`}>
                  <Text style={tw`text-gray-400`}>
                    EGP {booking.property.rentPerDay} × {days} day{days !== 1 ? 's' : ''}
                  </Text>
                  <Text style={tw`text-gray-400`}>EGP {rentCalculation.dailyTotal}</Text>
                </View>
              )}

              {booking.totalPrice !== baseTotal && (
                <View style={tw`flex-row justify-between mb-1`}>
                  <Text style={tw`text-gray-400`}>Additional fees</Text>
                  <Text style={tw`text-gray-400`}>EGP {(booking.totalPrice - baseTotal)}</Text>
                </View>
              )}
              
              <View style={tw` mt-2 flex-row justify-between pt-2 border-t border-[#ffe5b6]/20`}>
                <Text style={tw`text-[#ffe5b6] font-semibold`}>Total</Text>
                <Text style={tw`text-[#ffe5b6] font-semibold`}>EGP {booking.totalPrice}</Text>
              </View>
            </View>
          </View>

          <View style={tw`mb-8`}>
            {booking.status === 'confirmed' && (
              <View style={tw`gap-3`}>
                {booking.paymentStatus !== 'paid' && (
                  <>
                    <TouchableOpacity 
                      style={tw`bg-[#ffe5b6] px-6 py-4 rounded-md flex-row items-center justify-center`}
                      onPress={handlePayment}
                      disabled={isActionLoading}
                    >
                      {isActionLoading ? (
                        <ActivityIndicator size="small" color="black" />
                      ) : (
                        <>
                          <CreditCard size={20} color="black" />
                          <Text style={tw`text-black text-center font-medium ml-2`}>
                            Pay EGP {booking.totalPrice.toLocaleString()}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                    
                    <View style={tw`bg-yellow-900/20 border border-yellow-500/30 rounded-md p-4`}>
                      <View style={tw`flex-row items-center mb-2`}>
                        <AlertCircle size={16} color="#f59e0b" />
                        <Text style={tw`text-yellow-500 font-medium ml-2`}>Payment Required</Text>
                      </View>
                      <Text style={tw`text-gray-400 text-sm mb-2`}>
                        Your booking has been confirmed by the landlord. Complete the payment to secure your reservation.
                      </Text>
                      <Text style={tw`text-gray-400 text-sm mb-2`}>
                        Amount due: EGP {booking.totalPrice.toLocaleString()}
                      </Text>
                      <Text style={tw`text-yellow-400 text-xs`}>
                        Tap "Pay Now" to proceed with payment or contact support if you need assistance.
                      </Text>
                    </View>
                  </>
                )}
                
                <TouchableOpacity 
                  style={tw`bg-red-700 px-6 py-4 rounded-md flex-row items-center justify-center`}
                  onPress={handleCancelBooking}
                  disabled={isActionLoading}
                >
                  {isActionLoading ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <XCircle size={20} color="white" />
                      <Text style={tw`text-white text-center font-medium ml-2`}>Cancel Booking</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
            
            {booking.status === 'pending' && (
              <TouchableOpacity 
                style={tw`bg-red-700 px-6 py-4 rounded-md flex-row items-center justify-center`}
                onPress={handleCancelBooking}
                disabled={isActionLoading}
              >
                {isActionLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <XCircle size={20} color="white" />
                    <Text style={tw`text-white text-center font-medium ml-2`}>Cancel Request</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
            
            {booking.status === 'completed' && (
              <View style={tw`gap-3`}>
                <TouchableOpacity 
                  style={tw`bg-[#ffe5b6] px-6 py-4 rounded-md flex-row items-center justify-center`}
                  onPress={() => navigation.navigate('PropertyDetails', { propertyId: booking.property._id })}
                >
                  <Text style={tw`text-black text-center font-medium`}>View Property</Text>
                </TouchableOpacity>
              </View>
            )}
            
            {booking.status === 'canceled' && (
              <View style={tw`gap-3`}>
                <TouchableOpacity 
                  style={tw`bg-[#ffe5b6] px-6 py-4 rounded-md flex-row items-center justify-center`}
                  onPress={() => navigation.navigate('PropertyDetails', { propertyId: booking.property._id })}
                >
                  <Text style={tw`text-black text-center font-medium`}>View Property</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={tw`bg-gray-600 px-6 py-4 rounded-md flex-row items-center justify-center`}
                  onPress={() => navigation.navigate('Home')}
                >
                  <Text style={tw`text-white text-center font-medium`}>Explore Properties</Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity 
              style={tw`bg-gray-800 px-6 py-4 rounded-md flex-row items-center justify-center mt-3`}
              onPress={() => navigation.navigate('MyBookings')}
            >
              <Text style={tw`text-[#ffe5b6] text-center font-medium`}>Back to My Bookings</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default BookingDetails;
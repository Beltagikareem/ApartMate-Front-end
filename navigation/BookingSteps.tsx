import React, { useState, useEffect } from 'react';
import {
  View, Text, SafeAreaView, TouchableOpacity,
  KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard,
  ScrollView,
  Alert,
  ActivityIndicator
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNavigation, useRoute } from '@react-navigation/native';
import tw from 'twrnc';
import { Button, ButtonText } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';

type RootStackParamList = {
  BookingSteps: { propertyId: string };
};

interface Property {
  _id: string;
  name: string;
  rentPerMonth: number;
  rentPerDay: number;
  landlord: {
    _id: string;
    fullName: string;
  };
  bookedDates: Array<{
    startDate: string;
    endDate: string;
  }>;
}

interface BookingDetails {
  total: number;
  rent: number;
  serviceFee: number;
  adminFee: number;
  isDaily: boolean;
  days: number;
  months: number;
}

const BookingSteps = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList, 'BookingSteps'>>();
  const route = useRoute();
  const { propertyId } = route.params as { propertyId: string };
  
  const [moveInDate, setMoveInDate] = useState('');
  const [moveOutDate, setMoveOutDate] = useState('');
  const [selectedMode, setSelectedMode] = useState('moveIn');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [currentStep, setCurrentStep] = useState('dateSelection');
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const API_BASE_URL = 'https://apartmate.sitevendor.online';

  useEffect(() => {
    if (propertyId) {
      fetchProperty();
    } else {
      Alert.alert('Error', 'No property ID provided');
      navigation.goBack();
    }
  }, [propertyId]);

  const fetchProperty = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/properties/${propertyId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      const data = await response.json();
      
      if (response.ok && data.property) {
        setProperty(data.property);
      } else if (response.ok && data) {
        setProperty(data);
      } else {
        console.error('Property fetch failed:', data);
        Alert.alert('Error', data.message || 'Property not found');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error fetching property:', error);
      Alert.alert('Error', 'Failed to load property details. Please check your internet connection.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const parseDate = (dateString: string) => {
    if (!dateString) return null;
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const prevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const isDateBooked = (date: Date) => {
    if (!property?.bookedDates) return false;
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    return property.bookedDates.some(booked => {
      const start = new Date(booked.startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(booked.endDate);
      end.setHours(0, 0, 0, 0);
      return checkDate >= start && checkDate <= end;
    });
  };

  const isDateSelectable = (day: number) => {
    const dateToCheck = new Date(year, month, day);
    dateToCheck.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (dateToCheck < today) return false;
    
    if (isDateBooked(dateToCheck)) return false;

    if (selectedMode === 'moveOut' && moveInDate) {
      const moveInDateObj = parseDate(moveInDate);
      if (moveInDateObj && dateToCheck <= moveInDateObj) {
        return false;
      }
    }
    
    return true;
  };

  const handleDateSelect = (day: number) => {
    const selectedDate = formatDate(new Date(year, month, day));
    
    if (selectedMode === 'moveIn') {
      setMoveInDate(selectedDate);
      if (moveOutDate && selectedDate >= moveOutDate) {
        setMoveOutDate('');
      }
      setSelectedMode('moveOut');
    } else {
      setMoveOutDate(selectedDate);
    }
  };

  const getMonthName = (monthIndex: number) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                  'July', 'August', 'September', 'October', 'November', 'December'];
    return months[monthIndex];
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const days = [];
    
    for (let i = 0; i < firstDay; i++) {
      days.push(<View key={`empty-${i}`} style={tw`w-12 h-12`} />);
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const formattedDate = formatDate(date);
      const isSelected = formattedDate === moveInDate || formattedDate === moveOutDate;
      const isMoveIn = formattedDate === moveInDate;
      const isMoveOut = formattedDate === moveOutDate;
      const isInRange = moveInDate && moveOutDate && 
                        formattedDate > moveInDate && 
                        formattedDate < moveOutDate;
      const selectable = isDateSelectable(day);
      const isBooked = isDateBooked(date);
      
      days.push(
        <TouchableOpacity
          key={day}
          style={tw`w-12 h-12 items-center justify-center m-0.5 rounded-3
            ${!selectable ? 'opacity-100' : ''}
            ${isSelected ? 'bg-[#ffe5b6]' : ''}
            ${isInRange ? 'bg-[#ffe5b6] bg-opacity-10' : ''}
            ${isBooked ? 'bg-red-900' : ''}
          `}
          onPress={() => selectable && handleDateSelect(day)}
          disabled={!selectable}
        >
          <Text style={tw`${isSelected ? 'text-black font-bold' : isBooked ? 'text-gray-400' : 'text-white'}`}>
            {day}
          </Text>
          {isMoveIn && (
            <View style={tw`absolute bottom-0.5`}>
              <Text style={tw`text-[8px] text-black font-bold`}>MOVE-IN</Text>
            </View>
          )}
          {isMoveOut && (
            <View style={tw`absolute bottom-0.5`}>
              <Text style={tw`text-[8px] text-black font-bold`}>MOVE-OUT</Text>
            </View>
          )}
        </TouchableOpacity>
      );
    }
    
    return days;
  };

  const handleDateConfirm = () => {
    if (!moveInDate || !moveOutDate) {
      Alert.alert('Error', 'Please select both check-in and check-out dates');
      return;
    }
    setCurrentStep('details');
  };

  const handleBack = () => {
    if (currentStep === 'details') {
      setCurrentStep('dateSelection');
    } else {
      navigation.goBack();
    }
  };

  const calculateRentDetails = (): BookingDetails | null => {
    if (!property || !moveInDate || !moveOutDate) return null;

    const start = parseDate(moveInDate);
    const end = parseDate(moveOutDate);
    if (!start || !end) return null;

    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 3600 * 24));

    let rent = 0;
    let serviceFee = 0;
    let adminFee = 0;
    let isDaily = false;

    if (diffDays < 30) {
      isDaily = true;
      const dailyRate = property.rentPerDay || (property.rentPerMonth / 30);
      rent = dailyRate * diffDays;
    } else {
      const months = Math.ceil(diffDays / 30);
      rent = property.rentPerMonth * months;
    }

    return {
      total: rent + serviceFee + adminFee,
      rent,
      serviceFee,
      adminFee,
      isDaily,
      days: diffDays,
      months: Math.ceil(diffDays / 30)
    };
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      
      // Get user token from SecureStore
      const token = await SecureStore.getItemAsync('verifyToken');
      
      if (!token) {
        Alert.alert('Error', 'Please login to make a booking');
        navigation.navigate('Login' as never);
        return;
      }

      const details = calculateRentDetails();
      if (!details || !property) {
        Alert.alert('Error', 'Unable to calculate booking details');
        return;
      }

      // Fixed: Match the API documentation exactly
      const bookingData = {
        propertyId: propertyId, // Changed from 'property' to 'propertyId'
        startDate: moveInDate,
        endDate: moveOutDate
      };

      console.log('Submitting booking:', bookingData);

      const response = await fetch(`${API_BASE_URL}/bookings/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bookingData)
      });

      const data = await response.json();
      console.log('Booking response:', data);

      if (response.ok) {
        Alert.alert(
          'Booking Submitted Successfully!',
          'Your booking request has been sent to the landlord. You will be notified once they respond.',
          [{ 
            text: 'OK', 
            onPress: () => navigation.goBack() 
          }]
        );
      } else {
        Alert.alert('Error', data.message || 'Failed to submit booking request');
      }
    } catch (error) {
      console.error('Booking submission error:', error);
      Alert.alert('Error', 'Failed to submit booking request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderDateSelection = () => (
    <ScrollView style={tw`flex-1 px-5 pt-5`} contentContainerStyle={tw`pb-10`}>
      <TouchableOpacity style={tw`p-2 mb-6`} onPress={handleBack}>
        <ChevronLeft size={24} color="#ffe5b6" />
      </TouchableOpacity>

      <Text style={tw`text-3xl font-bold text-[#ffe5b6] mb-2 text-center`}>
        Select Dates
      </Text>
      
      {property && (
        <Text style={tw`text-white text-center mb-6 opacity-80`}>
          {property.name}
        </Text>
      )}

      <View style={tw`flex-row justify-center mb-4`}>
        <TouchableOpacity 
          style={tw`px-4 py-2 rounded-l-lg ${selectedMode === 'moveIn' ? 'bg-[#ffe5b6]' : 'bg-[#333]'}`}
          onPress={() => setSelectedMode('moveIn')}
        >
          <Text style={tw`${selectedMode === 'moveIn' ? 'text-black font-bold' : 'text-white'}`}>Move-In</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={tw`px-4 py-2 rounded-r-lg ${selectedMode === 'moveOut' ? 'bg-[#ffe5b6]' : 'bg-[#333]'}`}
          onPress={() => setSelectedMode('moveOut')}
        >
          <Text style={tw`${selectedMode === 'moveOut' ? 'text-black font-bold' : 'text-white'}`}>Move-Out</Text>
        </TouchableOpacity>
      </View>

      <View style={tw`flex-row justify-between mb-6 px-2`}>
        <View>
          <Text style={tw`text-white text-sm`}>Move-In</Text>
          <Text style={tw`text-[#ffe5b6] font-bold text-lg`}>
            {moveInDate || 'Select date'}
          </Text>
        </View>
        <View>
          <Text style={tw`text-white text-sm text-right`}>Move-Out</Text>
          <Text style={tw`text-[#ffe5b6] font-bold text-lg`}>
            {moveOutDate || 'Select date'}
          </Text>
        </View>
      </View>

      <View style={tw`border border-[#333] rounded-lg p-4 mb-6`}>
        <View style={tw`flex-row justify-between items-center mb-4`}>
          <TouchableOpacity onPress={prevMonth}>
            <ChevronLeft size={24} color="#ffe5b6" />
          </TouchableOpacity>
          <Text style={tw`text-white text-lg font-semibold`}>
            {getMonthName(month)} {year}
          </Text>
          <TouchableOpacity onPress={nextMonth}>
            <ChevronRight size={24} color="#ffe5b6" />
          </TouchableOpacity>
        </View>

        <View style={tw`flex-row mb-2`}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <Text key={day} style={tw`w-12 text-center text-[#999]`}>{day}</Text>
          ))}
        </View>

        <View style={tw`flex-row flex-wrap`}>
          {renderCalendar()}
        </View>
      </View>

      <View style={tw`items-center mt-4`}>
        <Button
          style={tw`w-[150px] bg-[#ffe5b6] rounded-xl py-3 ${(!moveInDate || !moveOutDate) ? 'opacity-50' : ''}`}
          onPress={handleDateConfirm}
          disabled={!moveInDate || !moveOutDate}
        >
          <ButtonText style={tw`text-black text-center text-[16px] font-bold`}>
            Continue
          </ButtonText>
        </Button>
      </View>
    </ScrollView>
  );

  const renderBookingDetails = () => {
    const details = calculateRentDetails();
    if (!details || !property) return null;

    return (
      <ScrollView style={tw`flex-1 px-5 pt-5`} contentContainerStyle={tw`pb-20`}>
        <TouchableOpacity style={tw`p-2 mb-6`} onPress={handleBack}>
          <ChevronLeft size={24} color="#ffe5b6" />
        </TouchableOpacity>

        <Text style={tw`text-3xl font-bold text-[#ffe5b6] mb-4 text-center`}>
          Booking Summary
        </Text>

        <Text style={tw`text-white text-center mb-8 opacity-80`}>
          {property.name}
        </Text>

        <View style={tw`mb-8`}>
          <View style={tw`flex-row justify-between mb-4`}>
            <Text style={tw`text-[#ffe5b6] text-base`}>
              {details.isDaily ? 
                `EGP ${(property.rentPerDay || property.rentPerMonth / 30).toFixed(2)}/day × ${details.days} days` : 
                `EGP ${property.rentPerMonth}/month × ${details.months} months`}
            </Text>
            <Text style={tw`text-white text-base`}>EGP {details.rent.toFixed(2)}</Text>
          </View>

          <View style={tw`h-[1px] bg-white my-4 opacity-30`} />

          <View style={tw`flex-row justify-between mb-3`}>
            <Text style={tw`text-white font-bold text-lg`}>Total</Text>
            <Text style={tw`text-[#ffe5b6] font-bold text-lg`}>EGP {details.total.toFixed(2)}</Text>
          </View>
        </View>

        <View style={tw`p-4 bg-[#1d1d1d] rounded-lg mb-6`}>
          <View style={tw`flex-row justify-between mb-3`}>
            <Text style={tw`text-white`}>Check-In Date:</Text>
            <Text style={tw`text-[#ffe5b6] font-bold`}>{moveInDate}</Text>
          </View>
          <View style={tw`flex-row justify-between mb-3`}>
            <Text style={tw`text-white`}>Check-Out Date:</Text>
            <Text style={tw`text-[#ffe5b6] font-bold`}>{moveOutDate}</Text>
          </View>
          <View style={tw`flex-row justify-between`}>
            <Text style={tw`text-white`}>Duration:</Text>
            <Text style={tw`text-[#ffe5b6] font-bold`}>
              {details.isDaily ? `${details.days} days` : `${details.months} months`}
            </Text>
          </View>
        </View>

        <View style={tw`items-center mt-4`}>
          <Button
            style={tw`w-[200px] bg-[#ffe5b6] rounded-xl py-4 ${submitting ? 'opacity-50' : ''}`}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <ButtonText style={tw`text-black text-center text-[16px] font-bold`}>
                Submit Booking Request
              </ButtonText>
            )}
          </Button>
        </View>
      </ScrollView>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-white mt-4`}>Loading property details...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={tw`flex-1`}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          {currentStep === 'dateSelection' ? renderDateSelection() : renderBookingDetails()}
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default BookingSteps;
import React, { useState, useEffect } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNavigation } from '@react-navigation/native';
import tw from 'twrnc';
import { ChevronLeft, Plus } from 'lucide-react-native';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// API Configuration
const API_BASE_URL = 'https://apartmate.sitevendor.online';

// Navigation type definitions
type RootStackParamList = {
  Home: undefined;
  PropertyManagement: undefined;
  PropertyDetails: { propertyId: string };
  AddProperty: undefined;
  EditProperty: { propertyId: string };
  LandlordBookingDetails: { propertyId: string };
  BookingRequests: { propertyId: string };
};

type PropertyManagementScreenNavigationProp = StackNavigationProp<RootStackParamList, 'PropertyManagement'>;

// Types for our properties
interface Property {
  _id: string;
  propertyId: string;
  name: string;
  description: string;
  propertyType: string;
  address: string;
  city: string;
  area: string;
  rentPerMonth: number;
  rentPerDay: number;
  bedrooms: number;
  bathrooms: number;
  genderPreference: string;
  status: PropertyStatus;
  isVerified: boolean;
  propertyMedia: Array<{
    _id: string;
    url: string;
    type: string;
    public_id: string;
  }>;
  verificationDocuments: Array<{
    _id: string;
    url: string;
    public_id: string;
  }>;
  extraFees: {
    electricity: number;
    water: number;
    internet: number;
    maintenance: number;
    cleaning: number;
  };
  amenities: {
    wifi: boolean;
    ac: boolean;
    kitchen: boolean;
    laundry: boolean;
    parking: boolean;
    tv: boolean;
    elevator: boolean;
  };
  landlord: string;
  createdAt: string;
  updatedAt: string;
}

// Enum for the status of a property
enum PropertyStatus {
  AVAILABLE = 'available',
  PENDING = 'pending',
  BOOKED = 'booked',
  UNAVAILABLE = 'unavailable',
}

// Enum for the different property states for UI display
enum PropertyState {
  NOT_BOOKED = 'not_booked',
  BOOKED = 'booked',
  PENDING_VERIFICATION = 'pending_verification',
}

const PropertyManagement: React.FC = () => {
  const navigation = useNavigation<PropertyManagementScreenNavigationProp>();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [properties, setProperties] = useState<{
    notBooked: Property[];
    booked: Property[];
    pendingVerification: Property[];
  }>({
    notBooked: [],
    booked: [],
    pendingVerification: [],
  });

  // Fetch properties on component mount
  useEffect(() => {
    fetchProperties();
  }, []);

  // Function to get authorization header
  const getAuthHeader = async () => {
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        throw new Error('No authentication token found');
      }
      return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      };
    } catch (error) {
      console.error('Error getting auth header:', error);
      throw error;
    }
  };

  // Fetch properties from API
  const fetchProperties = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const headers = await getAuthHeader();
      
      const response = await axios.get(`${API_BASE_URL}/properties/landlord`, {
        headers,
      });

      if (response.data && response.data.properties) {
        categorizeProperties(response.data.properties);
      } else {
        setProperties({
          notBooked: [],
          booked: [],
          pendingVerification: [],
        });
      }
    } catch (error: any) {
      console.error('Error fetching properties:', error);
      
      if (error.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
        // Optionally navigate to login screen
        // navigation.navigate('Login');
      } else if (error.response?.status === 403) {
        setError('Access denied. Landlord permissions required.');
      } else if (error.response?.status === 500) {
        setError('Server error. Please try again later.');
      } else if (error.code === 'NETWORK_ERROR' || !error.response) {
        setError('Network error. Please check your connection.');
      } else {
        setError(error.response?.data?.message || 'Failed to load properties. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Categorize properties based on status and verification
  const categorizeProperties = (propertiesList: Property[]) => {
    const categorized = {
      notBooked: [] as Property[],
      booked: [] as Property[],
      pendingVerification: [] as Property[],
    };

    propertiesList.forEach((property) => {
      if (!property.isVerified) {
        categorized.pendingVerification.push(property);
      } else if (property.status === PropertyStatus.BOOKED) {
        categorized.booked.push(property);
      } else if (property.status === PropertyStatus.AVAILABLE || property.status === PropertyStatus.PENDING) {
        categorized.notBooked.push(property);
      }
    });

    setProperties(categorized);
  };

  // Handle functions for property actions
  const handleViewBookingDetails = (propertyId: string) => {
    console.log(`View booking details for property ${propertyId}`);
    navigation.navigate('LandlordBookingDetails', { propertyId });
  };

  const handleViewBookingRequest = (propertyId: string) => {
    console.log(`View booking request for property ${propertyId}`);
    navigation.navigate('BookingRequests', { propertyId });
  };

  const handleEditProperty = (propertyId: string) => {
    console.log(`Edit property ${propertyId}`);
    navigation.navigate('EditProperty', { propertyId });
  };

  const handleRemoveProperty = async (propertyId: string, propertyName: string) => {
    Alert.alert(
      'Remove Property',
      `Are you sure you want to remove "${propertyName}"? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const headers = await getAuthHeader();
              
              await axios.delete(`${API_BASE_URL}/properties/${propertyId}`, {
                headers,
              });

              // Refresh properties list
              await fetchProperties();
              
              Alert.alert('Success', 'Property removed successfully.');
            } catch (error: any) {
              console.error('Error removing property:', error);
              
              if (error.response?.data?.message) {
                Alert.alert('Error', error.response.data.message);
              } else {
                Alert.alert('Error', 'Failed to remove property. Please try again.');
              }
            }
          },
        },
      ]
    );
  };

  const handleAddProperty = () => {
    console.log('Add new property');
    navigation.navigate('AddProperty');
  };

  // Get the first image URL or a placeholder
  const getPropertyImageUrl = (property: Property): string => {
    if (property.propertyMedia && property.propertyMedia.length > 0) {
      const firstMedia = property.propertyMedia.find(media => media.type === 'image');
      if (firstMedia) {
        return firstMedia.url;
      }
    }
    return 'https://via.placeholder.com/300x200?text=No+Image';
  };

  // PropertyCard component for properties
  const PropertyCard = ({
    property,
    state,
    onViewBookingDetails,
    onViewBookingRequest,
    onEditProperty,
    onRemoveProperty,
  }: {
    property: Property;
    state: PropertyState;
    onViewBookingDetails?: (id: string) => void;
    onViewBookingRequest?: (id: string) => void;
    onEditProperty?: (id: string) => void;
    onRemoveProperty?: (id: string, name: string) => void;
  }) => (
    <View style={tw`mb-4 border border-[#ffe5b6]/30 rounded-lg overflow-hidden bg-[#1a1a1a]`}>
      <Image
        source={{ uri: getPropertyImageUrl(property) }}
        style={tw`w-full h-32`}
        resizeMode="cover"
        onError={() => {
          // Handle image load error - could set a state to show placeholder
          console.log('Failed to load property image');
        }}
      />
      <View style={tw`p-4`}>
        <Text style={tw`text-[#ffe5b6] text-base font-medium mb-1`}>
          {property.name}
        </Text>
        <Text style={tw`text-gray-400 text-sm mb-2`}>
          {property.address}, {property.city}
        </Text>
        <Text style={tw`text-gray-300 text-sm mb-3`}>
          {property.rentPerMonth} EGP/month • {property.rentPerDay} EGP/Day •{property.bedrooms} Bedroom • {property.bathrooms} Bathroom
        </Text>
        
        {/* Property Status Badge */}
        <View style={tw`mb-3`}>
          <View style={tw`px-2 py-1 rounded-full self-start ${
            state === PropertyState.BOOKED 
              ? 'bg-green-500/20' 
              : state === PropertyState.PENDING_VERIFICATION 
                ? 'bg-yellow-500/20' 
                : 'bg-blue-500/20'
          }`}>
            <Text style={tw`text-xs ${
              state === PropertyState.BOOKED 
                ? 'text-green-400' 
                : state === PropertyState.PENDING_VERIFICATION 
                  ? 'text-yellow-400' 
                  : 'text-blue-400'
            }`}>
              {state === PropertyState.BOOKED 
                ? 'Booked' 
                : state === PropertyState.PENDING_VERIFICATION 
                  ? 'Pending Verification' 
                  : 'Available'}
            </Text>
          </View>
        </View>

        <View style={tw`flex-row flex-wrap mt-2`}>
          {state === PropertyState.BOOKED && onViewBookingDetails && (
            <TouchableOpacity
              onPress={() => onViewBookingDetails(property._id)}
              style={tw`bg-blue-400 px-4 py-2 rounded-md mr-2 mb-2`}
            >
              <Text style={tw`text-black text-sm font-medium`}>View Booking Details</Text>
            </TouchableOpacity>
          )}
          
          {state === PropertyState.NOT_BOOKED && (
            <>
              {onViewBookingRequest && (
                <TouchableOpacity
                  onPress={() => onViewBookingRequest(property._id)}
                  style={tw`bg-blue-400 px-4 py-2 rounded-md mr-2 mb-2`}
                >
                  <Text style={tw`text-black text-sm font-medium`}>View Requests</Text>
                </TouchableOpacity>
              )}
              
              {onEditProperty && (
                <TouchableOpacity
                  onPress={() => onEditProperty(property._id)}
                  style={tw`bg-[#ffe5b6] px-4 py-2 rounded-md mr-2 mb-2`}
                >
                  <Text style={tw`text-black text-sm font-medium`}>Edit Property</Text>
                </TouchableOpacity>
              )}
              
              {onRemoveProperty && (
                <TouchableOpacity
                  onPress={() => onRemoveProperty(property._id, property.name)}
                  style={tw`bg-red-500 px-4 py-2 rounded-md mb-2`}
                >
                  <Text style={tw`text-white text-sm font-medium`}>Remove Property</Text>
                </TouchableOpacity>
              )}
            </>
          )}
          
          {state === PropertyState.PENDING_VERIFICATION && (
            <Text style={tw`text-gray-400 text-sm italic`}>
              This property is pending verification. You'll be notified once it's approved.
            </Text>
          )}
        </View>
      </View>
    </View>
  );

  // EmptyState component for when there are no properties
  const EmptyState = ({
    message,
    showAddLink,
  }: {
    message: string;
    showAddLink?: boolean;
  }) => (
    <View style={tw`py-6 items-center`}>
      <Text style={tw`text-gray-400 mb-3 text-center`}>{message}</Text>
      {showAddLink && (
        <TouchableOpacity 
          onPress={handleAddProperty}
          style={tw`bg-[#ffe5b6] px-4 py-2 rounded-md`}
        >
          <Text style={tw`text-black font-medium`}>
            Add New Property
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-[#ffe5b6] mt-4`}>Loading Properties...</Text>
      </SafeAreaView>
    );
  }

  // Error state
  if (error) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center p-4`}>
        <Text style={tw`text-red-500 text-center mb-4 text-base`}>{error}</Text>
        <TouchableOpacity 
          style={tw`bg-[#ffe5b6] px-6 py-3 rounded-md`}
          onPress={fetchProperties}
        >
          <Text style={tw`text-black font-medium`}>Try Again</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Calculate totals for display
  const totalProperties = properties.notBooked.length + properties.booked.length + properties.pendingVerification.length;

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <ScrollView style={tw`flex-1`} showsVerticalScrollIndicator={false}>
        {/* Header with back button */}
        <View style={tw`p-5`}>
          <View style={tw`flex-row items-center justify-between mb-6`}>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
              <ChevronLeft size={24} color="#ffe5b6" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={handleAddProperty}
              style={tw`bg-[#ffe5b6] px-4 py-2 rounded-md flex-row items-center`}
            >
              <Plus size={16} color="#000" />
              <Text style={tw`text-black font-medium ml-1`}>Add Property</Text>
            </TouchableOpacity>
          </View>

          {/* Title and Stats */}
          <Text style={tw`text-2xl font-semibold text-[#ffe5b6] mb-2`}>Property Management</Text>
          <Text style={tw`text-gray-400 mb-6`}>
            {totalProperties} {totalProperties === 1 ? 'Property' : 'Properties'} Total
          </Text>

          

          {/* Not Booked Section */}
          <View style={tw`mb-8`}>
            <View style={tw`flex-row items-center justify-between mb-4`}>
              <Text style={tw`text-white text-lg font-medium`}>
                Available Properties ({properties.notBooked.length})
              </Text>
            </View>
            {properties.notBooked.length > 0 ? (
              properties.notBooked.map((property) => (
                <PropertyCard
                  key={property._id}
                  property={property}
                  state={PropertyState.NOT_BOOKED}
                  onViewBookingRequest={handleViewBookingRequest}
                  onEditProperty={handleEditProperty}
                  onRemoveProperty={handleRemoveProperty}
                />
              ))
            ) : (
              <EmptyState 
                message="You have no available properties at the moment" 
                showAddLink={totalProperties === 0}
              />
            )}
          </View>

          {/* Booked Section */}
          <View style={tw`mb-8`}>
            <View style={tw`flex-row items-center justify-between mb-4`}>
              <Text style={tw`text-white text-lg font-medium`}>
                Booked Properties ({properties.booked.length})
              </Text>
            </View>
            {properties.booked.length > 0 ? (
              properties.booked.map((property) => (
                <PropertyCard
                  key={property._id}
                  property={property}
                  state={PropertyState.BOOKED}
                  onViewBookingDetails={handleViewBookingDetails}
                />
              ))
            ) : (
              <EmptyState message="You have no booked properties currently" />
            )}
          </View>

          {/* Pending Verification Section */}
          <View style={tw`mb-8`}>
            <View style={tw`flex-row items-center justify-between mb-4`}>
              <Text style={tw`text-white text-lg font-medium`}>
                Pending Verification ({properties.pendingVerification.length})
              </Text>
            </View>
            {properties.pendingVerification.length > 0 ? (
              properties.pendingVerification.map((property) => (
                <PropertyCard
                  key={property._id}
                  property={property}
                  state={PropertyState.PENDING_VERIFICATION}
                />
              ))
            ) : (
              <EmptyState message="You have no properties pending verification" />
            )}
          </View>

          {/* Empty state for no properties at all */}
          {totalProperties === 0 && (
            <View style={tw`py-12 items-center`}>
              <Text style={tw`text-[#ffe5b6] text-lg font-medium mb-4 text-center`}>
                Welcome to Property Management!
              </Text>
              <Text style={tw`text-gray-400 mb-6 text-center px-4`}>
                Start by adding your first property to begin receiving bookings from students.
              </Text>
              <TouchableOpacity
                onPress={handleAddProperty}
                style={tw`bg-[#ffe5b6] px-6 py-3 rounded-md`}
              >
                <Text style={tw`text-black font-medium`}>Add Your First Property</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default PropertyManagement;
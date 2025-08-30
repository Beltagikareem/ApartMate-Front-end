import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  SafeAreaView, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  StatusBar,
  ActivityIndicator
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import tw from 'twrnc';
import { 
  ChevronLeft, 
  Star, 
  MapPin, 
  ChevronDown, 
  Check, 
  Wifi, 
  Tv, 
  Wind, 
  Loader,
  Car,
} from 'lucide-react-native';

const PropertyDetails = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [property, setProperty] = useState(null);
  const [error, setError] = useState(null);
  const { propertyId } = route.params;

  useEffect(() => {
    const fetchPropertyData = async () => {
      try {
        const response = await fetch(`https://apartmate.sitevendor.online/properties/${propertyId}`);
        if (!response.ok) throw new Error('Failed to fetch property');
        const data = await response.json();
        setProperty(data.property);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPropertyData();
  }, [propertyId]);

  const renderStars = (rating) => {
    if (!rating) return null;
    
    return Array(5).fill(0).map((_, i) => (
      <Star
        key={i}
        size={16}
        color="#ffe5b6"
        fill={i < Math.floor(rating) ? "#ffe5b6" : "none"}
      />
    ));
  };

  const getAmenityIcon = (amenity) => {
    const amenityMap = {
      'wifi': <Wifi size={20} color="#ffe5b6" />,
      'tv': <Tv size={20} color="#ffe5b6" />,
      'laundry': <Loader size={20} color="#ffe5b6" />,
      'ac': <Wind size={20} color="#ffe5b6" />,
      'parking': <Car size={20} color="#ffe5b6" />,
      'kitchen': <Text style={tw`text-[#ffe5b6] text-lg font-bold`}>🍳</Text>,
    };
    return amenityMap[amenity] || <Check size={20} color="#ffe5b6" />;
  };

  const parseAmenities = (amenitiesObj) => {
    return Object.keys(amenitiesObj).filter(amenity => amenitiesObj[amenity]);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#ffe5b6" />
        <Text style={tw`text-[#ffe5b6] mt-4`}>Loading property details...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center px-4`}>
        <Text style={tw`text-[#ffe5b6] text-lg text-center mb-4`}>{error}</Text>
        <TouchableOpacity 
          style={tw`bg-[#ffe5b6] px-4 py-2 rounded-full`}
          onPress={() => navigation.goBack()}
        >
          <Text style={tw`text-[#131313] font-medium`}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!property) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center px-4`}>
        <Text style={tw`text-[#ffe5b6] text-lg text-center mb-4`}>Property not found</Text>
        <TouchableOpacity 
          style={tw`bg-[#ffe5b6] px-4 py-2 rounded-full`}
          onPress={() => navigation.goBack()}
        >
          <Text style={tw`text-[#131313] font-medium`}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <StatusBar barStyle="light-content" />
      
      <TouchableOpacity 
        style={tw`absolute z-10 top-18 left-4 w-10 h-10 rounded-full bg-[#131313]/70 justify-center items-center`}
        onPress={() => navigation.goBack()}
      >
        <ChevronLeft size={24} color="#ffe5b6" />
      </TouchableOpacity>

      <ScrollView style={tw`flex-1`}>
        <View style={tw`relative`}>
          {property.propertyMedia?.length > 0 ? (
            <Image 
              source={{ uri: property.propertyMedia[0].url }}
              style={tw`w-full h-64`}
              resizeMode="cover"
            />
          ) : (
            <Image 
              source={require('../assets/property-placeholder.png')}
              style={tw`w-full h-64`}
              resizeMode="cover"
            />
          )}
        </View>

        <View style={tw`px-4 py-3`}>
          <Text style={tw`text-[#ffe5b6] text-2xl font-bold`}>{property.name}</Text>
         
        </View>

        <View style={tw`px-4 flex-row items-start mb-1`}>
          <MapPin size={18} color="#ffe5b6" style={tw`mt-1`} />
          <Text style={tw`text-[#f4f4f4] text-base ml-2`}>
            {property.address}, {property.city}, {property.area}
          </Text>
        </View>

        <View style={tw`px-4 mb-4`}>
          <Text style={tw`text-[#f4f4f4] text-sm`}>Property ID: {property.propertyId}</Text>
          <Text style={tw`text-[#f4f4f4] text-sm`}>
            Gender Preference: {property.genderPreference}
          </Text>
        </View>

        <View style={tw`px-4 mb-6`}>
          <Text style={tw`text-[#ffe5b6] text-lg font-bold mb-3`}>Pricing</Text>
          <View style={tw`bg-[#1a1a1a] rounded-xl p-4 mb-3`}>
            <View style={tw`flex-row justify-between mb-2`}>
              <Text style={tw`text-[#f4f4f4]`}>Monthly Rent</Text>
              <Text style={tw`text-[#ffe5b6]`}> EGP {(property.rentPerMonth)}</Text>
            </View>
            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-[#f4f4f4]`}>Daily Rent</Text>
              <Text style={tw`text-[#ffe5b6]`}> EGP {(property.rentPerDay)}</Text>
            </View>
          </View>
        </View>


        <View style={tw`px-4 mb-6`}>
          <Text style={tw`text-[#ffe5b6] text-lg font-bold mb-3`}>Amenities</Text>
          <View style={tw`bg-[#1a1a1a] rounded-xl p-4`}>
            <View style={tw`flex-row flex-wrap`}>
              {parseAmenities(property.amenities).map((amenity, index) => (
                <View key={index} style={tw`w-1/2 flex-row items-center mb-3`}>
                  {getAmenityIcon(amenity)}
                  <Text style={tw`text-[#f4f4f4] ml-2 capitalize`}>{amenity}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={tw`px-4 mb-6`}>
          <Text style={tw`text-[#ffe5b6] text-lg font-bold mb-3`}>Description</Text>
          <Text style={tw`text-[#f4f4f4] text-sm leading-5`}>
            {showFullDescription 
              ? property.description
              : `${property.description?.substring(0, 120)}...`}
          </Text>
          <TouchableOpacity 
            style={tw`flex-row items-center mt-2`}
            onPress={() => setShowFullDescription(!showFullDescription)}
          >
            <Text style={tw`text-[#ffe5b6] mr-1`}>
              View {showFullDescription ? 'less' : 'more'}
            </Text>
            <ChevronDown size={16} color="#ffe5b6" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={tw`mx-4 mb-8 bg-[#ffe5b6] py-3 rounded-xl items-center`}
          onPress={() => navigation.navigate('BookingSteps', { propertyId: property._id })}
        >
          <Text style={tw`text-[#131313] font-bold text-base`}>Book Now</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

export default PropertyDetails;
import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Image, 
  Text, 
  SafeAreaView, 
  TouchableOpacity, 
  ScrollView, 
  TextInput, 
  StatusBar, 
  Modal,
  ActivityIndicator
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import tw from 'twrnc';
import { ChevronLeft, Search, Filter, MapPin, ChevronDown, Check, X } from 'lucide-react-native';
import axios from 'axios';

const SearchProperty = () => {
  const navigation = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('Recommended');
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters state
  const [filters, setFilters] = useState({
    propertyType: '',
    bedrooms: '',
    bathrooms: '',
    amenities: [],
    genderPreference: ''
  });

  // Sort options mapping to backend fields
  const sortOptionsMap = {
    'Recommended': { sort: '-createdAt' },
    'Price: Low to High': { sort: 'rentPerMonth' },
    'Price: High to Low': { sort: '-rentPerMonth' },
    'Newest First': { sort: '-createdAt' }
  };

  const sortOptions = Object.keys(sortOptionsMap);

  // Fetch verified and available properties
  const fetchProperties = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      
      // Build params object, only including non-empty values
      const params = {};
      
      if (searchQuery.trim()) {
        params.city = searchQuery.trim();
      }
      if (filters.propertyType) {
        params.propertyType = filters.propertyType;
      }
      if (filters.bedrooms) {
        params.bedrooms = filters.bedrooms;
      }
      if (filters.bathrooms) {
        params.bathrooms = filters.bathrooms;
      }
      if (filters.genderPreference) {
        params.gender = filters.genderPreference;
      }
      if (filters.amenities.length > 0) {
        params.amenities = filters.amenities.join(',');
      }
      
      // Add sorting
      const sortConfig = sortOptionsMap[sortBy];
      if (sortConfig) {
        Object.assign(params, sortConfig);
      }

      console.log('Fetching properties with params:', params);

      const response = await axios.get('https://apartmate.sitevendor.online/properties/search/available', {
        params
      });

      if (response.data && response.data.properties) {
        setProperties(response.data.properties.map(property => ({
          ...property,
          amenities: property.amenities ? Object.entries(property.amenities)
            .filter(([_, value]) => value)
            .map(([key]) => key) : []
        })));
      } else {
        setProperties([]);
      }
    } catch (err) {
      setError('Failed to fetch properties. Please try again.');
      console.error('API Error:', err.response?.data || err.message);
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filters, sortBy]);

  // Initial load
  useEffect(() => {
    fetchProperties();
  }, []);

  // Debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery !== '') {
        fetchProperties();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, fetchProperties]);

  // Refetch when filters or sort changes
  useEffect(() => {
    fetchProperties();
  }, [filters, sortBy]);

  // Filter options
  const propertyTypes = [
    'Apartment', 'House', 'Room', 'Studio', 'Dormitory', 'Other'
  ];

  const bedroomOptions = ['1', '2', '3', '4+'];
  const bathroomOptions = ['1', '2', '3', '4+'];

  const amenityOptions = [
    { id: 'wifi', label: 'WiFi' },
    { id: 'ac', label: 'Air Conditioning' },
    { id: 'kitchen', label: 'Kitchen' },
    { id: 'laundry', label: 'Laundry' },
    { id: 'parking', label: 'Parking' },
    { id: 'elevator', label: 'Elevator' },
    { id: 'tv', label: 'TV' }
  ];

  const genderOptions = ['Male', 'Female', 'Any'];

  // Toggle amenity selection
  const toggleAmenity = (amenityId) => {
    setFilters(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenityId)
        ? prev.amenities.filter(id => id !== amenityId)
        : [...prev.amenities, amenityId]
    }));
  };

  // Apply filters
  const applyFilters = () => {
    setShowFilters(false);
    // fetchProperties will be called automatically due to useEffect
  };

  // Reset filters
  const resetFilters = () => {
    setFilters({
      propertyType: '',
      bedrooms: '',
      bathrooms: '',
      amenities: [],
      genderPreference: ''
    });
  };

  // Handle sort selection
  const handleSortSelection = (selectedSort) => {
    setSortBy(selectedSort);
    setShowSortDropdown(false);
  };

  // Navigate to PropertyDetails
  const navigateToPropertyDetails = (property) => {
    navigation.navigate('PropertyDetails', { 
      propertyId: property._id,
      propertyData: property
    });
  };

  // Handle search submission
  const handleSearchSubmit = () => {
    fetchProperties();
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <StatusBar barStyle="light-content" />
      <View style={tw`px-4 pt-4 flex-row items-center justify-between`}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#ffe5b6" />
        </TouchableOpacity>
        
        <View style={tw`flex-1 mx-2 flex-row items-center bg-[#1a1a1a] border border-[#ffe5b6]/20 rounded-full px-4 py-2`}>
          <TextInput
            style={tw`flex-1 text-[#f4f4f4] h-8`}
            placeholder="Search by city..."
            placeholderTextColor="#777"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={handleSearchSubmit}>
            <Search size={20} color="#ffe5b6" />
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity 
          style={tw`p-2`}
          onPress={() => setShowFilters(true)}
        >
          <Filter size={20} color="#ffe5b6" />
        </TouchableOpacity>
      </View>
      
      <ScrollView style={tw`flex-1 px-4`}>
        {loading ? (
          <View style={tw`py-12 items-center justify-center`}>
            <ActivityIndicator size="large" color="#ffe5b6" />
            <Text style={tw`text-[#f4f4f4] mt-2`}>Loading properties...</Text>
          </View>
        ) : error ? (
          <View style={tw`py-12 items-center justify-center`}>
            <Text style={tw`text-red-500 text-lg mb-2`}>{error}</Text>
            <TouchableOpacity
              style={tw`bg-[#ffe5b6] px-4 py-2 rounded-full mt-4`}
              onPress={fetchProperties}
            >
              <Text style={tw`text-[#131313] font-medium`}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={tw`flex-row justify-between items-center mt-4 mb-4`}>
              <Text style={tw`text-[#ffe5b6] font-bold text-lg`}>
                {properties.length} {properties.length === 1 ? 'Property' : 'Properties'} Found
              </Text>
              
              <TouchableOpacity 
                style={tw`border border-[#ffe5b6]/20 rounded-full px-4 py-2 flex-row items-center`}
                onPress={() => setShowSortDropdown(true)}
              >
                <Text style={tw`text-[#ffe5b6] mr-2 text-sm`}>Sort by: {sortBy}</Text>
                <ChevronDown size={14} color="#ffe5b6" />
              </TouchableOpacity>
            </View>

            {properties.length === 0 ? (
              <View style={tw`py-12 items-center justify-center`}>
                <Text style={tw`text-[#f4f4f4] text-lg mb-2`}>No properties found</Text>
                <Text style={tw`text-[#777] text-center`}>
                  Try adjusting your search criteria or filters
                </Text>
              </View>
            ) : (
              properties.map(property => (
                <TouchableOpacity 
                  key={property._id}
                  style={tw`bg-[#1a1a1a] rounded-xl border border-[#ffe5b6]/20 mb-4 overflow-hidden`}
                  onPress={() => navigateToPropertyDetails(property)}
                >
                  <View style={tw`flex-col`}>
                    {property.propertyMedia?.[0]?.url ? (
                      <Image 
                        source={{ uri: property.propertyMedia[0].url }}
                        style={tw`w-full h-48 rounded-t-xl`}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={tw`w-full h-48 bg-[#2a2a2a] rounded-t-xl items-center justify-center`}>
                        <Text style={tw`text-[#777]`}>No Image Available</Text>
                      </View>
                    )}
                    
                    <View style={tw`p-4`}>
                      <Text style={tw`text-[#ffe5b6] font-bold text-xl mb-3`}>{property.name}</Text>
                      
                      <View style={tw`mb-3`}>
                        <View style={tw`flex-row items-center mb-2`}>
                          <MapPin size={16} color="#ffe5b6" />
                          <Text style={tw`text-[#f4f4f4] text-sm ml-2 flex-shrink`}>
                            {property.address}, {property.city}
                          </Text>
                        </View>
                        
                        <Text style={tw`text-[#f4f4f4] text-sm mb-1`}>
                          Gender Preference: {property.genderPreference}
                        </Text>
                        {property.amenities && property.amenities.length > 0 && (
                          <Text style={tw`text-[#f4f4f4] text-sm mb-2`}>
                            Amenities: {property.amenities.join(', ')}
                          </Text>
                        )}
                      </View>
                      
                      <View style={tw`flex-row justify-between items-center mt-2`}>
                        <Text style={tw`text-[#ffe5b6] font-bold text-lg`}>
                          ${property.rentPerMonth}
                          <Text style={tw`text-[#f4f4f4] text-sm font-normal`}>/Month</Text>
                        </Text>
                        
                        <TouchableOpacity 
                          style={tw`bg-[#ffe5b6] px-4 py-2 rounded-full`}
                          onPress={() => navigateToPropertyDetails(property)}
                        >
                          <Text style={tw`text-[#131313] font-medium`}>View Details</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Sort Dropdown Modal */}
      <Modal
        visible={showSortDropdown}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSortDropdown(false)}
      >
        <TouchableOpacity 
          style={tw`flex-1 bg-black/50 justify-center items-center`}
          onPress={() => setShowSortDropdown(false)}
        >
          <View style={tw`bg-[#1a1a1a] border border-[#ffe5b6]/20 rounded-xl p-4 mx-8 w-80`}>
            <Text style={tw`text-[#ffe5b6] font-bold text-lg mb-4`}>Sort By</Text>
            {sortOptions.map(option => (
              <TouchableOpacity
                key={option}
                style={tw`py-3 flex-row justify-between items-center`}
                onPress={() => handleSortSelection(option)}
              >
                <Text style={tw`text-[#f4f4f4] text-base`}>{option}</Text>
                {sortBy === option && <Check size={20} color="#ffe5b6" />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Filters Modal */}
      <Modal
        visible={showFilters}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
          <View style={tw`flex-row justify-between items-center p-4 border-b border-[#ffe5b6]/20`}>
            <TouchableOpacity onPress={resetFilters}>
              <Text style={tw`text-[#ffe5b6] font-medium`}>Reset</Text>
            </TouchableOpacity>
            <Text style={tw`text-[#ffe5b6] font-bold text-lg`}>Filters</Text>
            <TouchableOpacity onPress={() => setShowFilters(false)}>
              <X size={24} color="#ffe5b6" />
            </TouchableOpacity>
          </View>

          <ScrollView style={tw`flex-1 p-4`}>
            {/* Property Type */}
            <View style={tw`mb-6`}>
              <Text style={tw`text-[#ffe5b6] font-bold text-lg mb-3`}>Property Type</Text>
              <View style={tw`flex-row flex-wrap`}>
                {propertyTypes.map(type => (
                  <TouchableOpacity
                    key={type}
                    style={tw`border border-[#ffe5b6]/20 rounded-full px-4 py-2 mr-2 mb-2 ${
                      filters.propertyType === type ? 'bg-[#ffe5b6]' : 'bg-transparent'
                    }`}
                    onPress={() => setFilters(prev => ({
                      ...prev,
                      propertyType: prev.propertyType === type ? '' : type
                    }))}
                  >
                    <Text style={tw`${
                      filters.propertyType === type ? 'text-[#131313]' : 'text-[#f4f4f4]'
                    } font-medium`}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Bedrooms */}
            <View style={tw`mb-6`}>
              <Text style={tw`text-[#ffe5b6] font-bold text-lg mb-3`}>Bedrooms</Text>
              <View style={tw`flex-row flex-wrap`}>
                {bedroomOptions.map(option => (
                  <TouchableOpacity
                    key={option}
                    style={tw`border border-[#ffe5b6]/20 rounded-full px-4 py-2 mr-2 mb-2 ${
                      filters.bedrooms === option ? 'bg-[#ffe5b6]' : 'bg-transparent'
                    }`}
                    onPress={() => setFilters(prev => ({
                      ...prev,
                      bedrooms: prev.bedrooms === option ? '' : option
                    }))}
                  >
                    <Text style={tw`${
                      filters.bedrooms === option ? 'text-[#131313]' : 'text-[#f4f4f4]'
                    } font-medium`}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Bathrooms */}
            <View style={tw`mb-6`}>
              <Text style={tw`text-[#ffe5b6] font-bold text-lg mb-3`}>Bathrooms</Text>
              <View style={tw`flex-row flex-wrap`}>
                {bathroomOptions.map(option => (
                  <TouchableOpacity
                    key={option}
                    style={tw`border border-[#ffe5b6]/20 rounded-full px-4 py-2 mr-2 mb-2 ${
                      filters.bathrooms === option ? 'bg-[#ffe5b6]' : 'bg-transparent'
                    }`}
                    onPress={() => setFilters(prev => ({
                      ...prev,
                      bathrooms: prev.bathrooms === option ? '' : option
                    }))}
                  >
                    <Text style={tw`${
                      filters.bathrooms === option ? 'text-[#131313]' : 'text-[#f4f4f4]'
                    } font-medium`}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Gender Preference */}
            <View style={tw`mb-6`}>
              <Text style={tw`text-[#ffe5b6] font-bold text-lg mb-3`}>Gender Preference</Text>
              <View style={tw`flex-row flex-wrap`}>
                {genderOptions.map(option => (
                  <TouchableOpacity
                    key={option}
                    style={tw`border border-[#ffe5b6]/20 rounded-full px-4 py-2 mr-2 mb-2 ${
                      filters.genderPreference === option ? 'bg-[#ffe5b6]' : 'bg-transparent'
                    }`}
                    onPress={() => setFilters(prev => ({
                      ...prev,
                      genderPreference: prev.genderPreference === option ? '' : option
                    }))}
                  >
                    <Text style={tw`${
                      filters.genderPreference === option ? 'text-[#131313]' : 'text-[#f4f4f4]'
                    } font-medium`}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Amenities */}
            <View style={tw`mb-6`}>
              <Text style={tw`text-[#ffe5b6] font-bold text-lg mb-3`}>Amenities</Text>
              <View style={tw`flex-row flex-wrap`}>
                {amenityOptions.map(amenity => (
                  <TouchableOpacity
                    key={amenity.id}
                    style={tw`border border-[#ffe5b6]/20 rounded-full px-4 py-2 mr-2 mb-2 ${
                      filters.amenities.includes(amenity.id) ? 'bg-[#ffe5b6]' : 'bg-transparent'
                    }`}
                    onPress={() => toggleAmenity(amenity.id)}
                  >
                    <Text style={tw`${
                      filters.amenities.includes(amenity.id) ? 'text-[#131313]' : 'text-[#f4f4f4]'
                    } font-medium`}>
                      {amenity.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={tw`p-4 border-t border-[#ffe5b6]/20`}>
            <TouchableOpacity
              style={tw`bg-[#ffe5b6] py-3 rounded-full`}
              onPress={applyFilters}
            >
              <Text style={tw`text-[#131313] font-bold text-center text-lg`}>
                Apply Filters ({properties.length})
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

export default SearchProperty;
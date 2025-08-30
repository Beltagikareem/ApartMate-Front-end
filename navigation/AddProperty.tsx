import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
  TextInput,
  ScrollView,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import tw from 'twrnc';
import { ChevronLeft, ChevronRight, ChevronDown, Check, Camera, File } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

type RootStackParamList = {
  Home: undefined;
  AddProperty: undefined;
};

type AddPropertyScreenNavigationProp = StackNavigationProp<RootStackParamList, 'AddProperty'>;

type Props = {
  navigation: AddPropertyScreenNavigationProp;
};

type Step = {
  id: string;
  label: string;
};

const API_BASE_URL = 'https://apartmate.sitevendor.online';

const AddProperty: React.FC<Props> = ({ navigation }) => {
  const steps: Step[] = [
    { id: 'basics', label: 'Basic Details' },
    { id: 'media', label: 'Media' },
    { id: 'docs', label: 'Verification' },
    { id: 'fees', label: 'Fees' },
    { id: 'other', label: 'Other' },
  ];

  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [propertyId, setPropertyId] = useState<string>('');
  const [authToken, setAuthToken] = useState<string>('');

  // Basic Details state
  const [basicDetails, setBasicDetails] = useState({
    name: '',
    description: '',
    address: '',
    city: 'Cairo',
    area: '6th of October City',
    bedrooms: '1',
    bathrooms: '1',
    propertyType: 'Apartment',
  });
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const propertyTypes = ['Apartment', 'House', 'Room', 'Studio', 'Dormitory', 'Other'];

  // Media state
  const [media, setMedia] = useState<{ uri: string; type: string; name: string }[]>([]);

  // Documents state
  const [documents, setDocuments] = useState<{ uri: string; type: string; name: string }[]>([]);

  // Fees state

  const [rentPerMonth, setRentPerMonth] = useState<string>('');
  const [rentPerDay, setRentPerDay] = useState<string>('');
  // Other Details state
  const [genderPreference, setGenderPreference] = useState<string>('');
  const [isGenderDropdownOpen, setIsGenderDropdownOpen] = useState<boolean>(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const genderOptions = ['Male', 'Female', 'Any'];
  const amenityOptions = [
    { id: 'wifi', label: 'WiFi' },
    { id: 'ac', label: 'Air Conditioning' },
    { id: 'kitchen', label: 'Kitchen' },
    { id: 'laundry', label: 'Laundry' },
    { id: 'parking', label: 'Parking' },
    { id: 'elevator', label: 'Elevator' },
    { id: 'tv', label: 'TV' },
  ];

  useEffect(() => {
    const loadToken = async () => {
      const token = await SecureStore.getItemAsync('verifyToken');
      console.log(token);
      if (token) setAuthToken(token);
    };
    loadToken();
    console.log(propertyId);
  }, []);

  const getAuthHeader = () => ({
    headers: { Authorization: `Bearer ${authToken}` },
  });

  const validateBasicDetails = () => {
    const requiredFields = ['name', 'description', 'address' , 'propertyType', 'area', 'city', 'bathrooms', 'bedrooms'];
    return requiredFields.every((field) =>
      Boolean(basicDetails[field as keyof typeof basicDetails]?.trim())
    );
  };

  const handleBasicDetailsChange = (field: string, value: string) => {
    setBasicDetails((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddMedia = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need access to your media to upload photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const isVideo = asset.type === 'video';
        const fileName = asset.uri.split('/').pop() || `media_${Date.now()}`;

        setMedia([
          ...media,
          {
            uri: asset.uri,
            type: isVideo ? 'video/mp4' : 'image/jpeg',
            name: fileName,
          },
        ]);
      }
    } catch (error) {
      console.error('Error picking media:', error);
      Alert.alert('Error', 'Failed to select media');
    }
  };

  const handleAddDocuments = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setDocuments([
          ...documents,
          {
            uri: asset.uri,
            type: asset.mimeType || 'application/pdf',
            name: asset.name,
          },
        ]);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to select document');
    }
  };

  
  const handleRentPerMonthChange = (value: string) => {
    setRentPerMonth(value);
    // No automatic calculation - rent per month is independent
  };
  
  const handleRentPerDayChange = (value: string) => {
    setRentPerDay(value);
    // No automatic calculation - rent per day is independent
  };

  const toggleAmenity = (amenityId: string): void => {
    setSelectedAmenities((prev) =>
      prev.includes(amenityId) ? prev.filter((id) => id !== amenityId) : [...prev, amenityId]
    );
  };

  const createProperty = async () => {
    const formData = {
      ...basicDetails,
      bedrooms: parseInt(basicDetails.bedrooms),
      bathrooms: parseInt(basicDetails.bathrooms),
      rentPerMonth: parseFloat(rentPerMonth) || 0,
      rentPerDay: parseFloat(rentPerDay) || 0,
      genderPreference: genderPreference || 'Any',
    
      amenities: JSON.stringify(
        Object.fromEntries(amenityOptions.map((a) => [a.id, selectedAmenities.includes(a.id)]))
      ),
    };

    console.log(`${API_BASE_URL}/properties`);

    await axios
      .post(`${API_BASE_URL}/properties`, formData, getAuthHeader())
      .then((response) => {
        console.log(response.data);
        setPropertyId(response.data.property._id);
      })
      .catch((err) => console.log(err));
  };

   const uploadMedia = async () => {
  const images = media.filter((m) => m.type.startsWith('image'));
  const videos = media.filter((m) => m.type.startsWith('video'));

  try {
    if (images.length > 0) {
      const formData = new FormData();
      images.forEach((item) => {
        formData.append('images', { // Changed from 'files' to 'images'
          uri: item.uri,
          name: item.name,
          type: item.type,
        } as any);
      });

      await axios.post(
        `${API_BASE_URL}/properties/media/${propertyId}?mediaType=image`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${authToken}`,
          },
        }
      );
    }

    if (videos.length > 0) {
      const formData = new FormData();
      videos.forEach((item) => {
        formData.append('videos', { // Changed from 'files' to 'videos'
          uri: item.uri,
          name: item.name,
          type: item.type,
        } as any);
      });

      await axios.post(
        `${API_BASE_URL}/properties/media/${propertyId}?mediaType=video`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${authToken}`,
          },
        }
      );
    }
  } catch (error) {
    console.error('Media upload error:', error);
    throw error;
  }
};

  const uploadDocuments = async () => {
  try {
    if (documents.length === 0) {
      Alert.alert('Error', 'Please select at least one document to upload');
      return;
    }
        
    const formData = new FormData();
    documents.forEach((doc) => {
      formData.append('documents', {
        uri: doc.uri,
        name: doc.name,
        type: doc.type,
      } as any);
    });

    console.log(`${API_BASE_URL}/properties/documents/${propertyId}`);
    
    const response = await axios.post(
      `${API_BASE_URL}/properties/documents/${propertyId}`, 
      formData, 
      {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${authToken}`,
        },
      }
    );
    
    // Handle successful response
    if (response.status === 200) {
      setDocuments([]); // Clear documents after successful upload
      showVerificationAlert();
      return response.data;
    }
  } catch (error) {
    console.error('Document upload error:', error);
    Alert.alert(
      'Upload Failed', 
      error.response?.data?.message || 'Failed to upload documents'
    );
    throw error;
  } finally {
  }
};

  
  const handleNextStep = async () => {
    if (currentStepIndex === 0 && !validateBasicDetails() || !rentPerMonth || !rentPerDay || !genderPreference) {
      Alert.alert(
        'Validation Error',
        'Please fill all required fields'
      );
      return;
    }

    try {
      setLoading(true);

      switch (currentStepIndex) {
        case 0:
          await createProperty();
          break;
        case 1:
          await uploadMedia();
          break;
        case 2:
          await uploadDocuments();
          break;
    
      }

      if (currentStepIndex === steps.length - 1) {
        showVerificationAlert();
      } else {
        setCurrentStepIndex((prev) => prev + 1);
      }
    } catch (error) {
      console.error('API Error:', error);
      Alert.alert('Error', 'Operation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePreviousStep = () => {
    if (currentStepIndex > 0) setCurrentStepIndex((prev) => prev - 1);
    else navigation.goBack();
  };

  const showVerificationAlert = () => {
    Alert.alert(
      'Verification In Process',
      "Your property details are being verified. We'll contact you shortly to complete the process.",
      [{ text: 'OK', onPress: () => navigation.navigate('Home') }]
    );
  };

  const renderStepContent = () => {
    switch (currentStepIndex) {
      case 0:
        return renderBasicDetailsStep();
      case 1:
        return renderMediaStep();
      case 2:
        return renderDocumentsStep();
      default:
        return null;
    }
  };

  const renderBasicDetailsStep = () => (
    <>
      <View style={tw`px-5 mb-8`}>
        <Text style={tw`text-[#e6c587] text-3xl font-bold text-center`}>Property Details</Text>
      </View>
  
      <View style={tw`px-5`}>
        {/* Name Field */}
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>Name</Text>
          <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
            <TextInput
              placeholder="Property Name"
              placeholderTextColor="#555555"
              value={basicDetails.name}
              onChangeText={(text) => handleBasicDetailsChange('name', text)}
              style={tw`py-3 px-4 text-white`}
            />
          </View>
        </View>
  
        {/* Property Type Field */}
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>Property Type</Text>
          <TouchableOpacity
            style={tw`border border-[#333333] rounded-md flex-row justify-between items-center py-3 px-4`}
            onPress={() => setShowTypeDropdown(true)}>
            <Text style={tw`text-white`}>{basicDetails.propertyType}</Text>
            <ChevronDown size={20} color="#e6c587" />
          </TouchableOpacity>
        </View>
  
        {/* Bedrooms Field */}
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>Bedrooms</Text>
          <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
            <TextInput
              placeholder="Number of Bedrooms"
              placeholderTextColor="#555555"
              value={basicDetails.bedrooms}
              onChangeText={(text) => handleBasicDetailsChange('bedrooms', text)}
              style={tw`py-3 px-4 text-white`}
              keyboardType="numeric"
            />
          </View>
        </View>
  
        {/* Bathrooms Field */}
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>Bathrooms</Text>
          <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
            <TextInput
              placeholder="Number of Bathrooms"
              placeholderTextColor="#555555"
              value={basicDetails.bathrooms}
              onChangeText={(text) => handleBasicDetailsChange('bathrooms', text)}
              style={tw`py-3 px-4 text-white`}
              keyboardType="numeric"
            />
          </View>
        </View>
  
        {/* Description Field */}
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>Description</Text>
          <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
            <TextInput
              placeholder="Property Description"
              placeholderTextColor="#555555"
              value={basicDetails.description}
              onChangeText={(text) => handleBasicDetailsChange('description', text)}
              style={tw`py-3 px-4 text-white h-32`}
              multiline={true}
              textAlignVertical="top"
            />
          </View>
        </View>
  
        {/* Address Field */}
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>Address</Text>
          <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
            <TextInput
              placeholder="Full Address"
              placeholderTextColor="#555555"
              value={basicDetails.address}
              onChangeText={(text) => handleBasicDetailsChange('address', text)}
              style={tw`py-3 px-4 text-white`}
            />
          </View>
        </View>
  
        {/* City Field */}
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>City</Text>
          <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
            <TextInput
              value={basicDetails.city}
              onChangeText={(text) => handleBasicDetailsChange('city', text)}
              style={tw`py-3 px-4 text-white`}
            />
          </View>
        </View>
  
        {/* Area Field */}
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>Area</Text>
          <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
            <TextInput
              value={basicDetails.area}
              onChangeText={(text) => handleBasicDetailsChange('area', text)}
              style={tw`py-3 px-4 text-white`}
            />
          </View>
        </View>
      </View>
  
      {/* Property Type Dropdown Modal */}
      <Modal
        visible={showTypeDropdown}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowTypeDropdown(false)}>
        <TouchableOpacity
          style={tw`flex-1 bg-black bg-opacity-50`}
          activeOpacity={1}
          onPress={() => setShowTypeDropdown(false)}>
          <View style={tw`mx-5 mt-40 bg-[#1c1c1c] rounded-lg overflow-hidden`}>
            <View style={tw`px-5 py-3 border-b border-[#333333]`}>
              <Text style={tw`text-[#e6c587] text-lg font-bold`}>Select Property Type</Text>
            </View>
            <ScrollView style={tw`max-h-80`}>
              {propertyTypes.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={tw`py-3 px-5 border-b border-[#333333] ${basicDetails.propertyType === type ? 'bg-[#333333]' : ''}`}
                  onPress={() => {
                    handleBasicDetailsChange('propertyType', type);
                    setShowTypeDropdown(false);
                  }}>
                  <Text
                    style={tw`text-white ${basicDetails.propertyType === type ? 'font-bold' : ''}`}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
  
      <View style={tw`px-5`}>
  
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>Rent Per Month</Text>
          <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
            <TextInput
              placeholder="Monthly Rent"
              value={rentPerMonth}
              onChangeText={handleRentPerMonthChange}
              style={tw`py-3 px-4 text-white`}
              placeholderTextColor="#555555"
              keyboardType="numeric"
            />
          </View>
        </View>
  
        <View style={tw`mb-4`}>
          <Text style={tw`text-white mb-2`}>Rent Per Day</Text>
          <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
            <TextInput
              placeholder="Daily Rent"
              value={rentPerDay}
              onChangeText={handleRentPerDayChange}
              style={tw`py-3 px-4 text-white`}
              placeholderTextColor="#555555"
              keyboardType="numeric"
            />
          </View>
        </View>
      </View>
  
      <View style={tw`px-5`}>
        <View style={tw`mb-6`}>
          <Text style={tw`text-white mb-2`}>Gender Preference</Text>
          <TouchableOpacity
            style={tw`border border-[#333333] rounded-md py-3 px-4 flex-row justify-between items-center`}
            onPress={() => setIsGenderDropdownOpen(!isGenderDropdownOpen)}>
            <Text style={tw`${genderPreference ? 'text-white' : 'text-[#555555]'}`}>
              {genderPreference || 'Select Gender Preference'}
            </Text>
            <ChevronDown size={20} color="#e6c587" />
          </TouchableOpacity>
  
          {isGenderDropdownOpen && (
            <View
              style={tw`absolute top-[76px] left-0 right-0 border border-[#333333] bg-[#1a1a1a] rounded-md overflow-hidden z-10 mt-1`}>
              {genderOptions.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={tw`py-3 px-4 border-b border-[#333333]`}
                  onPress={() => {
                    setGenderPreference(option);
                    setIsGenderDropdownOpen(false);
                  }}>
                  <Text style={tw`text-white`}>{option}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
  
        <View style={tw`mb-12`}>
          <Text style={tw`text-white mb-2`}>Amenities</Text>
          <View style={tw`border border-[#333333] rounded-md p-3`}>
            {amenityOptions.map((amenity) => (
              <TouchableOpacity
                key={amenity.id}
                style={tw`flex-row items-center mb-2`}
                onPress={() => toggleAmenity(amenity.id)}>
                <View
                  style={tw`w-6 h-6 rounded items-center justify-center mr-3 ${selectedAmenities.includes(amenity.id) ? 'bg-[#e6c587]' : 'border border-[#555555]'}`}>
                  {selectedAmenities.includes(amenity.id) && <Check size={16} color="#000" />}
                </View>
                <Text style={tw`text-white`}>{amenity.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </>
  );

  const renderMediaStep = () => (
    <>
      <View style={tw`px-5 mb-8`}>
        <Text style={tw`text-[#e6c587] text-3xl font-bold text-center`}>Property Media</Text>
      </View>

      <View style={tw`px-5 mb-8`}>
        <TouchableOpacity
          style={tw`border border-[#e6c587] rounded-md py-3 px-4 flex-row justify-center items-center`}
          onPress={handleAddMedia}>
          <Camera size={20} color="#e6c587" style={tw`mr-2`} />
          <Text style={tw`text-[#e6c587] text-center font-medium text-lg`}>Add Media</Text>
        </TouchableOpacity>
      </View>

      <View style={tw`px-5 flex-1 mb-4`}>
        {media.length === 0 ? (
          <View style={tw`flex-1 justify-center items-center py-10`}>
            <Text style={tw`text-gray-500 text-center`}>No media added yet</Text>
          </View>
        ) : (
          <View style={tw`flex-row flex-wrap`}>
            {media.map((item, index) => (
              <View key={index} style={tw`w-1/3 p-1`}>
                <View style={tw`bg-[#282828] rounded-md p-2 h-24 justify-center items-center`}>
                  <Text style={tw`text-white text-xs text-center`} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <TouchableOpacity
                    style={tw`absolute -top-2 -right-2 bg-red-500 rounded-full w-5 h-5 items-center justify-center`}
                    onPress={() => setMedia(media.filter((_, i) => i !== index))}>
                    <Text style={tw`text-white text-xs`}>✕</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </>
  );

  const renderDocumentsStep = () => (
    <>
      <View style={tw`px-5 mb-8`}>
        <Text style={tw`text-[#e6c587] text-3xl font-bold text-center`}>
          Verification Documents
        </Text>
      </View>

      <View style={tw`px-5 mb-8`}>
        <TouchableOpacity
          style={tw`border border-[#e6c587] rounded-md py-3 px-4 flex-row justify-center items-center`}
          onPress={handleAddDocuments}>
          <File size={20} color="#e6c587" style={tw`mr-2`} />
          <Text style={tw`text-[#e6c587] text-center font-medium text-lg`}>Add Documents</Text>
        </TouchableOpacity>
      </View>

      <View style={tw`px-5 flex-1 mb-4`}>
        {documents.length === 0 ? (
          <View style={tw`flex-1 justify-center items-center py-10`}>
            <Text style={tw`text-gray-500 text-center`}>No documents added yet</Text>
          </View>
        ) : (
          <View>
            {documents.map((doc, index) => (
              <View key={index} style={tw`mb-2 bg-[#282828] rounded-md p-3 flex-row items-center`}>
                <File size={20} color="#e6c587" style={tw`mr-2`} />
                <Text style={tw`text-white flex-1`} numberOfLines={1}>
                  {doc.name}
                </Text>
                <TouchableOpacity
                  style={tw`ml-2`}
                  onPress={() => setDocuments(documents.filter((_, i) => i !== index))}>
                  <Text style={tw`text-red-500`}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>
    </>
  );

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={tw`flex-1`} contentContainerStyle={tw`pb-20`}>
        <View style={tw`px-5 py-4`}>
          <TouchableOpacity onPress={handlePreviousStep}>
            <ChevronLeft size={28} color="#ffe5b6" />
          </TouchableOpacity>
        </View>

        {renderStepContent()}
      </ScrollView>

      {loading && (
        <View style={tw`absolute inset-0 bg-black/50 justify-center items-center`}>
          <ActivityIndicator size="large" color="#e6c587" />
        </View>
      )}

      <View
        style={tw`absolute bottom-0 w-full py-5 px-5 bg-[#131313] border-t border-[#222] flex-row justify-between items-center`}>
        <View style={tw`flex-row gap-2`}>
          {steps.map((_, i) => (
            <View
              key={i}
              style={tw`h-2 w-2 rounded-full ${i === currentStepIndex ? 'bg-[#e6c587]' : 'bg-gray-600'}`}
            />
          ))}
        </View>
        <TouchableOpacity
          style={tw`w-12 h-12 rounded-full bg-[#e6c587] items-center justify-center`}
          onPress={handleNextStep}>
          <ChevronRight size={22} color="#000" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default AddProperty;

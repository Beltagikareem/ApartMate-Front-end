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
  Image
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import tw from 'twrnc';
import { ChevronLeft, ChevronDown, Check, X, Plus, FileText, Image as ImageIcon } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

type RootStackParamList = {
  Home: undefined;
  PropertyManagement: undefined;
  PropertyDetails: { propertyId: string };
  EditProperty: { propertyId: string };
};

type EditPropertyScreenNavigationProp = StackNavigationProp<RootStackParamList, 'EditProperty'>;
type EditPropertyScreenRouteProp = RouteProp<RootStackParamList, 'EditProperty'>;

type Props = {
  navigation: EditPropertyScreenNavigationProp;
  route: EditPropertyScreenRouteProp;
};

interface PropertyData {
  name: string;
  description: string;
  propertyType: string;
  bedrooms: string;
  bathrooms: string;
  address: string;
  city: string;
  area: string;
  genderPreference: string;
  amenities: string[];
  rentPerMonth: string;
  rentPerDay: string;
  fees: string[];
  media: MediaItem[];
  verificationDocuments: DocumentItem[];
}

interface MediaItem {
  id: string;
  uri: string;
  type: string;
}

interface DocumentItem {
  id: string;
  name: string;
  uri: string;
  type: string;
}

const EditProperty: React.FC<Props> = ({ navigation, route }) => {
  const { propertyId } = route.params;
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<PropertyData>({
    name: '',
    description: '',
    propertyType: 'Apartment',
    bedrooms: '1',
    bathrooms: '1',
    address: '',
    city: 'Cairo',
    area: '6th of October City',
    genderPreference: 'Any',
    amenities: [],
    rentPerMonth: '',
    rentPerDay: '',
    fees: [],
    media: [],
    verificationDocuments: []
  });

  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [showGenderDropdown, setShowGenderDropdown] = useState(false);

  const propertyTypes = [
    'Apartment', 'House', 'Room', 'Studio', 'Dormitory', 'Other'
  ];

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

  const feeOptions = [
    { id: 'electricity', label: 'Electricity' },
    { id: 'water', label: 'Water' },
    { id: 'internet', label: 'Internet' },
    { id: 'maintenance', label: 'Maintenance' },
    { id: 'cleaning', label: 'Cleaning' }
  ];

  useEffect(() => {
    fetchPropertyData();
  }, [propertyId]);

  const fetchPropertyData = async () => {
    setIsLoading(true);
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        setError('Not authenticated');
        setIsLoading(false);
        return;
      }

      const response = await fetch(`https://apartmate.sitevendor.online/properties/${propertyId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch property');

      const data = await response.json();
      
      // Transform backend data to frontend format
      const transformedData = {
        name: data.property.name,
        description: data.property.description,
        propertyType: data.property.propertyType,
        bedrooms: data.property.bedrooms.toString(),
        bathrooms: data.property.bathrooms.toString(),
        address: data.property.address,
        city: data.property.city,
        area: data.property.area,
        genderPreference: data.property.genderPreference,
        amenities: Object.keys(data.property.amenities).filter(key => data.property.amenities[key]),
        rentPerMonth: data.property.rentPerMonth.toString(),
        rentPerDay: data.property.rentPerDay.toString(),
        fees: Object.keys(data.property.extraFees).filter(key => data.property.extraFees[key] > 0),
        media: data.property.propertyMedia.map((media: any) => ({
          id: media._id,
          uri: media.url,
          type: media.type,
        })),
        verificationDocuments: data.property.verificationDocuments.map((doc: any) => ({
          id: doc._id,
          name: doc.name,
          uri: doc.url,
          type: doc.type,
        })),
      };

      setFormData(transformedData);
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching property data:', error);
      setError('Failed to load property data. Please try again.');
      setIsLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prevData => ({
      ...prevData,
      [field]: value
    }));
  };

  const toggleAmenity = (amenityId: string): void => {
    setFormData(prevData => ({
      ...prevData,
      amenities: prevData.amenities.includes(amenityId)
        ? prevData.amenities.filter(id => id !== amenityId)
        : [...prevData.amenities, amenityId]
    }));
  };

  const toggleFee = (feeId: string): void => {
    setFormData(prevData => ({
      ...prevData,
      fees: prevData.fees.includes(feeId)
        ? prevData.fees.filter(id => id !== feeId)
        : [...prevData.fees, feeId]
    }));
  };

  const calculateRent = (type: 'day' | 'month', value: string) => {
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return;

    if (type === 'month') {
      handleChange('rentPerMonth', value);
      handleChange('rentPerDay', (numValue / 30).toFixed(2));
    } else {
      handleChange('rentPerDay', value);
      handleChange('rentPerMonth', (numValue * 30).toFixed(2));
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const newMedia = {
        id: Date.now().toString(),
        uri: result.assets[0].uri,
        type: 'image'
      };
      
      setFormData(prevData => ({
        ...prevData,
        media: [...prevData.media, newMedia]
      }));
    }
  };

  const removeMedia = (id: string) => {
    setFormData(prevData => ({
      ...prevData,
      media: prevData.media.filter(item => item.id !== id)
    }));
  };

  const pickDocument = async () => {
    Alert.alert(
      "Verification Required",
      "Modifying verification documents will require your property to be re-verified before it can be listed again. Do you want to continue?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Continue", onPress: async () => {
          const result = await DocumentPicker.getDocumentAsync({
            type: ["application/pdf", "image/*"]
          });
          
          if (result.canceled === false) {
            const newDocument = {
              id: Date.now().toString(),
              name: result.assets[0].name,
              uri: result.assets[0].uri,
              type: result.assets[0].mimeType?.includes('pdf') ? 'pdf' : 'image'
            };
            
            setFormData(prevData => ({
              ...prevData,
              verificationDocuments: [...prevData.verificationDocuments, newDocument]
            }));
          }
        }}
      ]
    );
  };

  const removeDocument = (id: string) => {
    Alert.alert(
      "Verification Required",
      "Modifying verification documents will require your property to be re-verified before it can be listed again. Do you want to continue?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Continue", onPress: () => {
          setFormData(prevData => ({
            ...prevData,
            verificationDocuments: prevData.verificationDocuments.filter(item => item.id !== id)
          }));
        }}
      ]
    );
  };

  const handleSaveChanges = async () => {
    try {
      const token = await SecureStore.getItemAsync('verifyToken');
      if (!token) {
        Alert.alert('Error', 'Authentication required');
        return;
      }

      // Transform data for backend
      const amenitiesObject = amenityOptions.reduce((acc, amenity) => {
        acc[amenity.id] = formData.amenities.includes(amenity.id);
        return acc;
      }, {} as Record<string, boolean>);

      const extraFeesObject = feeOptions.reduce((acc, fee) => {
        acc[fee.id] = formData.fees.includes(fee.id) ? 0 : 0;
        return acc;
      }, {} as Record<string, number>);

      const requestBody = {
        name: formData.name,
        description: formData.description,
        propertyType: formData.propertyType,
        address: formData.address,
        city: formData.city,
        area: formData.area,
        rentPerMonth: Number(formData.rentPerMonth),
        rentPerDay: Number(formData.rentPerDay),
        genderPreference: formData.genderPreference,
        bedrooms: Number(formData.bedrooms),
        bathrooms: Number(formData.bathrooms),
        amenities: JSON.stringify(amenitiesObject),
        extraFees: JSON.stringify(extraFeesObject),
      };

      const response = await fetch(`https://apartmate.sitevendor.online/properties/${propertyId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) throw new Error('Update failed');

      // Handle media uploads
      const newMedia = formData.media.filter(media => media.uri.startsWith('file://'));
      for (const media of newMedia) {
        const formData = new FormData();
        formData.append('files', {
          uri: media.uri,
          name: 'image.jpg',
          type: 'image/jpeg',
        } as any);

        await fetch(`https://apartmate.sitevendor.online/properties/media/${propertyId}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });
      }

      // Handle document uploads
      const newDocs = formData.verificationDocuments.filter(doc => doc.uri.startsWith('file://'));
      for (const doc of newDocs) {
        const formData = new FormData();
        formData.append('files', {
          uri: doc.uri,
          name: doc.name,
          type: doc.type === 'pdf' ? 'application/pdf' : 'image/*',
        } as any);

        await fetch(`https://apartmate.sitevendor.online/properties/documents/${propertyId}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });
      }

      Alert.alert(
        "Success",
        "Your property has been updated successfully!",
        [{ text: "OK", onPress: () => navigation.navigate('PropertyManagement') }]
      );
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Error', 'Failed to save changes. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center`}>
        <ActivityIndicator size="large" color="#e6c587" />
        <Text style={tw`text-[#e6c587] mt-4`}>Loading Property Data...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={tw`flex-1 bg-[#131313] justify-center items-center p-4`}>
        <Text style={tw`text-red-500 text-center mb-4`}>{error}</Text>
        <TouchableOpacity 
          style={tw`bg-[#e6c587] px-6 py-3 rounded-md`}
          onPress={fetchPropertyData}
        >
          <Text style={tw`text-black font-medium`}>Try Again</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={tw`flex-1`} contentContainerStyle={tw`pb-20`}>
        {/* Header with back button */}
        <View style={tw`px-5 py-4`}>
          <TouchableOpacity 
            style={tw`w-8 h-8 justify-center`}
            onPress={() => navigation.navigate('PropertyManagement')}
          >
            <ChevronLeft size={28} color="#e6c587" />
          </TouchableOpacity>
        </View>

        {/* Page Title */}
        <View style={tw`px-5 mb-8`}>
          <Text style={tw`text-[#e6c587] text-3xl font-bold text-center`}>
            Edit Property
          </Text>
        </View>

        {/* Form Fields */}
        <View style={tw`px-5`}>
          {/* BASIC DETAILS SECTION */}
          <View style={tw`mb-6`}>
            <Text style={tw`text-[#e6c587] text-xl font-semibold mb-4`}>Basic Details</Text>
            
            {/* Name Field */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-white mb-2`}>Name</Text>
              <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
                <TextInput
                  placeholder="Please Enter Your Property's Name"
                  placeholderTextColor="#555555"
                  value={formData.name}
                  onChangeText={(text) => handleChange('name', text)}
                  style={tw`py-3 px-4 text-white`}
                />
              </View>
            </View>

            {/* Property Type Field */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-white mb-2`}>Property Type</Text>
              <TouchableOpacity 
                style={tw`border border-[#333333] rounded-md flex-row justify-between items-center py-3 px-4`}
                onPress={() => setShowTypeDropdown(true)}
              >
                <Text style={tw`text-white`}>{formData.propertyType}</Text>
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
                  value={formData.bedrooms}
                  onChangeText={(text) => handleChange('bedrooms', text)}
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
                  value={formData.bathrooms}
                  onChangeText={(text) => handleChange('bathrooms', text)}
                  style={tw`py-3 px-4 text-white`}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Description Field - Multiline */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-white mb-2`}>Description</Text>
              <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
                <TextInput
                  placeholder="Please Enter Your Property's Description"
                  placeholderTextColor="#555555"
                  value={formData.description}
                  onChangeText={(text) => handleChange('description', text)}
                  style={tw`py-3 px-4 text-white h-24`}
                  multiline={true}
                  textAlignVertical="top"
                />
              </View>
            </View>
          </View>

          {/* MEDIA SECTION */}
          <View style={tw`mb-6`}>
            <Text style={tw`text-[#e6c587] text-xl font-semibold mb-4`}>Media</Text>
            
            {/* Property Images */}
            <View style={tw`mb-4`}>
              <View style={tw`flex-row justify-between items-center mb-2`}>
                <Text style={tw`text-white`}>Property Images</Text>
                <TouchableOpacity 
                  style={tw`flex-row items-center bg-[#333333] px-3 py-1 rounded-md`}
                  onPress={pickImage}
                >
                  <Plus size={16} color="#e6c587" />
                  <Text style={tw`text-[#e6c587] ml-1`}>Add Image</Text>
                </TouchableOpacity>
              </View>
              
              {formData.media.length > 0 ? (
                <View style={tw`flex-row flex-wrap`}>
                  {formData.media.map(item => (
                    <View key={item.id} style={tw`w-1/3 p-1 relative`}>
                      <Image
                        source={{ uri: item.uri }}
                        style={tw`h-24 rounded-md`}
                        resizeMode="cover"
                      />
                      <TouchableOpacity
                        style={tw`absolute top-2 right-2 bg-black bg-opacity-50 rounded-full p-1`}
                        onPress={() => removeMedia(item.id)}
                      >
                        <X size={16} color="#e6c587" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={tw`border border-[#333333] rounded-md py-8 items-center justify-center`}>
                  <ImageIcon size={40} color="#555555" />
                  <Text style={tw`text-[#555555] mt-2`}>No images added yet</Text>
                </View>
              )}
            </View>
          </View>

          {/* VERIFICATION DOCUMENTS SECTION */}
          <View style={tw`mb-6`}>
            <Text style={tw`text-[#e6c587] text-xl font-semibold mb-4`}>Verification Documents</Text>
            
            {/* Documents */}
            <View style={tw`mb-4`}>
              <View style={tw`flex-row justify-between items-center mb-2`}>
                <Text style={tw`text-white`}>Documents</Text>
                <TouchableOpacity 
                  style={tw`flex-row items-center bg-[#333333] px-3 py-1 rounded-md`}
                  onPress={pickDocument}
                >
                  <Plus size={16} color="#e6c587" />
                  <Text style={tw`text-[#e6c587] ml-1`}>Add Document</Text>
                </TouchableOpacity>
              </View>
              
              {formData.verificationDocuments.length > 0 ? (
                <View style={tw`border border-[#333333] rounded-md`}>
                  {formData.verificationDocuments.map(doc => (
                    <View 
                      key={doc.id} 
                      style={tw`flex-row justify-between items-center p-3 border-b border-[#333333]`}
                    >
                      <View style={tw`flex-row items-center flex-1`}>
                        <FileText size={24} color="#e6c587" />
                        <Text style={tw`text-white ml-3 flex-1`} numberOfLines={1}>
                          {doc.name}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={tw`ml-2`}
                        onPress={() => removeDocument(doc.id)}
                      >
                        <X size={20} color="#e6c587" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={tw`border border-[#333333] rounded-md py-8 items-center justify-center`}>
                  <FileText size={40} color="#555555" />
                  <Text style={tw`text-[#555555] mt-2`}>No documents added yet</Text>
                </View>
              )}
              <Text style={tw`text-[#999999] text-xs mt-2`}>
                Note: Modifying verification documents will require re-verification of your property.
              </Text>
            </View>
          </View>

          {/* LOCATION SECTION */}
          <View style={tw`mb-6`}>
            <Text style={tw`text-[#e6c587] text-xl font-semibold mb-4`}>Location</Text>
            
            {/* Address Field */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-white mb-2`}>Address</Text>
              <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
                <TextInput
                  placeholder="Please Enter Full Address"
                  placeholderTextColor="#555555"
                  value={formData.address}
                  onChangeText={(text) => handleChange('address', text)}
                  style={tw`py-3 px-4 text-white`}
                />
              </View>
            </View>

            {/* City Field */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-white mb-2`}>City</Text>
              <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
                <TextInput
                  value={formData.city}
                  onChangeText={(text) => handleChange('city', text)}
                  style={tw`py-3 px-4 text-white`}
                />
              </View>
            </View>

            {/* Area Field */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-white mb-2`}>Area</Text>
              <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
                <TextInput
                  value={formData.area}
                  onChangeText={(text) => handleChange('area', text)}
                  style={tw`py-3 px-4 text-white`}
                />
              </View>
            </View>
          </View>

          {/* FEES SECTION */}
          <View style={tw`mb-6`}>
            <Text style={tw`text-[#e6c587] text-xl font-semibold mb-4`}>Fees</Text>
            
            <View style={tw`mb-4`}>
  <Text style={tw`text-white mb-2`}>Rent Per Month</Text>
  <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
    <TextInput
      placeholder="Monthly Rent"
      value={formData.rentPerMonth}
      onChangeText={(text) => handleChange('rentPerMonth', text)}
      style={tw`py-3 px-4 text-white`}
      placeholderTextColor="#555555"
      keyboardType="numeric"
    />
  </View>
</View>

{/* Rent Per Day Field */}
<View style={tw`mb-4`}>
  <Text style={tw`text-white mb-2`}>Rent Per Day</Text>
  <View style={tw`border border-[#333333] rounded-md overflow-hidden`}>
    <TextInput
      placeholder="Daily Rent"
      value={formData.rentPerDay}
      onChangeText={(text) => handleChange('rentPerDay', text)}
      style={tw`py-3 px-4 text-white`}
      placeholderTextColor="#555555"
      keyboardType="numeric"
    />
  </View>
</View>
           
          </View>

          {/* OTHER DETAILS SECTION */}
          <View style={tw`mb-6`}>
            <Text style={tw`text-[#e6c587] text-xl font-semibold mb-4`}>Other Details</Text>
            
            {/* Gender Preferences Field as Dropdown */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-white mb-2`}>Student Gender Preferences</Text>
              <TouchableOpacity 
                style={tw`border border-[#333333] rounded-md py-3 px-4 flex-row justify-between items-center`}
                onPress={() => setShowGenderDropdown(true)}
              >
                <Text style={tw`text-white`}>{formData.genderPreference}</Text>
                <ChevronDown size={20} color="#e6c587" />
              </TouchableOpacity>
            </View>

            {/* Amenities Field as Checkboxes */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-white mb-2`}>Amenities</Text>
              <View style={tw`border border-[#333333] rounded-md p-3`}>
                {amenityOptions.map(amenity => (
                  <TouchableOpacity 
                    key={amenity.id} 
                    style={tw`flex-row items-center mb-2`}
                    onPress={() => toggleAmenity(amenity.id)}
                  >
                    <View style={tw`w-6 h-6 rounded items-center justify-center mr-3 ${
                      formData.amenities.includes(amenity.id) 
                        ? 'bg-[#e6c587]' 
                        : 'border border-[#555555]'
                    }`}>
                      {formData.amenities.includes(amenity.id) && 
                        <Check size={16} color="#000" />
                      }
                    </View>
                    <Text style={tw`text-white`}>{amenity.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity 
            style={tw`bg-[#e6c587] py-3 px-4 rounded-md mb-10`}
            onPress={handleSaveChanges}
          >
            <Text style={tw`text-black text-center font-bold text-lg`}>
              Save Changes
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Property Type Dropdown Modal */}
      <Modal
        visible={showTypeDropdown}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowTypeDropdown(false)}
      >
        <TouchableOpacity 
          style={tw`flex-1 bg-black bg-opacity-50`} 
          activeOpacity={1} 
          onPress={() => setShowTypeDropdown(false)}
        >
          <View style={tw`mx-5 mt-40 bg-[#1c1c1c] rounded-lg overflow-hidden`}>
            <View style={tw`px-5 py-3 border-b border-[#333333]`}>
              <Text style={tw`text-[#e6c587] text-lg font-bold`}>Select Gender Preference</Text>
            </View>
            <ScrollView style={tw`max-h-80`}>
              {genderOptions.map((gender) => (
                <TouchableOpacity
                  key={gender}
                  style={tw`py-3 px-5 border-b border-[#333333] ${formData.genderPreference === gender ? 'bg-[#333333]' : ''}`}
                  onPress={() => {
                    handleChange('genderPreference', gender);
                    setShowGenderDropdown(false);
                  }}
                >
                  <Text style={tw`text-white ${formData.genderPreference === gender ? 'font-bold' : ''}`}>{gender}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

export default EditProperty;
import React, { useState, useContext } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, StatusBar, Image } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import tw from 'twrnc';
import { ChevronRight, Search, CheckCircle, Home, Building } from 'lucide-react-native';
import { AuthContext } from '../contexts/AuthContext';

type RootStackParamList = {
  Onboarding: undefined;
  Login: undefined;
};

type OnboardingScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Onboarding'>;

type Props = {
  navigation: OnboardingScreenNavigationProp;
};

const Onboarding: React.FC<Props> = ({ navigation }) => {
  const authContext = useContext(AuthContext);
  
  // Define the onboarding steps
  const onboardingSteps = [
    {
      id: 'welcome',
      title: 'Welcome to ApartMate',
      subtitle: 'Your Home Away From Home, Made Simple.',
      icon: () => (
        <Image 
          source={require('../assets/icon-logo.png')} 
          style={tw`w-20 h-20`}
          resizeMode="contain"
        />
      ),
    },
    {
      id: 'howItWorks',
      title: 'How It Works',
      subtitle: 'Browse. Match. Move In.',
      description: 'Student housing search built just for you.',
      icon: () => (
        <View style={tw`w-20 h-20 bg-[#e6c587] rounded-full items-center justify-center`}>
          <View style={tw`flex-row items-center justify-between w-16`}>
            <Search size={24} color="#131313" />
            <CheckCircle size={24} color="#131313" />
            <Home size={24} color="#131313" />
          </View>
        </View>
      ),
    },
    {
      id: 'landlord',
      title: 'For Landlords',
      subtitle: 'List Your Property with Ease',
      description: 'Connect with verified students near top universities.',
      icon: () => (
        <View style={tw`w-20 h-20 bg-[#e6c587] rounded-full items-center justify-center`}>
          <Building size={32} color="#131313" />
        </View>
      ),
    },
  ];
  
  // Current step state (0-indexed)
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const currentStep = onboardingSteps[currentStepIndex];
  
  const handleNext = async () => {
    if (currentStepIndex < onboardingSteps.length - 1) {
      // Move to the next step
      setCurrentStepIndex(currentStepIndex + 1);
    } else {
      // Complete onboarding flow and set flag in secure storage
      if (authContext?.completeOnboarding) {
        await authContext.completeOnboarding();
      }
      // Navigate to login screen
      navigation.navigate('Login');
    }
  };
  
  const handleStepChange = (index: number) => {
    setCurrentStepIndex(index);
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[#131313]`}>
      <StatusBar barStyle="light-content" />
      
      <View style={tw`flex-1 items-center justify-center p-6`}>
        {/* Icon */}
        <View style={tw`mb-8`}>
          {currentStep.icon()}
        </View>
        
        {/* Title */}
        <Text style={tw`text-[#e6c587] text-3xl font-bold mb-2 text-center`}>
          {currentStep.title}
        </Text>
        
        {/* Subtitle */}
        <Text style={tw`text-white text-lg font-medium mb-2 text-center`}>
          {currentStep.subtitle}
        </Text>
        
        {/* Description (if available) */}
        {currentStep.description && (
          <Text style={tw`text-white text-base opacity-80 text-center`}>
            {currentStep.description}
          </Text>
        )}
      </View>
      
      {/* Fixed Bottom Container for Pagination and Next Button */}
      <View style={tw`absolute bottom-0 left-0 right-0 py-5 px-5 bg-[#131313] border-t border-[#222222] flex-row justify-between items-center`}>
        {/* Modern Pagination Indicators */}
        <View style={tw`flex-row items-center`}>
          {onboardingSteps.map((step, index) => (
            <TouchableOpacity
              key={step.id}
              onPress={() => handleStepChange(index)}
              style={tw`mr-2`}
            >
              {index === currentStepIndex ? (
                <View style={tw`h-2 w-24 rounded-full bg-[#e6c587]`} />
              ) : (
                <View style={tw`h-2 w-2 rounded-full border border-white`} />
              )}
            </TouchableOpacity>
          ))}
        </View>
        
        {/* Next Button */}
        <TouchableOpacity 
          style={tw`w-12 h-12 rounded-full bg-[#e6c587] items-center justify-center shadow-lg`}
          onPress={handleNext}
        >
          <ChevronRight size={22} color="#000" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default Onboarding;
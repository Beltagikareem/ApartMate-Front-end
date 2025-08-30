// Other Imports
import * as SecureStore from 'expo-secure-store';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { AuthContext, AuthContextType } from './contexts/AuthContext';

// Authentication Screens
import Login from 'navigation/Login';
import Signup from 'navigation/Signup';
import ResetPassword from 'navigation/ResetPassword';
import VerifyMail from 'navigation/VerifyMail';
import VerifyMailReset from 'navigation/VerifyMailReset';
import NewPassword from 'navigation/NewPassword';

// Home Screen
import Home from 'navigation/Home';

//Profile Screens
import Profile from 'navigation/Profile';
import AccountDetails from 'navigation/AccountDetails';
import EditProfile from 'navigation/EditProfile';

// Onboarding Screen
import Onboarding from 'navigation/Onboarding';

//Chat Screen 
import Chat from 'navigation/Chat';

// Student Screens
import SearchProperty from 'navigation/SearchProperty';
import PropertyDetails from 'navigation/PropertyDetails';
import BookingDetails from 'navigation/BookingDetails';
import MyBookings from 'navigation/MyBookings';

// to be edited
import BookingSteps from 'navigation/BookingSteps'

// Landlord Screens
import AddProperty from 'navigation/AddProperty';
import PropertyManagement from 'navigation/PropertyManagement';
import EditProperty from 'navigation/EditProperty'
import Wallet from 'navigation/Wallet';
import LandlordBookingDetails from 'navigation/LandlordBookingDetails'
import BookingRequests from 'navigation/BookingRequests'
import ManageRequests from 'navigation/ManageRequests'

// Define the navigation param list type
export type RootStackParamList = {
  // Authentication screens
  Login: undefined;
  Signup: undefined;
  ResetPassword: undefined;
  VerifyMail: { 
    userId: string,
    email: string 
  };
  VerifyMailReset: { email: string; userId: string }; // Updated to match ResetPassword navigation
  NewPassword: undefined;
  
  // Onboarding
  Onboarding: undefined; // Remove the function parameter
  
  // Main screens
  Home: undefined;
  Profile: undefined;
  AccountDetails: undefined;
  EditProfile: undefined;
  Chat: undefined;
  
  // Student screens
  SearchProperty: undefined;
  PropertyDetails: { propertyId: string };
  BookingDetails: { bookingId: string };
  MyBookings: undefined;
  BookingSteps: { propertyId: string };
  
  // Landlord screens
  AddProperty: undefined;
  PropertyManagement: undefined;
  EditProperty: { propertyId: string }; // Now properly typed with required propertyId
  Wallet: undefined;
  LandlordBookingDetails: { bookingId: string };
  BookingRequests: undefined;
  ManageRequests: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function App() {
  const [state, dispatch] = React.useReducer(
    (prevState, action) => {
      switch (action.type) {
        case 'RESTORE_TOKEN':
          return {
            ...prevState,
            userToken: action.token,
            isLoading: false,
          };
        case 'SIGN_IN':
          return {
            ...prevState,
            isSignout: false,
            userToken: action.token,
          };
        case 'SIGN_OUT':
          return {
            ...prevState,
            isSignout: true,
            userToken: null,
          };
      }
    },
    {
      isLoading: true,
      isSignout: false,
      userToken: null,
    }
  );

  // State to track if onboarding has been completed
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = React.useState(false);

  React.useEffect(() => {
    const bootstrapAsync = async () => {
      let verifyToken;
      let onboardingStatus;

      try {
        verifyToken = await SecureStore.getItemAsync('verifyToken');
        onboardingStatus = await SecureStore.getItemAsync('hasCompletedOnboarding');
        setHasCompletedOnboarding(onboardingStatus === 'true');
      } catch (e) {
        // Handle error
      }

      dispatch({ type: 'RESTORE_TOKEN', token: verifyToken });
    };

    bootstrapAsync();
  }, []);

  const completeOnboarding = async () => {
    try {
      await SecureStore.setItemAsync('hasCompletedOnboarding', 'true');
      setHasCompletedOnboarding(true);
    } catch (e) {
      console.error('Error saving onboarding status:', e);
    }
  };

  const authContext: AuthContextType = React.useMemo(
    () => ({
      signIn: async (data) => {
        dispatch({ type: 'SIGN_IN', token: 'dummy-auth-token' });
      },
      signOut: () => dispatch({ type: 'SIGN_OUT' }),
      signUp: async (data) => {
        dispatch({ type: 'SIGN_IN', token: 'dummy-auth-token' });
      },
      completeOnboarding,
    }),
    [completeOnboarding]
  );

  // Create component wrappers to avoid inline functions
  const LoginWrapper = React.useCallback(() => {
    return <Login signIn={authContext.signIn} />;
  }, [authContext.signIn]);

  const ProfileWrapper = React.useCallback(() => {
    return <Profile signOut={authContext.signOut} />;
  }, [authContext.signOut]);

  return (
    <AuthContext.Provider value={authContext}>
      <NavigationContainer>
        <Stack.Navigator>
          {!hasCompletedOnboarding ? (
            <>
              <Stack.Screen
                name="Onboarding"
                component={Onboarding}
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen
                name="Login"
                component={LoginWrapper}
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="Signup" 
                component={Signup} 
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="ResetPassword" 
                component={ResetPassword} 
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="VerifyMail" 
                component={VerifyMail} 
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="VerifyMailReset" 
                component={VerifyMailReset} 
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="NewPassword" 
                component={NewPassword} 
                options={{
                  headerShown: false 
                }}
              />
            </>
          ) : state.userToken == null ? (
            <>
              <Stack.Screen
                name="Login"
                component={LoginWrapper}
                options={{
                  headerShown: false 
                }}
              /> 
              <Stack.Screen 
                name="Signup" 
                component={Signup} 
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="ResetPassword" 
                component={ResetPassword} 
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="VerifyMail" 
                component={VerifyMail} 
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="VerifyMailReset" 
                component={VerifyMailReset} 
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="NewPassword" 
                component={NewPassword} 
                options={{
                  headerShown: false 
                }}
              />
            </>
          ) : (
            <>
              <Stack.Screen 
                name="Home" 
                component={Home} 
                options={{
                  headerShown: false 
                }}
              />
              <Stack.Screen 
                name="Profile" 
                component={ProfileWrapper}
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="AccountDetails" 
                component={AccountDetails} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="Chat" 
                component={Chat} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="AddProperty" 
                component={AddProperty} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="Wallet" 
                component={Wallet} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="SearchProperty" 
                component={SearchProperty} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="PropertyDetails" 
                component={PropertyDetails} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="PropertyManagement" 
                component={PropertyManagement} 
                options={{ headerShown: false }}
              /> 
              <Stack.Screen 
                name="EditProfile" 
                component={EditProfile} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="MyBookings" 
                component={MyBookings} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="BookingDetails" 
                component={BookingDetails} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="BookingSteps" 
                component={BookingSteps} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="BookingRequests" 
                component={BookingRequests} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="ManageRequests" 
                component={ManageRequests} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="LandlordBookingDetails" 
                component={LandlordBookingDetails}
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="EditProperty" 
                component={EditProperty}
                options={{ headerShown: false }}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
}
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ExploreScreen from './src/screens/ExploreScreen';
import ProvinceScreen from './src/screens/ProvinceScreen';
import PlaceScreen from './src/screens/PlaceScreen';
import ContactScreen from './src/screens/ContactScreen';
import TravelMapScreen from './src/screens/TravelMapScreen';
import AccountScreen from './src/screens/AccountScreen';
import { colors } from './src/theme';
import type { AuthStackParamList, MainStackParamList } from './src/navigation/types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();
const Tab = createBottomTabNavigator();

const headerStyle = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' as const },
};

// Bottom tabs, only shown after login: Khám phá · Travel Map · Tài khoản
function Tabs({ navigation }: { navigation: any }) {
  return (
    <Tab.Navigator
      screenOptions={{
        ...headerStyle,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inactive,
      }}
    >
      <Tab.Screen
        name="Explore"
        options={{ title: 'Khám phá', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>🧭</Text> }}
      >
        {() => <ExploreScreen navigation={navigation} />}
      </Tab.Screen>
      <Tab.Screen
        name="TravelMap"
        component={TravelMapScreen}
        options={{ title: 'Travel Map', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>🗺️</Text> }}
      />
      <Tab.Screen
        name="Account"
        component={AccountScreen}
        options={{ title: 'Tài khoản', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>👤</Text> }}
      />
    </Tab.Navigator>
  );
}

function Root() {
  const { user, loading } = useAuth();

  // Checking the saved token at app start
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? (
        <MainStack.Navigator screenOptions={headerStyle}>
          <MainStack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <MainStack.Screen
            name="Province"
            component={ProvinceScreen}
            options={({ route }) => ({ title: route.params.name })}
          />
          <MainStack.Screen
            name="Place"
            component={PlaceScreen}
            options={({ route }) => ({ title: route.params.name })}
          />
          <MainStack.Screen name="Contact" component={ContactScreen} options={{ title: 'Liên hệ' }} />
        </MainStack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="auto" />
      <Root />
    </AuthProvider>
  );
}

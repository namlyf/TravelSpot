export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainStackParamList = {
  Tabs: undefined;
  Province: { code: string; name: string };
  Place: { id: number; name: string };
  Contact: undefined;
};

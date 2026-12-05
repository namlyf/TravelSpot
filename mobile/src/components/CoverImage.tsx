import React, { useState } from 'react';
import { Image, ImageStyle, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '../theme';

type Props = { uri: string | null; style: StyleProp<ImageStyle>; emoji?: string };

// Image with a fallback: no URL (null) or a broken URL -> grey box with an emoji.
// Same idea as imageOrDefault() on the website.
export default function CoverImage({ uri, style, emoji = '🏞️' }: Props) {
  const [failed, setFailed] = useState(false);

  if (!uri || failed) {
    return (
      <View style={[s.fallback, style as StyleProp<ViewStyle>]}>
        <Text style={{ fontSize: 28 }}>{emoji}</Text>
      </View>
    );
  }
  return <Image source={{ uri }} style={style} resizeMode="cover" onError={(e) => {
        // Shows in the Expo terminal while developing: which URL failed and why
        if (__DEV__) console.log('IMAGE FAILED:', uri, e.nativeEvent.error);
        setFailed(true);
      }} />;
}

const s = StyleSheet.create({
  fallback: { backgroundColor: colors.bgSoft, justifyContent: 'center', alignItems: 'center' },
});

/* NOT USED IN VERSION 1.2.0*/




import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useFontSize } from './FontSizeContext';

export default function ConnectionDetails() {
  const route = useRoute();
  const { contactName, inviteCode } = route.params;
  const { fontSize } = useFontSize();

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
    };


return (
  
  <View style={styles.container}>
    <Text style={[styles.title, { fontSize: getFontSize() }]}>Connection Details</Text>
    <Text style={styles.detail}>Name: {contactName}</Text>
    <Text style={styles.detail}>Invite Code: {inviteCode}</Text>
  </View>
);

}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  detail: { fontSize: 18, marginBottom: 10 },
});

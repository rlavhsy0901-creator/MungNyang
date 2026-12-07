import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

function Home() {
  const [petName, setPetName] = useState('');
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);

  function savePet() {
    const name = draft.trim();
    if (!name) return;
    setPetName(name);
    setEditing(false);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <Text accessibilityRole="header" style={styles.brand}>뭉냥</Text>
            <View style={styles.hero}>
              <Text style={styles.heroIcon} accessible={false}>🐾</Text>
              <Text accessibilityRole="header" style={styles.title}>
                {petName ? petName + '의 반려생활' : '우리 아이와 시작하는 반려생활'}
              </Text>
            </View>
            <View style={styles.card}>
              <Text accessibilityRole="header" style={styles.cardTitle}>반려동물 프로필</Text>
              {editing ? (
                <>
                  <Text style={styles.body}>이름</Text>
                  <TextInput accessibilityLabel="반려동물 이름" value={draft} onChangeText={setDraft}
                    placeholder="예: 뭉이" placeholderTextColor="#626b5f" maxLength={20}
                    returnKeyType="done" onSubmitEditing={savePet} style={styles.input} />
                  <Pressable accessibilityRole="button" disabled={!draft.trim()}
                    onPress={savePet} style={[styles.button, !draft.trim() && styles.disabled]}>
                    <Text style={styles.buttonText}>저장</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => setEditing(false)} style={styles.cancel}>
                    <Text style={styles.cancelText}>취소</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text style={styles.body}>{petName || '반려동물의 이름을 등록해 보세요.'}</Text>
                  <Pressable accessibilityRole="button" onPress={() => {
                    setDraft(petName);
                    setEditing(true);
                  }} style={styles.button}>
                    <Text style={styles.buttonText}>{petName ? '이름 수정' : '반려동물 등록'}</Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Home /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8f5ec' },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 22 },
  content: { width: '100%', maxWidth: 480, gap: 18 },
  brand: { color: '#25392c', fontSize: 26, fontWeight: '800' },
  hero: { gap: 12, padding: 24, backgroundColor: '#e1ebd8', borderRadius: 24 },
  heroIcon: { fontSize: 36 },
  title: { fontSize: 30, lineHeight: 38, color: '#243d2c', fontWeight: '800', letterSpacing: -1 },
  card: { backgroundColor: '#fffdf8', borderRadius: 24, borderWidth: 1, borderColor: '#dbdfd4', padding: 20, gap: 12 },
  cardTitle: { color: '#25392c', fontSize: 20, fontWeight: '800' },
  body: { color: '#4b594c', fontSize: 15 },
  input: { backgroundColor: '#ffffff', borderColor: '#c8d3c6', borderWidth: 1, borderRadius: 12, minHeight: 48, paddingHorizontal: 12, color: '#25392c', fontSize: 16 },
  button: { alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 12, backgroundColor: '#2e513b', padding: 10 },
  disabled: { backgroundColor: '#64796a' },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  cancel: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  cancelText: { color: '#2e513b', fontSize: 15, fontWeight: '700' },
});

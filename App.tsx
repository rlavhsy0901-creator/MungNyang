import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { generateProfilePhoto, isProfilePhoto, maxPhotoBase64Length } from './profilePhoto';

const storageKey = 'mungnyang:pet-profile';
const speciesOptions = ['강아지', '고양이', '기타'] as const;
const tabs = [
  { id: 'home', label: '홈', icon: '⌂' },
  { id: 'map', label: '지도', icon: '⌖' },
  { id: 'health', label: '건강', icon: '♡' },
  { id: 'settings', label: '설정', icon: '⚙' },
] as const;

type Tab = typeof tabs[number]['id'];
type Species = typeof speciesOptions[number];
const healthCategories = ['예방접종', '병원 방문'] as const;
type HealthCategory = typeof healthCategories[number];
type HealthRecord = { date: string; category: HealthCategory; note: string };
type Profile = { name: string; species: Species; birthday: string; photo?: string; healthRecords?: HealthRecord[] };

function isValidPastDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00');
  if (!Number.isFinite(date.getTime()) || date > new Date()) return false;
  const [year, month, day] = value.split('-').map(Number);
  return year > 0 && date.getFullYear() === year &&
    date.getMonth() + 1 === month && date.getDate() === day;
}

function PlaceSearch() {
  const [area, setArea] = useState('');
  const [error, setError] = useState('');

  async function openMap(category: string) {
    const query = [area.trim(), category].filter(Boolean).join(' ');
    setError('');
    try {
      await Linking.openURL('https://map.naver.com/p/search/' + encodeURIComponent(query));
    } catch {
      setError('네이버 지도를 열 수 없어요. 다시 시도해 주세요.');
    }
  }

  return (
    <>
      <Text accessibilityRole="header" style={styles.homeHeading}>지도</Text>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.cardTitle}>반려동물과 갈 곳 찾기</Text>
        <Text style={styles.body}>지역을 입력하거나 바로 장소 유형을 선택하세요. 검색 결과는 네이버 지도에서 열려요.</Text>
        <TextInput accessibilityLabel="검색 지역 (선택)" value={area} onChangeText={setArea}
          placeholder="예: 서울 성수동" placeholderTextColor="#626b5f"
          maxLength={60} style={styles.input} />
        {['동물병원', '반려동물 동반 카페', '반려견 놀이터'].map((category) => (
          <Pressable key={category} accessibilityRole="link" accessibilityLabel={category + ' 지도 검색'}
            onPress={() => openMap(category)} style={styles.menuRow}>
            <Text style={styles.optionText}>{category}</Text>
            <Text accessible={false} style={styles.menuArrow}>↗</Text>
          </Pressable>
        ))}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      </View>
    </>
  );
}

function HealthScreen({ records, onAdd }: {
  records: HealthRecord[];
  onAdd: (record: HealthRecord) => Promise<void>;
}) {
  const [category, setCategory] = useState<HealthCategory>('예방접종');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (saving) return;
    if (!isValidPastDate(date.trim())) {
      setError('오늘까지의 실제 날짜를 YYYY-MM-DD 형식으로 입력해 주세요.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onAdd({ category, date: date.trim(), note: note.trim() });
      setDate('');
      setNote('');
      Keyboard.dismiss();
    } catch {
      setError('건강 기록을 저장할 수 없어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Text accessibilityRole="header" style={styles.homeHeading}>건강 기록</Text>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.cardTitle}>기록 추가</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="기록 종류" style={styles.options}>
          {healthCategories.map((option) => (
            <Pressable key={option} accessibilityRole="radio" aria-checked={category === option}
              disabled={saving} onPress={() => setCategory(option)}
              style={[styles.option, category === option && styles.optionSelected]}>
              <Text style={styles.optionText}>{option}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.body}>날짜</Text>
        <TextInput accessibilityLabel="기록 날짜" value={date} onChangeText={setDate}
          placeholder="YYYY-MM-DD" placeholderTextColor="#626b5f" maxLength={10}
          editable={!saving} style={styles.input} />
        <Text style={styles.body}>메모 (선택)</Text>
        <TextInput accessibilityLabel="메모 (선택)" value={note} onChangeText={setNote}
          placeholder="예: 종합백신 2차 접종" placeholderTextColor="#626b5f" maxLength={200}
          editable={!saving} style={styles.input} />
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" onPress={submit} disabled={saving}
          style={[styles.button, saving && styles.disabled]}>
          <Text style={styles.buttonText}>{saving ? '저장 중…' : '건강 기록 저장'}</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.cardTitle}>지난 기록</Text>
        {records.length === 0 && <Text style={styles.body}>아직 등록된 건강 기록이 없어요.</Text>}
        {records.map((record, index) => ({ record, index }))
          .sort((a, b) => b.record.date.localeCompare(a.record.date) || b.index - a.index)
          .map(({ record, index }) => (
            <View key={index} style={styles.healthEntry}>
              <Text style={styles.optionText}>{record.category}</Text>
              <Text style={styles.body}>{record.date}</Text>
              {record.note ? <Text style={styles.body}>{record.note}</Text> : null}
            </View>
          ))}
      </View>
    </>
  );
}

function PetApp() {
  const [tab, setTab] = useState<Tab>('home');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<Species | null>(null);
  const [birthday, setBirthday] = useState('');
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const saveInProgress = useRef(false);
  const [photo, setPhoto] = useState<string>();
  const [source, setSource] = useState<ImagePicker.ImagePickerAsset>();
  const [preview, setPreview] = useState<string>();
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoInProgress = useRef(false);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        const saved = stored === null ? null : JSON.parse(stored);
        if (saved !== null && (
          typeof saved.name !== 'string' || !saved.name.trim() ||
          !speciesOptions.includes(saved.species) || typeof saved.birthday !== 'string'
        )) {
          throw new Error('Invalid saved profile');
        }
        if (active) setProfile(saved && { ...saved, photo: isProfilePhoto(saved.photo) ? saved.photo : undefined });
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProfile();
    return () => { active = false; };
  }, [loadAttempt]);

  function startEditing() {
    setName(profile?.name ?? '');
    setSpecies(profile?.species ?? null);
    setBirthday(profile?.birthday ?? '');
    setPhoto(profile?.photo);
    setSource(undefined);
    setPreview(undefined);
    setPhotoError('');
    setError('');
    setEditing(true);
  }

  async function choosePhoto() {
    if (photoInProgress.current || saveInProgress.current) return;
    photoInProgress.current = true;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        quality: 0.75,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64 || !/^(?:\/9j\/|iVBORw0KGgo|UklGR)/.test(asset.base64)) {
        setPhotoError('JPG, PNG 또는 WebP 사진을 선택해 주세요.');
        return;
      }
      if (asset.base64.length > maxPhotoBase64Length) {
        setPhotoError('6MB 이하의 사진을 선택해 주세요.');
        return;
      }
      setSource(asset);
      setPreview(undefined);
    } catch {
      setPhotoError('사진을 가져오지 못했어요. 다시 시도해 주세요.');
    } finally {
      photoInProgress.current = false;
      setPhotoBusy(false);
    }
  }

  async function createPhoto() {
    if (photoInProgress.current || saveInProgress.current || !source?.base64) return;
    photoInProgress.current = true;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      setPreview(await generateProfilePhoto(source.base64));
    } catch (cause) {
      setPhotoError(cause instanceof Error ? cause.message : '프로필 사진을 만들지 못했어요.');
    } finally {
      photoInProgress.current = false;
      setPhotoBusy(false);
    }
  }

  function closeEditor() {
    setSource(undefined);
    setPreview(undefined);
    setEditing(false);
  }

  async function saveProfile() {
    const cleanName = name.trim();
    const cleanBirthday = birthday.trim();
    if (saveInProgress.current || photoInProgress.current || !cleanName || !species) return;
    if (cleanBirthday && !isValidPastDate(cleanBirthday)) {
      setError('오늘까지의 실제 날짜를 YYYY-MM-DD 형식으로 입력해 주세요.');
      return;
    }

    saveInProgress.current = true;
    setSaving(true);
    setError('');
    try {
      const nextProfile = { ...profile, name: cleanName, species, birthday: cleanBirthday, photo };
      await AsyncStorage.setItem(storageKey, JSON.stringify(nextProfile));
      setProfile(nextProfile);
      setTab('home');
      Keyboard.dismiss();
      closeEditor();
    } catch {
      setError('프로필을 저장할 수 없어요. 다시 시도해 주세요.');
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  }

  async function addHealthRecord(record: HealthRecord) {
    if (!profile || saveInProgress.current) throw new Error('Profile is busy');
    saveInProgress.current = true;
    try {
      const nextProfile = { ...profile, healthRecords: [...(profile.healthRecords ?? []), record] };
      await AsyncStorage.setItem(storageKey, JSON.stringify(nextProfile));
      setProfile(nextProfile);
    } finally {
      saveInProgress.current = false;
    }
  }

  const homeProfile = !loading && !loadError && !editing ? profile : null;
  const screen = editing ? 'editor' : homeProfile ? tab : 'welcome';
  const canSave = Boolean(name.trim() && species) && !saving && !photoBusy;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView key={screen} contentContainerStyle={[styles.scroll, homeProfile && styles.homeScroll]}
          keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <Text style={styles.brand}>뭉냥</Text>
            {homeProfile && tab === 'map' ? (
              <PlaceSearch />
            ) : homeProfile && tab === 'health' ? (
              <HealthScreen records={homeProfile.healthRecords ?? []} onAdd={addHealthRecord} />
            ) : homeProfile && tab === 'settings' ? (
              <>
                <Text accessibilityRole="header" style={styles.homeHeading}>설정</Text>
                <View style={styles.card}>
                  <Text accessibilityRole="header" style={styles.cardTitle}>반려동물 관리</Text>
                  <Text style={styles.body}>{homeProfile.name}의 프로필은 이 기기에 저장돼요.</Text>
                  <Pressable accessibilityRole="button" onPress={startEditing} style={styles.menuRow}>
                    <Text style={styles.optionText}>프로필 수정</Text>
                    <Text accessible={false} style={styles.menuArrow}>›</Text>
                  </Pressable>
                </View>
              </>
            ) : homeProfile ? (
              <>
                <Text accessibilityRole="header" style={styles.homeHeading}>홈</Text>
                <View style={[styles.hero, styles.homeHero]}>
                  {homeProfile.photo ? (
                    <Image source={{ uri: homeProfile.photo }}
                      accessibilityLabel="반려동물 프로필 사진" style={styles.homePhoto} />
                  ) : (
                    <View style={styles.homePhotoPlaceholder} accessible={false}>
                      <Text style={styles.heroIcon} accessible={false}>🐾</Text>
                    </View>
                  )}
                  <Text accessibilityRole="header" style={styles.title}>{homeProfile.name}의 반려생활</Text>
                </View>
                <View style={styles.card}>
                  <Text accessibilityRole="header" style={styles.cardTitle}>내 반려동물</Text>
                  <View style={styles.details}>
                    <Text style={styles.petName}>{homeProfile.name}</Text>
                    <Text style={styles.body}>{homeProfile.species}</Text>
                    {homeProfile.birthday ? <Text style={styles.body}>생일 {homeProfile.birthday}</Text> : null}
                  </View>
                  <Pressable accessibilityRole="button" onPress={startEditing} style={styles.button}>
                    <Text style={styles.buttonText}>프로필 수정</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <View style={styles.card}>
                <Text accessibilityRole="header" style={styles.cardTitle}>
                  {editing && profile ? '반려동물 프로필 수정' : '반려동물 프로필 만들기'}
                </Text>
                {loading ? (
                  <Text style={styles.body}>프로필을 불러오는 중…</Text>
                ) : loadError ? (
                  <>
                    <Text accessibilityRole="alert" style={styles.error}>프로필을 불러올 수 없어요.</Text>
                    <Pressable accessibilityRole="button" onPress={() => {
                      setLoading(true);
                      setLoadError(false);
                      setLoadAttempt((attempt) => attempt + 1);
                    }} style={styles.button}>
                      <Text style={styles.buttonText}>다시 시도</Text>
                    </Pressable>
                  </>
                ) : editing ? (
                  <>
                    <Text style={styles.body}>이름</Text>
                    <TextInput accessibilityLabel="반려동물 이름" value={name} onChangeText={setName}
                      placeholder="예: 뭉이" placeholderTextColor="#626b5f" maxLength={20}
                      editable={!saving} style={styles.input} />
                    <Text style={styles.body}>동물 종류</Text>
                    <View accessibilityRole="radiogroup" accessibilityLabel="동물 종류" style={styles.options}>
                      {speciesOptions.map((option) => (
                        <Pressable key={option} accessibilityRole="radio"
                          accessibilityState={{ checked: species === option, disabled: saving }}
                          disabled={saving} onPress={() => setSpecies(option)}
                          style={[styles.option, species === option && styles.optionSelected]}>
                          <Text style={styles.optionText}>{option}</Text>
                        </Pressable>
                      ))}
                    </View>
                    <Text style={styles.body}>생일 (선택)</Text>
                    <TextInput accessibilityLabel="생일 (선택)" value={birthday}
                      onChangeText={(value) => { setBirthday(value); setError(''); }}
                      placeholder="YYYY-MM-DD" placeholderTextColor="#626b5f" maxLength={10}
                      editable={!saving} style={styles.input} />
                    <View style={styles.photoSection}>
                      <Text style={styles.cardTitle}>프로필 사진 (선택)</Text>
                      {photo && (
                        <Image source={{ uri: photo }} accessibilityLabel="적용된 프로필 사진" style={styles.photo} />
                      )}
                      <Pressable accessibilityRole="button" disabled={photoBusy || saving}
                        onPress={choosePhoto} style={[styles.option, (photoBusy || saving) && styles.disabledOption]}>
                        <Text style={styles.optionText}>{source ? '다른 사진 선택' : '사진 선택'}</Text>
                      </Pressable>
                      {source && (
                        <>
                          <Image source={{ uri: source.uri }} accessibilityLabel="선택한 원본 사진" style={styles.photo} />
                          <Text style={styles.body}>AI 사진 만들기를 누르면 선택한 사진이 OpenAI로 전송돼요.</Text>
                          <Pressable accessibilityRole="button" disabled={photoBusy || saving}
                            onPress={createPhoto} style={[styles.option, (photoBusy || saving) && styles.disabledOption]}>
                            <Text style={styles.optionText}>{photoBusy ? '사진 처리 중…' : 'AI 사진 만들기'}</Text>
                          </Pressable>
                        </>
                      )}
                      {preview && (
                        <>
                          <Image source={{ uri: preview }} accessibilityLabel="AI 프로필 사진 미리보기" style={styles.photo} />
                          <Pressable accessibilityRole="button" disabled={photoBusy || saving} style={styles.option}
                            onPress={() => {
                              setPhoto(preview);
                              setPreview(undefined);
                              setSource(undefined);
                              setPhotoError('');
                            }}>
                            <Text style={styles.optionText}>프로필에 적용</Text>
                          </Pressable>
                        </>
                      )}
                      {photo && (
                        <Pressable accessibilityRole="button" disabled={photoBusy || saving}
                          onPress={() => setPhoto(undefined)} style={styles.cancel}>
                          <Text style={styles.cancelText}>프로필 사진 제거</Text>
                        </Pressable>
                      )}
                      {photoError ? <Text accessibilityRole="alert" style={styles.error}>{photoError}</Text> : null}
                    </View>
                    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
                    <Pressable accessibilityRole="button" disabled={!canSave}
                      onPress={saveProfile} style={[styles.button, !canSave && styles.disabled]}>
                      <Text style={styles.buttonText}>{saving ? '저장 중…' : '저장'}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" disabled={saving || photoBusy}
                      onPress={closeEditor} style={styles.cancel}>
                      <Text style={styles.cancelText}>취소</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Text style={styles.body}>반려동물의 이름과 종류를 등록해 보세요.</Text>
                    <Pressable accessibilityRole="button" onPress={startEditing} style={styles.button}>
                      <Text style={styles.buttonText}>반려동물 등록</Text>
                    </Pressable>
                  </>
                )}
              </View>
            )}
          </View>
        </ScrollView>
        {homeProfile && (
          <View accessibilityRole="tablist" accessibilityLabel="주 메뉴" style={styles.tabBar}>
            {tabs.map((item) => (
              <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={item.label}
                aria-selected={tab === item.id}
                onPress={() => setTab(item.id)} style={[styles.tab, tab === item.id && styles.tabSelected]}>
                <Text style={styles.tabIcon} accessible={false}>{item.icon}</Text>
                <Text style={styles.tabLabel}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><PetApp /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8f5ec' },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 22 },
  homeScroll: { justifyContent: 'flex-start', paddingTop: 24 },
  tabBar: { width: '100%', maxWidth: 480, alignSelf: 'center', flexDirection: 'row', padding: 8, gap: 6, backgroundColor: '#fffdf8', borderTopWidth: 1, borderColor: '#dbdfd4' },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  tabSelected: { backgroundColor: '#e1ebd8' },
  tabIcon: { color: '#25392c', fontSize: 21, lineHeight: 24 },
  tabLabel: { color: '#25392c', fontSize: 12, fontWeight: '700' },
  menuRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, borderWidth: 1, borderColor: '#c8d3c6', borderRadius: 12 },
  healthEntry: { borderTopWidth: 1, borderColor: '#dbdfd4', paddingTop: 12, gap: 4 },
  menuArrow: { color: '#4b594c', fontSize: 19 },
  homeHeading: { color: '#25392c', fontSize: 20, fontWeight: '700' },
  homeHero: { alignItems: 'flex-start' },
  homePhoto: { width: 88, height: 88, borderRadius: 22, backgroundColor: '#d1dfc8' },
  homePhotoPlaceholder: { width: 88, height: 88, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#d1dfc8' },
  content: { width: '100%', maxWidth: 480, gap: 18 },
  brand: { color: '#25392c', fontSize: 26, fontWeight: '800' },
  hero: { gap: 12, padding: 24, backgroundColor: '#e1ebd8', borderRadius: 24 },
  heroIcon: { fontSize: 36 },
  title: { fontSize: 30, lineHeight: 38, color: '#243d2c', fontWeight: '800', letterSpacing: -1 },
  card: { backgroundColor: '#fffdf8', borderRadius: 24, borderWidth: 1, borderColor: '#dbdfd4', padding: 20, gap: 12 },
  cardTitle: { color: '#25392c', fontSize: 20, fontWeight: '800' },
  body: { color: '#4b594c', fontSize: 15 },
  photoSection: { gap: 10, borderTopWidth: 1, borderColor: '#dbdfd4', paddingTop: 14 },
  photo: { width: 112, height: 112, borderRadius: 18, backgroundColor: '#e1ebd8' },
  disabledOption: { opacity: 0.6 },
  details: { gap: 5 },
  petName: { color: '#25392c', fontSize: 18, fontWeight: '700' },
  error: { color: '#9a3029', fontSize: 14 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { minHeight: 44, justifyContent: 'center', borderWidth: 1, borderColor: '#c8d3c6', borderRadius: 12, paddingHorizontal: 14 },
  optionSelected: { backgroundColor: '#e1ebd8', borderColor: '#2e513b' },
  optionText: { color: '#25392c', fontWeight: '700' },
  input: { backgroundColor: '#ffffff', borderColor: '#c8d3c6', borderWidth: 1, borderRadius: 12, minHeight: 48, paddingHorizontal: 12, color: '#25392c', fontSize: 16 },
  button: { alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 12, backgroundColor: '#2e513b', padding: 10 },
  disabled: { backgroundColor: '#64796a' },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  cancel: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  cancelText: { color: '#2e513b', fontSize: 15, fontWeight: '700' },
});

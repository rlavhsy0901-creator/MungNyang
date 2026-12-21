import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { changeHealthRecords, healthCategories, isValidPastDate, makeHealthRecord, totalRecordedCost } from './healthRecords';
import type { HealthCategory, HealthRecord } from './healthRecords';
import { generateProfilePhoto, isProfilePhoto, maxPhotoBase64Length } from './profilePhoto';

import { loadPetStore, makePetDetails, newPetId, savePet, selectPet, speciesOptions, sexOptions, neuterOptions } from './petProfiles';
import type { Pet, PetStore, Species, Sex, Neuter } from './petProfiles';
const tabs = [
  { id: 'home', label: '홈', icon: '⌂' },
  { id: 'map', label: '지도', icon: '⌖' },
  { id: 'health', label: '건강', icon: '♡' },
  { id: 'settings', label: '설정', icon: '⚙' },
] as const;

type Tab = typeof tabs[number]['id'];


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

function HealthScreen({ records, onChange, onEdit }: {
  records: HealthRecord[];
  onChange: (index: number | null, record: HealthRecord | null) => Promise<void>;
  onEdit: () => void;
}) {
  const [category, setCategory] = useState<HealthCategory>('예방접종');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [clinic, setClinic] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [cost, setCost] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  function resetForm() {
    setEditingIndex(null); setDate(''); setNote(''); setClinic(''); setDiagnosis(''); setCost('');
    setCategory('예방접종'); setDeleteIndex(null); setError('');
  }
  function edit(record: HealthRecord, index: number) {
    if (busy.current) return;
    setEditingIndex(index); setCategory(record.category); setDate(record.date); setNote(record.note);
    setClinic(record.clinic ?? ''); setDiagnosis(record.diagnosis ?? ''); setCost(record.cost === undefined ? '' : String(record.cost));
    setDeleteIndex(null); setError(''); onEdit();
  }
  async function submit() {
    if (busy.current) return;
    let record: HealthRecord;
    try {
      record = makeHealthRecord({ category, date, note, clinic, diagnosis, cost });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '입력 정보를 확인해 주세요.');
      return;
    }
    busy.current = true; setSaving(true); setError('');
    try {
      await onChange(editingIndex, record);
      resetForm(); Keyboard.dismiss();
    } catch {
      setError('건강 기록을 저장할 수 없어요. 다시 시도해 주세요.');
    } finally { busy.current = false; setSaving(false); }
  }
  async function remove(index: number) {
    if (busy.current) return;
    busy.current = true; setSaving(true); setError('');
    try {
      await onChange(index, null);
      resetForm();
    } catch {
      setError('기록을 삭제하지 못했어요. 다시 시도해 주세요.');
    } finally { busy.current = false; setSaving(false); }
  }

  return (
    <>
      <Text accessibilityRole="header" style={styles.homeHeading}>건강 기록</Text>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.cardTitle}>기록된 의료비 합계</Text>
        <Text style={styles.petName}>{totalRecordedCost(records).toLocaleString('ko-KR')}원</Text>
        <Text style={styles.body}>보호자가 직접 등록한 정보이며 병원의 확인을 받은 진료기록은 아니에요. 현재 기기에만 저장됩니다.</Text>
      </View>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.cardTitle}>{editingIndex === null ? '기록 추가' : '기록 수정'}</Text>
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
        <Text style={styles.body}>동물병원 (선택)</Text>
        <TextInput accessibilityLabel="동물병원" value={clinic} onChangeText={setClinic}
          placeholder="병원명" placeholderTextColor="#626b5f" maxLength={80} editable={!saving} style={styles.input} />
        <Text style={styles.body}>진단명 또는 접종명 (선택)</Text>
        <TextInput accessibilityLabel="진단명 또는 접종명" value={diagnosis} onChangeText={setDiagnosis}
          placeholder="병원에서 안내받은 내용" placeholderTextColor="#626b5f" maxLength={120} editable={!saving} style={styles.input} />
        <Text style={styles.body}>진료비 (원, 선택)</Text>
        <TextInput accessibilityLabel="진료비" value={cost} onChangeText={setCost} keyboardType="numeric"
          placeholder="예: 35000" placeholderTextColor="#626b5f" maxLength={9} editable={!saving} style={styles.input} />
        <Text style={styles.body}>진료·처방 메모 (선택)</Text>
        <TextInput accessibilityLabel="진료 및 처방 메모" value={note} onChangeText={setNote}
          placeholder="진료 내용, 처방받은 약 등" placeholderTextColor="#626b5f" maxLength={500}
          editable={!saving} multiline style={[styles.input, { minHeight: 80, paddingVertical: 12, textAlignVertical: 'top' }]} />
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" onPress={submit} disabled={saving}
          style={[styles.button, saving && styles.disabled]}>
          <Text style={styles.buttonText}>{saving ? '저장 중…' : editingIndex === null ? '건강 기록 저장' : '수정 내용 저장'}</Text>
        </Pressable>
        {editingIndex !== null && <Pressable accessibilityRole="button" disabled={saving} onPress={resetForm} style={styles.cancel}>
          <Text style={styles.cancelText}>수정 취소</Text>
        </Pressable>}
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
              {record.clinic ? <Text style={styles.body}>병원: {record.clinic}</Text> : null}
              {record.diagnosis ? <Text style={styles.body}>진단·접종: {record.diagnosis}</Text> : null}
              {record.cost !== undefined ? <Text style={styles.body}>진료비: {record.cost.toLocaleString('ko-KR')}원</Text> : null}
              {record.note ? <Text style={styles.body}>{record.note}</Text> : null}
              {deleteIndex === index ? <>
                <Text style={styles.error}>이 기록을 삭제할까요?</Text>
                <View style={styles.options}>
                  <Pressable accessibilityRole="button" disabled={saving} onPress={() => remove(index)} style={styles.option}><Text style={styles.error}>삭제 확인</Text></Pressable>
                  <Pressable accessibilityRole="button" disabled={saving} onPress={() => setDeleteIndex(null)} style={styles.option}><Text style={styles.optionText}>취소</Text></Pressable>
                </View>
              </> : <View style={styles.options}>
                <Pressable accessibilityRole="button" accessibilityLabel={record.date + ' 기록 수정'} disabled={saving} onPress={() => edit(record, index)} style={styles.option}><Text style={styles.optionText}>수정</Text></Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={record.date + ' 기록 삭제'} disabled={saving} onPress={() => setDeleteIndex(index)} style={styles.option}><Text style={styles.error}>삭제</Text></Pressable>
              </View>}
            </View>
          ))}
      </View>
    </>
  );
}

function PetApp() {
  const [tab, setTab] = useState<Tab>('home');
  const scrollRef = useRef<ScrollView>(null);
  const [petStore, setPetStore] = useState<PetStore>({ pets: [], activeId: null });
  const profile = petStore.pets.find(pet => pet.id === petStore.activeId) ?? null;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [breed, setBreed] = useState('');
  const [sex, setSex] = useState<Sex>();
  const [weight, setWeight] = useState('');
  const [neutered, setNeutered] = useState<Neuter>();
  const [allergies, setAllergies] = useState('');
  const [conditions, setConditions] = useState('');
  const [switchError, setSwitchError] = useState('');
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
        const saved = await loadPetStore(AsyncStorage);
        if (active) setPetStore({ ...saved, pets: saved.pets.map(pet => ({
          ...pet, photo: isProfilePhoto(pet.photo) ? pet.photo : undefined
        })) });
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProfile();
    return () => { active = false; };
  }, [loadAttempt]);

  function openEditor(pet: Pet | null) {
    if (saveInProgress.current || photoInProgress.current) return;
    setEditingId(pet?.id ?? null);
    setName(pet?.name ?? '');
    setSpecies(pet?.species ?? null);
    setBirthday(pet?.birthday ?? '');
    setPhoto(pet?.photo);
    setBreed(pet?.breed ?? '');
    setSex(pet?.sex);
    setWeight(pet?.weight === undefined ? '' : String(pet.weight));
    setNeutered(pet?.neutered);
    setAllergies(pet?.allergies ?? '');
    setConditions(pet?.conditions ?? '');
    setSource(undefined);
    setPreview(undefined);
    setPhotoError('');
    setError('');
    setEditing(true);
  }

  function startEditing() { openEditor(profile); }
  function startAdding() { openEditor(null); }

  async function switchPet(id: string) {
    if (saveInProgress.current || photoInProgress.current || id === petStore.activeId) return;
    saveInProgress.current = true; setSaving(true); setSwitchError('');
    try {
      setPetStore(await selectPet(AsyncStorage, petStore, id));
    } catch {
      setSwitchError('반려동물을 전환하지 못했어요. 다시 시도해 주세요.');
    } finally { saveInProgress.current = false; setSaving(false); }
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
      const details = makePetDetails({ breed, sex, weight, neutered, allergies, conditions });
      const original = petStore.pets.find(pet => pet.id === editingId);
      if (editingId !== null && !original) throw new Error('수정할 반려동물을 찾을 수 없어요.');
      const nextProfile: Pet = { ...original, ...details, id: original?.id ?? newPetId(petStore), name: cleanName, species, birthday: cleanBirthday, photo };
      setPetStore(await savePet(AsyncStorage, petStore, nextProfile));
      setTab('home');
      Keyboard.dismiss();
      closeEditor();
    } catch (cause) {
      if (cause instanceof Error && /체중|상세 정보|성별 선택|중성화 여부|저장 용량|수정할 반려동물/.test(cause.message)) {
        setError(cause.message);
      } else setError('프로필을 저장할 수 없어요. 저장 공간을 확인하고 다시 시도해 주세요.');
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  }

  async function updateHealthRecord(index: number | null, record: HealthRecord | null) {
    if (!profile || saveInProgress.current) throw new Error('Profile is busy');
    saveInProgress.current = true; setSaving(true);
    try {
      const nextProfile = { ...profile, healthRecords: changeHealthRecords(profile.healthRecords ?? [], index, record) };
      setPetStore(await savePet(AsyncStorage, petStore, nextProfile));
    } finally {
      saveInProgress.current = false; setSaving(false);
    }
  }

  const homeProfile = !loading && !loadError && !editing ? profile : null;
  const screen = editing ? 'editor' : homeProfile ? tab : 'welcome';
  const canSave = Boolean(name.trim() && species) && !saving && !photoBusy;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} key={screen} contentContainerStyle={[styles.scroll, homeProfile && styles.homeScroll]}
          keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <Text style={styles.brand}>뭉냥</Text>
            {homeProfile && (tab === 'home' || tab === 'settings') && (
              <View style={styles.card}>
                <Text accessibilityRole="header" style={styles.cardTitle}>반려동물 선택</Text>
                <View accessibilityRole="radiogroup" accessibilityLabel="등록된 반려동물" style={styles.options}>
                  {petStore.pets.map(pet => (
                    <Pressable key={pet.id} accessibilityRole="radio" accessibilityState={{ checked: pet.id === homeProfile.id, disabled: saving }}
                      disabled={saving} onPress={() => switchPet(pet.id)}
                      style={[styles.option, pet.id === homeProfile.id && styles.optionSelected]}>
                      <Text style={styles.optionText}>{pet.name}</Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable accessibilityRole="button" disabled={saving} onPress={startAdding} style={styles.menuRow}>
                  <Text style={styles.optionText}>+ 반려동물 추가</Text>
                </Pressable>
                {switchError ? <Text accessibilityRole="alert" style={styles.error}>{switchError}</Text> : null}
              </View>
            )}
            {homeProfile && tab === 'map' ? (
              <PlaceSearch />
            ) : homeProfile && tab === 'health' ? (
              <>
                <Text style={styles.petName}>{homeProfile.name}의 건강관리</Text>
                <HealthScreen key={homeProfile.id} records={homeProfile.healthRecords ?? []} onChange={updateHealthRecord} onEdit={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} />
              </>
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
                    <Text style={styles.body}>{[homeProfile.species, homeProfile.breed, homeProfile.sex].filter(Boolean).join(' · ')}</Text>
                    {homeProfile.weight !== undefined ? <Text style={styles.body}>체중 {homeProfile.weight} kg</Text> : null}
                    {homeProfile.neutered ? <Text style={styles.body}>중성화 {homeProfile.neutered}</Text> : null}
                    {homeProfile.birthday ? <Text style={styles.body}>생일 {homeProfile.birthday}</Text> : null}
                  </View>
                  {homeProfile.allergies || homeProfile.conditions ? <View style={styles.healthEntry}>
                    {homeProfile.allergies ? <Text style={styles.body}>알레르기: {homeProfile.allergies}</Text> : null}
                    {homeProfile.conditions ? <Text style={styles.body}>기저질환: {homeProfile.conditions}</Text> : null}
                  </View> : null}
                  <Pressable accessibilityRole="button" disabled={saving} onPress={startEditing} style={styles.button}>
                    <Text style={styles.buttonText}>프로필 수정</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <View style={styles.card}>
                <Text accessibilityRole="header" style={styles.cardTitle}>
                  {editing && editingId !== null ? '반려동물 프로필 수정' : '반려동물 프로필 만들기'}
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
                    <Text style={styles.body}>품종 (선택)</Text>
                    <TextInput accessibilityLabel="품종" value={breed} onChangeText={setBreed} placeholder="예: 말티즈" placeholderTextColor="#626b5f" maxLength={60} editable={!saving} style={styles.input} />
                    <Text style={styles.body}>성별 (선택)</Text>
                    <View accessibilityRole="radiogroup" accessibilityLabel="성별" style={styles.options}>
                      {sexOptions.map(option => <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: sex === option, disabled: saving }} disabled={saving} onPress={() => setSex(sex === option ? undefined : option)} style={[styles.option, sex === option && styles.optionSelected]}>
                        <Text style={styles.optionText}>{option}</Text>
                      </Pressable>)}
                    </View>
                    <Text style={styles.body}>체중 (kg, 선택)</Text>
                    <TextInput accessibilityLabel="체중 kg" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="예: 4.2" placeholderTextColor="#626b5f" maxLength={6} editable={!saving} style={styles.input} />
                    <Text style={styles.body}>중성화 여부 (선택)</Text>
                    <View accessibilityRole="radiogroup" accessibilityLabel="중성화 여부" style={styles.options}>
                      {neuterOptions.map(option => <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: neutered === option, disabled: saving }} disabled={saving} onPress={() => setNeutered(neutered === option ? undefined : option)} style={[styles.option, neutered === option && styles.optionSelected]}>
                        <Text style={styles.optionText}>{option}</Text>
                      </Pressable>)}
                    </View>
                    <Text style={styles.body}>알레르기 (선택)</Text>
                    <TextInput accessibilityLabel="알레르기" value={allergies} onChangeText={setAllergies} placeholder="보호자가 알고 있는 알레르기" placeholderTextColor="#626b5f" maxLength={300} editable={!saving} multiline style={[styles.input, { minHeight: 64, paddingVertical: 10 }]} />
                    <Text style={styles.body}>기저질환 (선택)</Text>
                    <TextInput accessibilityLabel="기저질환" value={conditions} onChangeText={setConditions} placeholder="병원에서 안내받은 질환 등" placeholderTextColor="#626b5f" maxLength={300} editable={!saving} multiline style={[styles.input, { minHeight: 64, paddingVertical: 10 }]} />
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
                disabled={saving} onPress={() => { if (!saveInProgress.current) setTab(item.id); }} style={[styles.tab, tab === item.id && styles.tabSelected]}>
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

import type { HealthRecord } from './healthRecords';

export const speciesOptions = ['강아지', '고양이', '기타'] as const;
export const sexOptions = ['남아', '여아', '모름'] as const;
export const neuterOptions = ['완료', '미완료', '모름'] as const;
export type Species = typeof speciesOptions[number];
export type Sex = typeof sexOptions[number];
export type Neuter = typeof neuterOptions[number];
export type PetDetails = { breed?: string; sex?: Sex; weight?: number; neutered?: Neuter; allergies?: string; conditions?: string };
export type Profile = PetDetails & { name: string; species: Species; birthday: string; photo?: string; healthRecords?: HealthRecord[] };
export type Pet = Profile & { id: string };
export type PetStore = { pets: Pet[]; activeId: string | null };
type Storage = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void> };

export const legacyKey = 'mungnyang:pet-profile';
export const indexKey = 'mungnyang:pets:index:v1';
export function petKey(id: string) { return id === 'legacy' ? legacyKey : 'mungnyang:pet:v1:' + id; }

export function makePetDetails(draft: { breed: string; sex?: Sex; weight: string; neutered?: Neuter; allergies: string; conditions: string }): PetDetails {
  const raw = draft.weight.trim();
  const weight = raw === '' ? undefined : Number(raw);
  if (raw && (!/^\d{1,3}(\.\d{1,2})?$/.test(raw) || weight === undefined || weight <= 0 || weight > 300)) {
    throw new Error('체중은 0보다 크고 300 이하인 숫자(kg, 소수 둘째 자리까지)로 입력해 주세요.');
  }
  const breed = draft.breed.trim(), allergies = draft.allergies.trim(), conditions = draft.conditions.trim();
  if (breed.length > 60 || allergies.length > 300 || conditions.length > 300) throw new Error('상세 정보의 입력 길이를 확인해 주세요.');
  if (draft.sex && !sexOptions.includes(draft.sex)) throw new Error('성별 선택을 확인해 주세요.');
  if (draft.neutered && !neuterOptions.includes(draft.neutered)) throw new Error('중성화 여부를 확인해 주세요.');
  return { breed: breed || undefined, sex: draft.sex, weight, neutered: draft.neutered, allergies: allergies || undefined, conditions: conditions || undefined };
}

function parsePet(text: string | null, id: string): Pet {
  if (text === null) throw new Error('Missing saved pet');
  const saved = JSON.parse(text);
  if (!saved || typeof saved.name !== 'string' || !saved.name.trim() ||
      !speciesOptions.includes(saved.species) || typeof saved.birthday !== 'string' ||
      (saved.healthRecords !== undefined && !Array.isArray(saved.healthRecords))) throw new Error('Invalid saved profile');
  return { ...saved, id };
}

export async function loadPetStore(storage: Storage): Promise<PetStore> {
  const indexText = await storage.getItem(indexKey);
  if (indexText === null) {
    const legacy = await storage.getItem(legacyKey);
    return legacy === null ? { pets: [], activeId: null } : { pets: [parsePet(legacy, 'legacy')], activeId: 'legacy' };
  }
  const index = JSON.parse(indexText);
  if (!index || index.version !== 1 || !Array.isArray(index.ids) ||
      !index.ids.every((id: unknown) => typeof id === 'string' && /^(legacy|pet-[a-z0-9-]+)$/.test(id)) ||
      new Set(index.ids).size !== index.ids.length ||
      (index.ids.length === 0 ? index.activeId !== null : !index.ids.includes(index.activeId))) throw new Error('Invalid pet index');
  const ids: string[] = index.ids;
  const pets = await Promise.all(ids.map(async id => parsePet(await storage.getItem(petKey(id)), id)));
  return { pets, activeId: index.activeId };
}

async function saveIndex(storage: Storage, state: PetStore) {
  await storage.setItem(indexKey, JSON.stringify({ version: 1, ids: state.pets.map(p => p.id), activeId: state.activeId }));
}

function byteLength(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const cp = char.codePointAt(0)!;
    bytes += cp <= 0x7f ? 1 : cp <= 0x7ff ? 2 : cp <= 0xffff ? 3 : 4;
  }
  return bytes;
}

export function encodePet(pet: Pet): string {
  const encoded = JSON.stringify(pet);
  if (byteLength(encoded) > 1_700_000) throw new Error('반려동물 기록의 저장 용량이 부족해요. 사진을 줄인 뒤 다시 시도해 주세요.');
  return encoded;
}

export function newPetId(state: PetStore): string {
  let id: string;
  do { id = 'pet-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2); }
  while (state.pets.some(p => p.id === id));
  return id;
}

export async function savePet(storage: Storage, state: PetStore, pet: Pet): Promise<PetStore> {
  const exists = state.pets.some(p => p.id === pet.id);
  const next = { pets: exists ? state.pets.map(p => p.id === pet.id ? pet : p) : [...state.pets, pet], activeId: exists ? state.activeId : pet.id };
  await storage.setItem(petKey(pet.id), encodePet(pet));
  // 기존 단일 프로필은 같은 키를 계속 사용한다. 새 프로필의 인덱스만 추가하여 원본을 덮어쓰지 않는다.
  if (!exists) await saveIndex(storage, next);
  return next;
}

export async function selectPet(storage: Storage, state: PetStore, id: string): Promise<PetStore> {
  if (!state.pets.some(p => p.id === id)) throw new Error('Missing pet');
  const next = { ...state, activeId: id };
  await saveIndex(storage, next);
  return next;
}

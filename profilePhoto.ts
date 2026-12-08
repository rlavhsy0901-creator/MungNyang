import { Platform } from 'react-native';

const server = process.env.EXPO_PUBLIC_PROFILE_PHOTO_ORIGIN?.replace(/\/+$/, '');
export const maxPhotoBase64Length = 8 * 1024 * 1024 - 1024;

export function isProfilePhoto(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 1_230_000 &&
    /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value);
}

export async function generateProfilePhoto(image: string): Promise<string> {
  if (!server && Platform.OS !== 'web') {
    throw new Error('AI 사진 서버가 아직 연결되지 않았어요.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 165_000);
  try {
    const response = await fetch(`${server ?? ''}/api/profile-photo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image }),
      signal: controller.signal,
    }).catch(() => {
      throw new Error('AI 사진 서버에 연결할 수 없어요. 다시 시도해 주세요.');
    });
    const result = await response.json().catch(() => null);
    if ([404, 501, 503].includes(response.status)) {
      throw new Error('AI 사진 서버가 아직 연결되지 않았어요.');
    }
    if (response.status === 429) {
      throw new Error('AI 사진 서버가 처리 중이에요. 잠시 후 다시 시도해 주세요.');
    }
    if (!response.ok || !isProfilePhoto(result?.photo)) {
      throw new Error('프로필 사진을 만들지 못했어요. 다시 시도해 주세요.');
    }
    return result.photo;
  } finally {
    clearTimeout(timeout);
  }
}

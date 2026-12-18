export const healthCategories = ['예방접종', '병원 방문'] as const;
export type HealthCategory = typeof healthCategories[number];
export type HealthRecord = {
  date: string;
  category: HealthCategory;
  note: string;
  clinic?: string;
  diagnosis?: string;
  cost?: number;
};
export type HealthDraft = { date: string; category: HealthCategory; note: string; clinic: string; diagnosis: string; cost: string };

export function isValidPastDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00');
  if (!Number.isFinite(date.getTime()) || date > new Date()) return false;
  const [year, month, day] = value.split('-').map(Number);
  return year > 0 && date.getFullYear() === year &&
    date.getMonth() + 1 === month && date.getDate() === day;
}

export function makeHealthRecord(draft: HealthDraft): HealthRecord {
  const date = draft.date.trim();
  if (!isValidPastDate(date)) throw new Error('오늘까지의 실제 날짜를 YYYY-MM-DD 형식으로 입력해 주세요.');
  if (!healthCategories.includes(draft.category)) throw new Error('기록 종류를 선택해 주세요.');
  const costText = draft.cost.trim();
  const cost = costText === '' ? undefined : Number(costText);
  if (costText !== '' && (!/^\d{1,9}$/.test(costText) || typeof cost !== 'number' || !Number.isSafeInteger(cost))) {
    throw new Error('진료비는 0~999,999,999원 사이의 정수로 입력해 주세요.');
  }
  const clinic = draft.clinic.trim();
  const diagnosis = draft.diagnosis.trim();
  const note = draft.note.trim();
  if (clinic.length > 80 || diagnosis.length > 120 || note.length > 500) throw new Error('입력 길이를 확인해 주세요.');
  return { category: draft.category, date, note, clinic: clinic || undefined, diagnosis: diagnosis || undefined, cost };
}

export function changeHealthRecords(records: HealthRecord[], index: number | null, record: HealthRecord | null): HealthRecord[] {
  if (index === null) {
    if (record === null) throw new Error('추가할 기록이 없어요.');
    return [...records, record];
  }
  if (!Number.isInteger(index) || index < 0 || index >= records.length) throw new Error('기존 기록을 찾을 수 없어요.');
  return record === null ? records.filter((_, i) => i !== index) : records.map((old, i) => i === index ? record : old);
}

export function totalRecordedCost(records: HealthRecord[]): number {
  return records.reduce((sum, record) => sum + (typeof record.cost === 'number' && Number.isSafeInteger(record.cost) && record.cost >= 0 ? record.cost : 0), 0);
}

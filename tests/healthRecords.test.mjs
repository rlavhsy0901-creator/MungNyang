import test from 'node:test';
import assert from 'node:assert/strict';
import { makeHealthRecord, changeHealthRecords, totalRecordedCost } from '../healthRecords.ts';

const draft = { category: '병원 방문', date: '2026-01-01', note: ' 처방 메모 ', clinic: ' 병원 ', diagnosis: '검진', cost: '35000' };
test('진료 정보와 비용을 보존하고 공백을 제거', () => {
  const r = makeHealthRecord(draft);
  assert.deepEqual(r, { category: '병원 방문', date: '2026-01-01', note: '처방 메모', clinic: '병원', diagnosis: '검진', cost: 35000 });
});
test('잘못된 날짜 및 비용 거부', () => {
  for (const cost of ['-1', '1.5', '1e3', '1000000000', 'abc']) assert.throws(() => makeHealthRecord({...draft,cost}));
  assert.throws(() => makeHealthRecord({...draft,date:'2026-02-30'}));
  assert.throws(() => makeHealthRecord({...draft,date:'2999-01-01'}));
});
test('미입력 금액과 0원 구분', () => {
  assert.equal(makeHealthRecord({...draft,cost:''}).cost, undefined);
  assert.equal(makeHealthRecord({...draft,cost:'0'}).cost, 0);
});
test('기존 기록 유지, 수정 및 삭제, 의료비 합계', () => {
  const legacy = {category:'예방접종',date:'2025-01-01',note:'기존 기록'};
  const r = makeHealthRecord(draft);
  const records = changeHealthRecords([legacy],null,r);
  assert.deepEqual(records[0],legacy);
  assert.equal(totalRecordedCost(records),35000);
  const updated = changeHealthRecords(records,1,{...r,cost:10000});
  assert.equal(totalRecordedCost(updated),10000);
  assert.equal(records[1].cost,35000);
  assert.deepEqual(changeHealthRecords(updated,1,null),[legacy]);
  assert.throws(()=>changeHealthRecords(updated,10,null));
});

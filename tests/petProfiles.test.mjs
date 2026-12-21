import test from 'node:test';
import assert from 'node:assert/strict';
import { legacyKey, indexKey, petKey, loadPetStore, savePet, selectPet, makePetDetails, encodePet } from '../petProfiles.ts';

function mock(initial = {}) {
 const data = new Map(Object.entries(initial));
 return { data, async getItem(k) { return data.get(k) ?? null; }, async setItem(k,v) { data.set(k,v); } };
}
const legacy = { name:'몽이', species:'강아지', birthday:'2020-01-01', healthRecords:[{category:'병원 방문', date:'2026-01-01',note:'기존 기록', cost:3000}] };
test('기존 단일 프로필과 기록을 그대로 읽고 새 반려동물을 별도 키에 저장', async () => {
 const storage=mock({[legacyKey]:JSON.stringify(legacy)});
 const initial=await loadPetStore(storage);
 assert.deepEqual(initial,{pets:[{...legacy,id:'legacy'}],activeId:'legacy'});
 const second={id:'pet-second', name:'냥이', species:'고양이',birthday:''};
 const added=await savePet(storage,initial,second);
 assert.equal(added.activeId,second.id);
 assert.equal(storage.data.get(legacyKey),JSON.stringify(legacy));
 assert.deepEqual(await loadPetStore(storage),added);
});
test('반려동물 전환, 수정 및 재실행 후 서로 다른 진료기록 유지', async () => {
 const storage=mock({[legacyKey]:JSON.stringify(legacy)});
 let state=await loadPetStore(storage);
 state=await savePet(storage,state,{id:'pet-second',name:'냥이',species:'고양이',birthday:''});
 state=await savePet(storage,state,{...state.pets[1],healthRecords:[{category:'예방접종',date:'2026-02-01',note:'별도 기록'}]});
 state=await selectPet(storage,state,'legacy');
 state=await savePet(storage,state,{...state.pets[0],breed:'말티즈',weight:4.2});
 const restored=await loadPetStore(storage);
 assert.deepEqual(restored,state);
 assert.equal(restored.pets[0].healthRecords[0].note,'기존 기록');
 assert.equal(restored.pets[1].healthRecords[0].note,'별도 기록');
 assert.equal(restored.activeId,'legacy');
});
test('상세 항목 선택 입력과 체중 검증',()=>{
 const base={breed:' 말티즈 ',weight:'4.25',allergies:'',conditions:'',sex:'여아',neutered:'완료'};
 assert.equal(makePetDetails(base).weight,4.25);
 assert.equal(makePetDetails(base).breed,'말티즈');
 assert.equal(makePetDetails({...base,weight:''}).weight,undefined);
 for(const weight of ['0','-1','1e2','301','1.234','abc']) assert.throws(()=>makePetDetails({...base,weight}));
});
test('잘못된 인덱스를 덮어쓰지 않고 실패',async()=>{
 const storage=mock({[indexKey]:JSON.stringify({version:1,ids:['legacy','legacy'],activeId:'legacy'}),[legacyKey]:JSON.stringify(legacy)});
 await assert.rejects(()=>loadPetStore(storage));
 assert.equal(storage.data.get(legacyKey),JSON.stringify(legacy));
});
test('잘못된 전환과 과도한 저장 용량 차단',async()=>{
 const storage=mock();
 await assert.rejects(()=>selectPet(storage,{pets:[],activeId:null},'legacy'));
 assert.throws(()=>encodePet({...legacy,id:'legacy',photo:'x'.repeat(1_700_001)}));
});
test('신규 프로필 인덱스 저장 실패 시 기존 프로필 보존', async()=>{
 const storage=mock({[legacyKey]:JSON.stringify(legacy)});
 const initial=await loadPetStore(storage);
 const originalSet=storage.setItem;
 storage.setItem=async(k,v)=>{if(k===indexKey)throw Error('disk'); return originalSet(k,v)};
 await assert.rejects(()=>savePet(storage,initial,{id:'pet-second',name:'새 프로필',species:'기타',birthday:''}));
 assert.deepEqual(await loadPetStore(storage),initial);
});

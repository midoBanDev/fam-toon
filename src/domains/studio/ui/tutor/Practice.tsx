import React from 'react'
type Observation={pitch:'flat'|'up'|'down'|'unclear';stress:number|null;vowels?:string[]}
type Comparison={words:string[];mine:Observation;example:Observation}
export type Heard={prosody?:Comparison;text:string;uncertain:boolean;weak:string[];matched?:boolean;phones?:string}
const tips:Record<string,string>={
  R:'혀끝을 살짝 뒤로 당겨요. 입천장에는 닿지 않게 해요.',L:'혀끝을 윗니 뒤에 가볍게 대요.',
  B:'두 입술을 붙였다가 목소리와 함께 열어요.',F:'윗니를 아랫입술에 대고 바람을 내보내요.',
  V:'윗니를 아랫입술에 가볍게 대고 소리를 내요.',TH:'혀끝을 위아래 앞니 사이에 살짝 놓고 바람을 내보내요.',
  W:'입술을 동그랗게 모았다가 펼쳐요.',P:'두 입술을 다물었다가 공기를 내보내요.'}
export function practiceResult(target:string,h:Heard){
  const heard=h.text.toLowerCase().replace(/[^a-z]/g,'')
  const same=heard===target.toLowerCase().replace(/[^a-z]/g,'')&&!h.uncertain
  const match=same&&!h.weak?.length
  const tip=h.phones?.split(' ').map(s=>tips[s]).find(Boolean)
  if(same&&h.matched===true&&h.weak?.length){
    return {ok:true,phrase:'같은 단어로 들렸어요. 세부 발음은 판단하기 어려워요. 이제 원래 질문에 답해 볼까요?'}
  }
  if(match&&h.matched===false){
    const phrase='단어는 비슷하게 들렸지만 소리가 확실하지 않아요. '+(tip||'예시를 한 번 더 들어 보세요.')
    return {ok:false,phrase}
  }
  if(match)return {ok:true,phrase:'좋아요! 예시와 같은 말로 들렸어요. 이제 원래 질문에 답해 볼까요?'}
  const message=heard&&!h.uncertain&&!h.weak?.length?
    '받아쓴 말이 예시와 달라요. 첫소리에 집중해 봐요. ':'소리가 분명하지 않았어요. '
  return {ok:false,phrase:message+(tip||'천천히 듣고 한 번 더 말해 봐요.')}
}

const tones={up:'올라감 ↗',down:'내려감 ↘',flat:'비슷한 높이 →',unclear:'확인 어려움'}
function stress(info:Observation,words:string[]){
  if(info.stress===null)return '뚜렷하지 않음'
  return words.length===1?(info.stress+1)+'번째 음절':words[info.stress]
}
export function ComparisonCard({result,again,ready}:{result:Comparison;again:()=>void;ready:boolean}){
  const {mine,example,words}=result
  const tips=[]
  const hasStress=words.length>1||(example.vowels?.length||0)>1
  if(hasStress&&mine.stress!==null&&example.stress!==null&&example.stress!==mine.stress)
    tips.push('‘'+stress(example,words)+'’에 조금 더 힘을 줘 보세요.')
  if(mine.pitch!==example.pitch&&mine.pitch!=='unclear'&&example.pitch!=='unclear'){
    tips.push('끝소리를 '+(example.pitch==='up'?'살짝 올려':example.pitch==='down'?'살짝 내려':'비슷한 높이로 유지해')+' 보세요.')
  }
  return <section className="t-comparison" aria-label="내 발음 비교">
    <div className="t-between"><b>내 발음 비교</b><button disabled={!ready} onClick={again}>한 번 더 연습</button></div>
    <div className="t-measures"><span/><strong>미아</strong><strong>나</strong>
      {hasStress&&<><span>강세</span><span>{stress(example,words)}</span><span>{stress(mine,words)}</span></>}
      <span>끝소리</span><span>{tones[example.pitch]}</span><span>{tones[mine.pitch]}</span>
    </div>
    <small>{tips.join(' ')||'두 소리를 비교하며 다시 들어 보세요.'} 예시와 달라도 자연스러울 수 있어요.</small>
  </section>
}
export const trainable=(word:string)=>word.length<=120&&word.split(/\s+/).length<=16&&/^[a-z][a-z '’.,!?\-]*$/i.test(word)

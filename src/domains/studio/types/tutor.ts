export type Lesson = { ask: string; hint: string; samples: string[] }
export type Feedback = Lesson & {kind:'retry'|'next'; en:string; ko:string}
export type Phrase = {term:string;meaning:string;sentence:string}
export type Chat = {who:'teacher'|'student'; text:string; ko?:string}
export type Engine = 'local' | 'cloud'
export type Voice = 'neural'|'system'
export type Connection={verified:boolean;manual:boolean;locked:boolean;model:string;cap:number;used:number}
export type Info = {neural?:boolean;connection?:Connection;local:boolean; speech:boolean; cloud:boolean; words:Phrase[]}
export const lessons = [
  {title:'아침 식사',ask:'What did you have for breakfast?',hint:'아침으로 무엇을 먹었나요?',samples:['I had toast.', 'I ate rice and eggs.']},
  {title:'오늘의 날씨',ask:"What's the weather like today?",hint:'오늘 날씨는 어때요?',samples:["It's sunny.", "It's raining."]},
  {title:'좋아하는 동물',ask:"What's your favorite animal?",hint:'가장 좋아하는 동물은 무엇인가요?',samples:['I like cats.', 'My favorite animal is a fox.']},
  {title:'주말 계획',ask:'What do you want to do this weekend?',hint:'이번 주말에 무엇을 하고 싶나요?',samples:['I want to go hiking.', "I'd like to see a movie."]},
  {title:'카페에서',ask:'What would you like to drink?',hint:'무엇을 마시고 싶나요?',samples:["I'd like some tea.",'Can I have a latte?']},
  {title:'여행 이야기',ask:'Where would you like to travel?',hint:'어디로 여행을 가고 싶나요?',samples:["I'd love to visit Jeju.",'I want to go to London.']},
]
export const describe = (q:Lesson): Lesson => ({ask:q.ask,hint:q.hint,samples:q.samples})
// Give a correction OR the question's examples, never both.
export const englishText = (f:Feedback) => [
  ...(f.kind==='retry'&&!f.en?f.samples:[f.en]),f.ask,
].filter(Boolean).join('\n')
export const voiceText = (f:Feedback) => [f.ko,englishText(f)].join('\n')

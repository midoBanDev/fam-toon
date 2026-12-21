import React from 'react'

type Props={speaking?:boolean;listening?:boolean;topic:string}
// The teacher and classroom are drawn separately so the face can follow the audio.
export function Teacher({speaking,listening,topic}:Props){
  return <svg className={'mia'+(speaking?' talking':'')+(listening?' listening':'')} viewBox="0 0 610 420" role="img" aria-label="미아 선생님과 영어 교실" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="wall" x2="0" y2="1"><stop stopColor="var(--mia-wall-top, #f7eac6)"/><stop offset="1" stopColor="var(--mia-wall-base, #f1d59e)"/></linearGradient>
      <linearGradient id="leaf" x2="1" y2="1"><stop stopColor="#328578"/><stop offset="1" stopColor="#155e5b"/></linearGradient>
      <linearGradient id="sweater" x2=".8" y2="1"><stop stopColor="#fb9165"/><stop offset="1" stopColor="#e36245"/></linearGradient>
      <linearGradient id="skin" x2="0" y2="1"><stop stopColor="#ffdfba"/><stop offset="1" stopColor="#ffc89f"/></linearGradient>
      <linearGradient id="hair" x2=".7" y2="1"><stop stopColor="#67402e"/><stop offset="1" stopColor="#362631"/></linearGradient>
      <pattern id="stripe" width="22" height="35" patternUnits="userSpaceOnUse"><path d="M1 0v35" stroke="var(--mia-stripe, #e7a379)" strokeWidth="2"/></pattern>
    </defs>
    <path fill="url(#wall)" d="M0 0h610v420H0z"/>
    <path fill="var(--mia-beam, #fff4d6)" d="M0 58L256 0h101L107 420H0z" opacity=".66"/>
    <rect x="-18" y="39" width="178" height="235" rx="12" fill="var(--mia-window-shadow, #ddb987)"/>
    <rect x="-23" y="30" width="175" height="235" rx="12" fill="var(--mia-frame, #fffbeb)"/>
    <path fill="var(--mia-sky, #b8e0df)" d="M0 43h139v205H0z"/>
    <circle className="mia-sun" cx="62" cy="94" r="27" fill="#ffe698"/>
    <g className="mia-night" fill="#ffe7a4">
      <path d="M105 62a22 22 0 1 0 26 29A24 24 0 0 1 105 62Z"/>
      <path d="M48 74l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM20 103l1 5 5 1-5 1-1 5-1-5-5-1 5-1z"/>
      <circle cx="121" cy="119" r="2"/><circle cx="25" cy="65" r="1.8"/>
    </g>
    <path d="M0 150q20-31 42-4q32-47 64 3q16-9 33 7v21H0" fill="var(--mia-cloud, #fff9e6)"/>
    <path d="M0 225q1-47 33-44q32-6 42 34q22-39 64-21v54H0" fill="var(--mia-tree, #83b897)"/>
    <path d="M77 37v222M0 167h144" stroke="var(--mia-frame, #fffbeb)" strokeWidth="10"/>
    <path fill="#cc8e62" d="M0 260h167v12H0z"/>
    <path d="M0 316h610v104H0z" fill="var(--mia-panel, #eeb186)"/>
    <path d="M0 316h610v104H0z" fill="url(#stripe)"/>
    <rect x="204" y="44" width="384" height="231" rx="11" fill="#c78c5e"/>
    <rect x="207" y="38" width="380" height="229" rx="10" fill="var(--mia-board, #ffedbc)"/>
    <rect x="219" y="49" width="357" height="208" rx="4" fill="url(#leaf)"/>
    <path d="M449 166q52-9 94 2" fill="none" stroke="#f6d47d" strokeLinecap="round" strokeWidth="4"/>
    <text x="498" y="146" textAnchor="middle" fill="#fffbec" fontSize={topic.length>10?21:26} fontFamily="Georgia,serif" fontWeight="bold" fontStyle="italic">{topic}</text>
    <g fill="#fee3a0"><path d="M458 79l4 12 12 4-12 4-4 12-4-12-12-4 12-4zM530 183l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></g>
    <path d="M197 262h399" stroke="#cd8c50" strokeWidth="11" strokeLinecap="round"/>
    <path d="M503 253h24" stroke="#fff2d3" strokeWidth="7" strokeLinecap="round"/>
    <g transform="translate(82 334)">
      <path d="M0 8q-19-101 0-121M3 4Q-2-48 44-77M0-5Q-13-59-54-67" stroke="#386d57" strokeWidth="5" fill="none"/>
      <path d="M-6-66q-46-32-8-80q34 50 8 80M15-44q-5-48 51-53q-8 44-51 53M-20-36q-46 12-66-43q51-8 66 43M8-18q28-38 72-12q-17 30-72 12" fill="#4d9371"/>
      <path d="M-40-4h80l-13 57h-54z" fill="#f7cb65"/><rect x="-46" y="-10" width="92" height="16" rx="5" fill="#e79e45"/>
    </g>
    <g transform="translate(504 315)"><rect x="1" y="31" width="111" height="20" rx="5" fill="#2d6570"/><rect x="8" y="13" width="102" height="18" rx="5" fill="#e77c50"/><rect x="5" y="-6" width="91" height="19" rx="5" fill="#f6c55d"/><path d="M25 2h61M28 21h71M26 40h77" stroke="#fff1cf" strokeWidth="8"/></g>
    <path d="M0 369h610v51H0z" fill="var(--mia-desk, #b77958)"/><path d="M0 365h610v23H0z" fill="var(--mia-edge, #f3c486)"/>
    <g className="mia-body">
      <path d="M212 309q-71-56-30-173q49-95 150-73q111 24 98 166q8 54-36 80z" fill="url(#hair)"/>
      <path d="M134 436q10-118 111-139l105-1q103 22 121 140" fill="url(#sweater)"/>
      <path d="M261 268v47q36 48 75 0v-47" fill="#f6b487"/>
      <path d="M253 289l47 44q-7 39-46 19q-21-13-24-50zM344 289l-44 44q9 39 46 19q22-12 24-50z" fill="#fff6db"/>
      <path d="M300 334v92" stroke="#cc583b" strokeWidth="3"/>
      <circle cx="311" cy="370" r="5" fill="#ffe1a5"/><circle cx="311" cy="403" r="5" fill="#ffe1a5"/>
      <path d="M377 351l6 12 14 1-10 10 3 14-13-7-12 7 2-14-9-10 13-1z" fill="#ffe18a" stroke="#fff5d6" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M210 423l1-40M391 423l-1-33" stroke="#ca513d" strokeWidth="4" strokeLinecap="round"/>
      <g className="mia-head">
        <ellipse cx="329" cy="65" rx="67" ry="52" fill="url(#hair)"/>
        <path d="M279 63q41-30 97 7" stroke="#5caba1" strokeWidth="13" fill="none" strokeLinecap="round"/>
        <path d="M194 240Q139 87 280 57q121-24 147 92l-14 92" fill="url(#hair)"/>
        {[194,407].map(x=><g key={x}><ellipse cx={x} cy="219" rx="20" ry="24" fill="#f5b18a"/><circle cx={x} cy="242" r="8" fill="#ffd572" stroke="#fff1ce" strokeWidth="3"/></g>)}
        <path d="M195 176Q194 99 301 96q100-6 105 81v42q-3 76-102 85q-97-3-109-82z" fill="url(#skin)"/>
        <path d="M184 199Q157 64 295 63q121-3 124 133q-60-15-83-85q-42 70-152 88" fill="url(#hair)"/>
        <path d="M207 152q22-55 74-64M304 32q16-8 36-5" stroke="#966143" strokeWidth="9" strokeLinecap="round" fill="none" opacity=".65"/>
        <g className="mia-brows" stroke="#593332" strokeWidth="6" strokeLinecap="round" fill="none"><path d="M229 187q15-10 31-6M340 181q17-5 31 5"/></g>
        {[250,350].map(x=><g key={x}>
          <ellipse cx={x+(x<300?-19:19)} cy="247" rx="19" ry="10" fill="#f59377" opacity=".6"/>
          <g className="mia-eye"><ellipse cx={x} cy="218" rx="10" ry="15" fill="#372630"/><circle cx={x+3} cy="212" r="4" fill="#fff9ee"/></g>
          <circle cx={x} cy="221" r="39" fill="none" stroke="#49383a" strokeWidth="5"/>
          <path d={'M'+(x-29)+' 218q1-12 12-18'} stroke="white" strokeWidth="4" opacity=".62" fill="none" strokeLinecap="round"/>
        </g>)}
        <path d="M289 215q11-7 22 0M211 213l-15-7M389 213l15-7" stroke="#49383a" strokeWidth="5" fill="none"/>
        <path d="M299 223q-8 16 4 13" fill="none" stroke="#d78e72" strokeWidth="4" strokeLinecap="round"/>
        <g className="mia-mouth"><path d="M278 254q22 8 44 0q-2 24-22 24t-22-24" fill="#792f38"/><path d="M287 273q13-12 26 0q-13 11-26 0" fill="#f9857a"/><path d="M282 255q18 6 36 0l-4 6q-14 5-28 0" fill="#fff9ec"/></g>
      </g>
    </g>
  </svg>
}

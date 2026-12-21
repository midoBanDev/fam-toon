import React from 'react'
const paths={
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v4m-3 0h6',
  send:'M21 3 3 10l7 3 3 8 8-18ZM10 13 21 3',
  book:'M12 5Q7 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 0v15',
  chat:'M4 17Q-2 2 12 2q10 0 10 9t-10 9q-3 0-5-1l-5 3Z M8 10h.1M12 10h.1M16 10h.1',
  studio:'M2 6q0-2 2-2h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2zM10 9l5 3-5 3z',
  volume:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  stop:'M5 5h14v14H5z', close:'M6 6l12 12M6 18L18 6', check:'M4 12l5 5L20 6',
  arrow:'M4 12h16m-7-7 7 7-7 7', save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
  moon:'M20.5 14a9 9 0 0 1-10.6-10.6A9 9 0 1 0 20.5 14Z',
  sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  toast:'M5 19V9C-3 0 27 0 19 9v10q0 2-2 2H7q-2 0-2-2ZM9 12l1-1m4 5 1-1',
  animal:'M3 12V3l6 4q3-1 6 0l6-4v11q0 7-9 7t-9-9m5 1h.1m8 0h.1m-5 3h2',
  calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2', cup:'M3 8h14v7a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 9h2a3 3 0 0 1 0 6h-2M8 3v2m5-2v2',
  plane:'M9 14l-6-3 1-2 8 1 6-6q4-3 3 2l-7 7 1 8-2 1-3-6-4 3-3-1-1-3 2 1z',
}
export type IconName=keyof typeof paths
export function Icon({id,size=19}:{id:IconName;size?:number}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={paths[id]}/></svg>
}

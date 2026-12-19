import React from 'react';

const shapes = {
  right: <><path d="M4 12h15M13 6l6 6-6 6"/></>,
  left: <path d="M20 12H5m6-6-6 6 6 6"/>,
  diagonal: <path d="M6 18 18 6M8 6h10v10"/>,
  menu: <path d="M5 9h14M5 15h14"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  minus: <path d="M5 12h14"/>,
  play: <path d="M9 5.5v13l9-6.5z"/>,
  pause: <path d="M9 5.5v13m6-13v13"/>,
  reset: <path d="M4 11a8 8 0 1 1 1.6 6.3M4 5.5V11h5.5"/>,
  layers: <path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>,
  cube: <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9"/>,
  orbit: <><ellipse cx="12" cy="12" rx="9" ry="5" transform="rotate(-35 12 12)"/><circle cx="12" cy="12" r="1.5"/></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="m4.5 7 7.5 6 7.5-6"/></>
};

export default function Icon({name,className=''}) {
  return <svg className={'forma-icon '+className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{shapes[name]}</svg>;
}

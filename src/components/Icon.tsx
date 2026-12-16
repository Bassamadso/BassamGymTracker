import React from 'react';
import { I18nManager } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

const paths = {
  settings:
    'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  star: 'M12 2.5l3 6 6.6 1-4.8 4.7 1.2 6.6-6-3.1-6 3.1 1.2-6.6-4.8-4.7 6.6-1Z',
  swap: 'M3 7h17l-4-4M21 17H4l4 4',
  minus: 'M5 12h14',
  grip: 'M4 7h16M4 12h16M4 17h16',
  trophy:
    'M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2q0 6 5 6M18 5h4q0 6-5 6M12 14v6m-5 1h10',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  train: 'M6 6v12m-3-9v6M18 6v12m3-9v6M6 12h12m-17 0h2m18 0h2',
  plan: 'M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM8 3v4m8-4v4M3 10h18m-13 5 2.5 2.5L16 13',
  history: 'M3 11a9 9 0 1 1 2.2 7M3 5v6h6m3-4v5l3 2',
  library: 'M3 4h4v16H3zM10 4h3v16h-3zM16 5l3-1 3 15-3 1z',
  globe:
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z',
  play: 'M6 4.5a1 1 0 0 1 1.5-.9l12 7.5a1 1 0 0 1 0 1.8l-12 7.5a1 1 0 0 1-1.5-.9Z',
  playOutline: 'M8 4.5 19 12 8 19.5Z',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  next: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5',
  close: 'M6 6l12 12M6 18 18 6',
  filter:
    'M3 8h4m4 0h10M3 16h10m4 0h4M11 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  check: 'M5 12l5 5 9-10',
  edit: 'M4 16 16.5 3.5a1.5 1.5 0 0 1 2 0l2 2a1.5 1.5 0 0 1 0 2L8 20l-5 1ZM14 6l4 4',
  bolt: 'M14 2 4 14h7l-1 8 10-12h-7z',
  streak:
    'M12 22c-4 0-8-3-8-8 0-3 1.5-5 3-6 0 2 1 3 2 3 2-2 3-5 2-9 5 3 9 8 9 12 0 5-4 8-8 8Zm0 0c-4-1-4-5 0-8 4 3 4 7 0 8Z',
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  size = 20,
  color = colors.text,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path
        d={paths[name]}
        transform={
          name === 'train'
            ? 'rotate(-45 12 12)'
            : name === 'next' && I18nManager.isRTL
            ? 'translate(24 0) scale(-1 1)'
            : undefined
        }
        fill={name === 'play' || name === 'bolt' ? color : 'none'}
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export type IconName = 'chevron' | 'sliders' | 'refresh' | 'fill' | 'text' | 'stroke' | 'check' | 'arrow'

export interface Icon {
  size: number
  strokeWidth?: number
  viewBox: string
  path: string
}

export const ICONS: Readonly<Record<IconName, Icon>> = {
  chevron: { size: 12, strokeWidth: 1.5, viewBox: '1210 55 12 12', path: 'M1213,59.5 L1216,62.5 L1219,59.5' },
  sliders: {
    size: 16,
    viewBox: '1404 53 16 16',
    path: 'M1406.67,57.67 H1413.33 M1416,57.67 H1417.33 M1406.67,64.33 H1408 M1410.67,64.33 H1417.33 M1413.34,57.67 a1.33,1.33 0 1 0 2.66,0 a1.33,1.33 0 1 0 -2.66,0 M1408,64.33 a1.33,1.33 0 1 0 2.66,0 a1.33,1.33 0 1 0 -2.66,0',
  },
  refresh: {
    size: 16,
    viewBox: '1432 53 16 16',
    path: 'M1445.33,60.33 C1445.12,57.81 1443.16,55.79 1440.65,55.49 C1438.14,55.19 1435.76,56.7 1434.96,59.1 C1434.16,61.5 1435.16,64.13 1437.35,65.4 C1439.54,66.67 1442.32,66.22 1444,64.33 M1445.33,55.67 V60.33 H1440.67',
  },
  fill: { size: 14, viewBox: '0 0 14 14', path: 'M3.33,2.33 H10.67 a1,1 0 0 1 1,1 V10.67 a1,1 0 0 1 -1,1 H3.33 a1,1 0 0 1 -1,-1 V3.33 a1,1 0 0 1 1,-1 Z' },
  text: {
    size: 14,
    viewBox: '1156 149 14 14',
    path: 'M1158.92,153.08 V151.92 H1167.08 V153.08 M1163,151.92 V160.08 M1161.25,160.08 H1164.75',
  },
  stroke: { size: 14, viewBox: '1156 321 14 14', path: 'M1158.33,328 H1167.67' },
  check: { size: 14, viewBox: '1430 425 14 14', path: 'M1432.92,432.29 L1435.83,435.21 L1441.08,429.08' },
  arrow: { size: 16, viewBox: '392 1453 16 16', path: 'M404.67,1461 H395.33 M399.33,1465 L395.33,1461 L399.33,1457' },
}

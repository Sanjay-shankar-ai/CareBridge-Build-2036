import Slide01Title from './Slide01Title';
import Slide02Summary from './Slide02Summary';
import Slide03Problem from './Slide03Problem';
import Slide04Solution from './Slide04Solution';
import Slide05Users from './Slide05Users';
import Slide06MarketSize from './Slide06MarketSize';
import Slide07Dependencies from './Slide07Dependencies';
import Slide08Resilience from './Slide08Resilience';
import Slide09FirstUsers from './Slide09FirstUsers';
import Slide10Growth from './Slide10Growth';
import Slide11Closing from './Slide11Closing';

export const SLIDES = [
  { id: 1, name: 'Title', Component: Slide01Title },
  { id: 2, name: 'Summary of Key Points', Component: Slide02Summary },
  { id: 3, name: '1 · The Problem', Component: Slide03Problem },
  { id: 4, name: '1 · The Solution', Component: Slide04Solution },
  { id: 5, name: '2 · Our Users', Component: Slide05Users },
  { id: 6, name: '2 · Market Size', Component: Slide06MarketSize },
  { id: 7, name: '3 · Tools & Services', Component: Slide07Dependencies },
  { id: 8, name: '3 · Cost & Outage Plan', Component: Slide08Resilience },
  { id: 9, name: '4 · First Users', Component: Slide09FirstUsers },
  { id: 10, name: '4 · How We Grow', Component: Slide10Growth },
  { id: 11, name: 'Closing', Component: Slide11Closing },
];

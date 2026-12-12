import Svg, { Circle, Path, Rect } from "react-native-svg";

// Trazos tomados del diseño de Figma
const shapes = {
  logo: (
    <>
      <Path d="M4 5.5h16v11H10l-4 3v-3H4z" />
      <Path d="M8 11h.01m4 0h.01m4 0h.01" strokeWidth={2.8} />
    </>
  ),
  grid: (
    <>
      <Rect x="3.5" y="3.5" width="6" height="6" rx="1.2" />
      <Rect x="14.5" y="3.5" width="6" height="6" rx="1.2" />
      <Rect x="3.5" y="14.5" width="6" height="6" rx="1.2" />
      <Rect x="14.5" y="14.5" width="6" height="6" rx="1.2" />
    </>
  ),
  boards: (
    <>
      <Rect x="7" y="3.5" width="13.5" height="13.5" rx="2" />
      <Path d="M3.5 8.5v10a2 2 0 0 0 2 2h10M11 8h5.5M11 12h5.5" />
    </>
  ),
  plus: <Path d="M12 5v14M5 12h14" />,
  user: (
    <>
      <Circle cx="12" cy="8" r="3.5" />
      <Path d="M4.5 20v-1.5A4.5 4.5 0 0 1 9 14h6a4.5 4.5 0 0 1 4.5 4.5V20" />
    </>
  ),
  backspace: (
    <>
      <Path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z" />
      <Path d="m13 9 6 6m0-6-6 6" />
    </>
  ),
  trash: (
    <Path d="M4 6.5h16M9 6.5V4h6v2.5M6 6.5l1 13h10l1-13M10 10v6m4-6v6" />
  ),
  sound: (
    <Path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6m2.8-8.8a8 8 0 0 1 0 11.6" />
  ),
  stop: <Rect x="6" y="6" width="12" height="12" rx="2" />,
  check: <Path d="m5 12 4 4L19 6" />,
  close: <Path d="m6 6 12 12M18 6 6 18" />,
  arrow: <Path d="M4 12h15m-6-6 6 6-6 6" />,
  back: <Path d="M20 12H5m6-6-6 6 6 6" />,
  home: (
    <>
      <Path d="m3 11 9-7 9 7M5 10v10h14V10" />
      <Path d="M10 20v-6h4v6" />
    </>
  ),
  help: (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M9.5 9a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.1 1-1.1 1.7m0 3.1h.01" />
    </>
  ),
  family: (
    <>
      <Circle cx="9" cy="7.5" r="3" />
      <Path d="M3 20v-2a4.5 4.5 0 0 1 4.5-4.5h3A4.5 4.5 0 0 1 15 18v2m6 0v-2a4 4 0 0 0-3.5-4m-2-9a3 3 0 0 1 0 6" />
    </>
  ),
  chart: <Path d="M3.5 20.5h17M6.5 17v-5M12 17V5m5.5 12V9" />,
  search: (
    <>
      <Circle cx="11" cy="11" r="6.5" />
      <Path d="m16 16 4.5 4.5" />
    </>
  ),
  camera: (
    <>
      <Path d="M4 7.5h3.5L9 5h6l1.5 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z" />
      <Circle cx="12" cy="13" r="3.5" />
    </>
  ),
  image: (
    <>
      <Rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <Circle cx="8.5" cy="9.5" r="1.5" />
      <Path d="m4 17 5-4.5 3.5 3L16 12l4.5 4" />
    </>
  ),
  edit: <Path d="M4 20h4L19.5 8.5l-4-4L4 16zM13 7l4 4" />,
  archive: (
    <Path d="M3.5 4.5h17v4h-17zM5 8.5v11h14v-11M10 12.5h4" />
  ),
  logout: <Path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />,
  eye: (
    <>
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <Circle cx="12" cy="12" r="3" />
    </>
  ),
};

export default function Icon({ name, size = 22, color = "#242139" }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[name]}
    </Svg>
  );
}

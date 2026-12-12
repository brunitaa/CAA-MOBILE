import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "../../components/ui/icon";
import { palette } from "../../constants/theme";
import { useRequireSession } from "../../hooks/use-require-session";

const tabs = [
  { name: "pictograms", title: "Pictogramas", icon: "grid" },
  { name: "grids", title: "Tableros", icon: "boards" },
  { name: "speaker-stats", title: "Resumen", icon: "chart" },
  { name: "speaker-selection", title: "Personas", icon: "family" },
  { name: "profile", title: "Perfil", icon: "user" },
];

export default function CaregiverLayout() {
  const insets = useSafeAreaInsets();
  useRequireSession();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.softText,
        tabBarInactiveTintColor: "#504762",
        tabBarActiveBackgroundColor: palette.soft,
        tabBarItemStyle: {
          paddingHorizontal: 0,
          marginVertical: 5,
          borderRadius: 12,
          overflow: "hidden",
        },
        tabBarStyle: {
          height: 66 + insets.bottom,
          paddingBottom: insets.bottom,
          backgroundColor: palette.surface,
          borderTopWidth: 1,
          borderTopColor: palette.border,
        },
        tabBarLabelPosition: "below-icon",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color }) => <Icon name={icon} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}

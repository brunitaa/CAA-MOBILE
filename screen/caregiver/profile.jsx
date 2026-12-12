import { useRouter } from "expo-router";
import { useContext, useEffect, useState } from "react";
import { Text } from "react-native";
import PreferencesPanel from "../../components/preferencesPanel";
import { Button, Card, Screen, text } from "../../components/ui/kit";
import { CaregiverContext } from "../../context/caregiverContext";
import { getProfileRequest } from "../../services/caregiverService";

export default function CaregiverProfile() {
  const { userCaregiver, token, logout } = useContext(CaregiverContext);
  const router = useRouter();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    if (!token) return;
    getProfileRequest(token)
      .then((res) => setProfile(res.data))
      .catch((err) =>
        console.warn("No se pudo cargar el perfil:", err?.message)
      );
  }, [token]);

  const handleLogout = async () => {
    await logout();
    router.dismissTo("/");
  };

  return (
    <Screen title="Perfil" tab scroll>
      <Card title={profile?.username ?? userCaregiver?.username ?? "Mi cuenta"}>
        {profile?.email ? (
          <Text style={text.muted}>{profile.email}</Text>
        ) : null}
        <Button
          variant="danger"
          icon="logout"
          label="Cerrar sesión"
          onPress={handleLogout}
        />
      </Card>
      <Card title="Preferencias y accesibilidad">
        <PreferencesPanel />
      </Card>
    </Screen>
  );
}

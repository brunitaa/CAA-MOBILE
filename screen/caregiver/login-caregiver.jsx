import { useRouter } from "expo-router";
import { useContext, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  Button,
  Card,
  EmptyState,
  Field,
  LinkText,
  Loading,
  Message,
  Screen,
  text,
} from "../../components/ui/kit";
import { CaregiverContext } from "../../context/caregiverContext";
import { getCaregiverToken } from "../../utils/tokenStorage";

export default function LoginCaregiverScreen() {
  const router = useRouter();
  const {
    login,
    logout,
    loading: contextLoading,
    userCaregiver,
    validateSession,
  } = useContext(CaregiverContext);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      if (isChecking) return;
      setIsChecking(true);

      try {
        const token = await getCaregiverToken();
        if (!token) {
          setIsChecking(false);
          return;
        }

        const res = await validateSession();

        if (res.valid && res.user?.role === "caregiver") {
          router.replace("/caregiver/speaker-selection");
        } else {
          setIsChecking(false);
        }
      } catch (err) {
        console.error("Error validating session:", err);
        setIsChecking(false);
      }
    };

    checkSession();
  }, []);

  const handleLogin = async () => {
    setError("");
    if (!email || !password) {
      setError("Por favor completa todos los campos");
      return;
    }

    setLoading(true);
    try {
      const res = await login(email.trim(), password);
      if (!res.success) {
        setError(res.message);
        return;
      }

      router.replace("/caregiver/speaker-selection");
    } catch (err) {
      console.error("Login error:", err);
      setError("Error al iniciar sesión. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  };

  const goHome = () => router.dismissTo("/");

  if (contextLoading || loading) {
    return <Loading label="Entrando…" />;
  }

  if (userCaregiver) {
    return (
      <Screen title="Familia o cuidador" onBack={goHome}>
        <EmptyState icon="family" title="Ya iniciaste sesión">
          <Button
            variant="primary"
            icon="arrow"
            label="Continuar"
            onPress={() => router.replace("/caregiver/speaker-selection")}
          />
          <Button
            variant="danger"
            icon="logout"
            label="Cerrar sesión"
            onPress={async () => {
              await logout();
              router.dismissTo("/");
            }}
          />
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen title="Inicia sesión" onBack={goHome} scroll>
      <Card>
        <Text style={text.muted}>
          Entra con tu cuenta de familia o cuidador.
        </Text>
        <Field
          label="Correo electrónico"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <Field
          label="Contraseña"
          value={password}
          onChangeText={setPassword}
          secure
          autoCapitalize="none"
          autoComplete="current-password"
          onSubmitEditing={handleLogin}
        />
        <Message>{error}</Message>
        <Button variant="primary" label="Iniciar sesión" onPress={handleLogin} />
        <LinkText
          label="¿Olvidaste tu contraseña?"
          onPress={() => router.push("/forgot-password")}
        />
      </Card>
      <View style={styles.register}>
        <Text style={text.muted}>¿No tienes cuenta?</Text>
        <LinkText
          label="Regístrate"
          onPress={() => router.push("/register-caregiver")}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  register: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
});

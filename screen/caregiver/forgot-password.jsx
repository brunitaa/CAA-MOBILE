import { useRouter } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import {
  Button,
  Card,
  Field,
  LinkText,
  Message,
  Screen,
  text,
} from "../../components/ui/kit";
import {
  changePasswordRequest,
  requestPasswordTokenRequest,
} from "../../services/caregiverService";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState("email"); // email | reset | done
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const run = async (action, fallback) => {
    setError("");
    setLoading(true);
    try {
      await action();
    } catch (err) {
      setError(err?.message || fallback);
    } finally {
      setLoading(false);
    }
  };

  const requestCode = () =>
    run(async () => {
      await requestPasswordTokenRequest({ email: email.trim() });
      setStep("reset");
    }, "No se pudo enviar el código.");

  const changePassword = () => {
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    run(async () => {
      await changePasswordRequest({
        email: email.trim(),
        token: code.trim(),
        newPassword: password,
      });
      setStep("done");
    }, "No se pudo cambiar la contraseña.");
  };

  return (
    <Screen
      title="Recuperar contraseña"
      onBack={() => (step === "reset" ? setStep("email") : router.back())}
      scroll
    >
      <Card>
        {step === "email" ? (
          <>
            <Text style={text.muted}>
              Escribe el correo de tu cuenta y te enviaremos un código.
            </Text>
            <Field
              label="Correo electrónico"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            <Message>{error}</Message>
            <Button
              variant="primary"
              label="Enviar código"
              loading={loading}
              disabled={!email.trim()}
              onPress={requestCode}
            />
          </>
        ) : null}

        {step === "reset" ? (
          <>
            <Text style={text.muted}>
              Enviamos un código a {email.trim()}. Caduca en 15 minutos.
            </Text>
            <Field
              label="Código"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              maxLength={6}
            />
            <Field
              label="Contraseña nueva"
              hint="Al menos 6 caracteres."
              value={password}
              onChangeText={setPassword}
              secure
              autoCapitalize="none"
              autoComplete="new-password"
            />
            <Message>{error}</Message>
            <Button
              variant="primary"
              icon="check"
              label="Cambiar contraseña"
              loading={loading}
              disabled={code.trim().length < 6 || !password}
              onPress={changePassword}
            />
            <LinkText label="Enviar otro código" onPress={requestCode} />
          </>
        ) : null}

        {step === "done" ? (
          <>
            <Text style={text.body}>Tu contraseña se ha cambiado.</Text>
            <Button
              variant="primary"
              icon="arrow"
              label="Iniciar sesión"
              onPress={() => router.dismissTo("/login")}
            />
          </>
        ) : null}
      </Card>
    </Screen>
  );
}

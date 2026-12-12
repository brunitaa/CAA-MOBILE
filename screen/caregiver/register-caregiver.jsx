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
  registerCaregiverRequest,
  resendOTPRequest,
  verifyOTPRequest,
} from "../../services/caregiverService";

export default function RegisterCaregiverScreen() {
  const router = useRouter();
  const [step, setStep] = useState("account"); // account | code | done
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const run = async (action, fallback) => {
    setError("");
    setNotice("");
    setLoading(true);
    try {
      await action();
    } catch (err) {
      setError(err?.message || fallback);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = () => {
    if (!name.trim() || !email.trim() || !password) {
      setError("Completa todos los campos.");
      return;
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    run(async () => {
      await registerCaregiverRequest({
        username: name.trim(),
        email: email.trim(),
        password,
      });
      setStep("code");
    }, "No se pudo crear la cuenta.");
  };

  const handleVerify = () =>
    run(async () => {
      await verifyOTPRequest({ email: email.trim(), otp: code.trim() });
      setStep("done");
    }, "No se pudo comprobar el código.");

  const handleResend = () =>
    run(async () => {
      await resendOTPRequest({ email: email.trim() });
      setNotice("Te enviamos un código nuevo.");
    }, "No se pudo enviar el código.");

  if (step === "done") {
    return (
      <Screen title="Cuenta lista" scroll>
        <Card>
          <Text style={text.body}>
            Hola, {name.trim()}. Tu correo está confirmado y ya puedes entrar.
          </Text>
          <Button
            variant="primary"
            icon="arrow"
            label="Iniciar sesión"
            onPress={() => router.dismissTo("/login")}
          />
        </Card>
      </Screen>
    );
  }

  if (step === "code") {
    return (
      <Screen
        title="Confirma tu correo"
        onBack={() => setStep("account")}
        scroll
      >
        <Card>
          <Text style={text.muted}>
            Enviamos un código de 6 números a {email.trim()}. Caduca en 5
            minutos.
          </Text>
          <Field
            label="Código"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            maxLength={6}
          />
          <Message>{error}</Message>
          <Message tone="info">{notice}</Message>
          <Button
            variant="primary"
            icon="check"
            label="Confirmar"
            loading={loading}
            disabled={code.trim().length < 6}
            onPress={handleVerify}
          />
          <LinkText label="Enviar otro código" onPress={handleResend} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen title="Registrarme" onBack={() => router.back()} scroll>
      <Card>
        <Text style={text.muted}>
          Crea una cuenta de familia o cuidador. Después podrás añadir a las
          personas que acompañas.
        </Text>
        <Field
          label="Nombre"
          value={name}
          onChangeText={setName}
          autoComplete="name"
          maxLength={30}
        />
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
          label="Crear cuenta"
          loading={loading}
          onPress={handleRegister}
        />
        <LinkText
          label="Ya tengo cuenta"
          onPress={() => router.dismissTo("/login")}
        />
      </Card>
    </Screen>
  );
}

import { useRouter } from "expo-router";
import { useContext, useState } from "react";
import { Text, View } from "react-native";
import {
  Button,
  Card,
  Chip,
  Field,
  Message,
  Screen,
  text,
} from "../../components/ui/kit";
import { CaregiverContext } from "../../context/caregiverContext";
import { createSpeakerRequest } from "../../services/SpeakerService";

const genders = [
  { value: "female", label: "Femenino" },
  { value: "male", label: "Masculino" },
  { value: "other", label: "Otro" },
];

export default function CreateSpeakerScreen() {
  const router = useRouter();
  const { token } = useContext(CaregiverContext);
  const [username, setUsername] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const goBack = () =>
    router.canGoBack()
      ? router.back()
      : router.dismissTo("/caregiver/speaker-selection");

  const handleCreate = async () => {
    const years = Number(age);
    if (!username.trim() || !age || !gender) {
      setError("Completa todos los campos.");
      return;
    }
    if (!Number.isInteger(years) || years < 1 || years > 120) {
      setError("Escribe una edad válida.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await createSpeakerRequest(
        { username: username.trim(), age: years, gender },
        token
      );
      goBack();
    } catch (err) {
      setError(
        err?.message?.includes("Unique constraint")
          ? "Ese nombre ya está en uso. Prueba con otro."
          : err?.message || "No se pudo añadir a la persona."
      );
      setLoading(false);
    }
  };

  return (
    <Screen title="Añadir persona" onBack={goBack} scroll>
      <Card>
        <Text style={text.muted}>
          Añade a la persona que usará el tablero para comunicarse.
        </Text>
        <Field
          label="Nombre"
          value={username}
          onChangeText={setUsername}
          maxLength={30}
        />
        <Field
          label="Edad"
          value={age}
          onChangeText={setAge}
          keyboardType="number-pad"
          maxLength={3}
        />
        <View style={{ gap: 6 }}>
          <Text style={text.label}>Género</Text>
          <View
            accessibilityRole="radiogroup"
            style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
          >
            {genders.map((option) => (
              <Chip
                key={option.value}
                role="radio"
                label={option.label}
                selected={gender === option.value}
                onPress={() => setGender(option.value)}
              />
            ))}
          </View>
        </View>
        <Message>{error}</Message>
        <Button
          variant="primary"
          icon="check"
          label="Añadir persona"
          loading={loading}
          onPress={handleCreate}
        />
      </Card>
    </Screen>
  );
}

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext, useState } from "react";
import PersonCard from "../../components/personCard";
import {
  Button,
  EmptyState,
  Loading,
  Message,
  Screen,
} from "../../components/ui/kit";
import { CaregiverContext } from "../../context/caregiverContext";
import { SelectedSpeakerContext } from "../../context/selectedSpeakerContext";
import { getCaregiverToken } from "../../utils/tokenStorage";

export default function SpeakerSelectionScreen() {
  const router = useRouter();
  const { userCaregiver, speakers, getMySpeakers, validateSession } =
    useContext(CaregiverContext);
  const { selectedSpeaker, setSelectedSpeaker } = useContext(
    SelectedSpeakerContext
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSpeakers = async () => {
    setError("");
    if (!userCaregiver) {
      const session = await validateSession();
      if (!session.valid) {
        router.replace("/login");
        return;
      }
    }
    const res = await getMySpeakers(await getCaregiverToken());
    if (!res.success) setError("No pudimos cargar las personas.");
    setLoading(false);
  };

  // Al volver de "Añadir persona" la lista se actualiza
  useFocusEffect(
    useCallback(() => {
      fetchSpeakers();
    }, [userCaregiver])
  );

  const handleSelect = (speaker) => {
    setSelectedSpeaker({ id: speaker.id, username: speaker.username });
    router.push("/caregiver/speaker-stats");
  };

  if (loading) return <Loading label="Cargando personas…" />;

  const addButton = (
    <Button
      variant="primary"
      icon="plus"
      label="Añadir persona"
      onPress={() => router.push("/create-speaker")}
    />
  );

  if (!speakers.length && !error) {
    return (
      <Screen title="Personas" tab>
        <EmptyState
          icon="family"
          title="Aún no hay personas"
          text="Añade a la persona que acompañas para preparar sus tableros."
        >
          {addButton}
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen
      title="Personas"
      subtitle="Elige a quién quieres acompañar."
      tab
      scroll
    >
      <Message>{error}</Message>
      {error ? <Button label="Reintentar" onPress={fetchSpeakers} /> : null}
      {speakers.map((speaker) => (
        <PersonCard
          key={speaker.id}
          name={speaker.username}
          selected={speaker.id === selectedSpeaker?.id}
          onPress={() => handleSelect(speaker)}
        />
      ))}
      {addButton}
    </Screen>
  );
}

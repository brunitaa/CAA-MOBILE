import { useLocalSearchParams, useRouter } from "expo-router";
import { jwtDecode } from "jwt-decode";
import { useContext, useEffect, useState } from "react";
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
import { SelectedSpeakerLoginContext } from "../../context/selectSpeakerLoginContext";
import { getCaregiverToken } from "../../utils/tokenStorage";

export default function SpeakerLoginSelectionScreen() {
  const router = useRouter();
  const { change } = useLocalSearchParams(); // llega desde "Cambiar de persona"
  const { getMySpeakers } = useContext(CaregiverContext);
  const { selectedSpeaker: currentSpeaker, setSelectedSpeaker } = useContext(
    SelectedSpeakerContext
  );
  const {
    selectSpeakerLogin,
    loading: entering,
    selectedSpeaker: loggedSpeaker,
  } = useContext(SelectedSpeakerLoginContext);

  const [status, setStatus] = useState("loading"); // loading | ready | signedOut | error
  const [speakers, setSpeakers] = useState([]);
  const [error, setError] = useState("");

  const loadSpeakers = async () => {
    setStatus("loading");
    setError("");
    const token = await getCaregiverToken();
    if (!token) {
      setStatus("signedOut");
      return;
    }
    const res = await getMySpeakers(token);
    setSpeakers(res.speakers || []);
    setStatus(res.success ? "ready" : "error");
  };

  // Solo al abrir la pantalla
  useEffect(() => {
    const open = async () => {
      // Ya entró antes y sigue siendo la misma persona: directo a su tablero
      const sameSpeaker =
        loggedSpeaker && loggedSpeaker.id === currentSpeaker?.id;
      if (!change && sameSpeaker && (await getCaregiverToken())) {
        router.replace("/speaker-grid");
        return;
      }
      await loadSpeakers();
    };
    open();
  }, []);

  const handleSelectSpeaker = async (speaker) => {
    setError("");
    const token = await getCaregiverToken();
    if (!token) {
      setStatus("signedOut");
      return;
    }
    const decoded = jwtDecode(token);
    const caregiverId = Number(decoded.userId || decoded.id || decoded.sub);
    const result = await selectSpeakerLogin(caregiverId, speaker.id, token);
    if (!result.success) {
      setError(result.message || "No se pudo entrar. Inténtalo de nuevo.");
      return;
    }
    // El tablero usa esta persona para cargar, sugerir y guardar
    await setSelectedSpeaker({ id: speaker.id, username: speaker.username });
    router.replace("/speaker-grid");
  };

  if (status === "loading" || entering) {
    return <Loading label={entering ? "Abriendo tu tablero…" : "Cargando…"} />;
  }

  const goHome = () => router.dismissTo("/");

  if (status === "signedOut") {
    return (
      <Screen title="Usuario" onBack={goHome}>
        <EmptyState
          icon="family"
          title="Falta iniciar sesión"
          text="Un familiar o cuidador debe entrar una vez con su cuenta en este dispositivo."
        >
          <Button
            variant="primary"
            icon="arrow"
            label="Iniciar sesión"
            onPress={() => router.replace("/login")}
          />
        </EmptyState>
      </Screen>
    );
  }

  if (status === "error") {
    return (
      <Screen title="Usuario" onBack={goHome}>
        <EmptyState
          icon="help"
          title="No pudimos cargar las personas"
          text="Revisa la conexión a internet y vuelve a intentarlo."
        >
          <Button variant="primary" label="Reintentar" onPress={loadSpeakers} />
        </EmptyState>
      </Screen>
    );
  }

  if (!speakers.length) {
    return (
      <Screen title="Usuario" onBack={goHome}>
        <EmptyState
          icon="user"
          title="Aún no hay personas"
          text="Añade a la persona que usará el tablero desde Familia o cuidador."
        >
          <Button
            variant="primary"
            icon="arrow"
            label="Ir a Familia o cuidador"
            onPress={() => router.replace("/login")}
          />
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen
      title="¿Quién eres?"
      subtitle="Toca tu nombre para abrir tu tablero."
      onBack={goHome}
      scroll
    >
      <Message>{error}</Message>
      {speakers.map((speaker) => (
        <PersonCard
          key={speaker.id}
          name={speaker.username}
          onPress={() => handleSelectSpeaker(speaker)}
        />
      ))}
    </Screen>
  );
}

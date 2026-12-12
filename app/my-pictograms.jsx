import { useRouter } from "expo-router";
import PictogramsLibraryScreen from "../screen/caregiver/pictogramsLibrary";

// La biblioteca abierta desde el tablero: fuera de las pestañas del cuidador y con botón para volver
export default function MyPictogramsScreen() {
  const router = useRouter();
  return (
    <PictogramsLibraryScreen
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/speaker-grid")
      }
    />
  );
}

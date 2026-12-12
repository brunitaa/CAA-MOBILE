import { useRouter } from "expo-router";
import GridForm from "../../components/gridForm";
import { Button, EmptyState, Screen } from "../../components/ui/kit";
import { useSelectedGrid } from "../../context/selectedGridContext";

export default function EditGridScreen() {
  const router = useRouter();
  const { selectedGrid } = useSelectedGrid();

  if (!selectedGrid) {
    return (
      <Screen title="Editar tablero">
        <EmptyState title="No hay ningún tablero elegido">
          <Button
            variant="primary"
            label="Ver tableros"
            onPress={() => router.dismissTo("/caregiver/grids")}
          />
        </EmptyState>
      </Screen>
    );
  }

  return <GridForm key={selectedGrid.id} grid={selectedGrid} />;
}

import { useRouter } from "expo-router";
import { useContext } from "react";
import PictogramForm from "../../components/pictogramForm";
import { Button, EmptyState, Screen } from "../../components/ui/kit";
import { SelectedPictogramContext } from "../../context/selectedPictogramContext";

export default function EditPictogramScreen() {
  const router = useRouter();
  const { selectedPictogram } = useContext(SelectedPictogramContext);

  if (!selectedPictogram) {
    return (
      <Screen title="Editar pictograma">
        <EmptyState icon="grid" title="No hay ningún pictograma elegido">
          <Button
            variant="primary"
            label="Ver pictogramas"
            onPress={() => router.dismissTo("/caregiver/pictograms")}
          />
        </EmptyState>
      </Screen>
    );
  }

  return (
    <PictogramForm key={selectedPictogram.id} pictogram={selectedPictogram} />
  );
}

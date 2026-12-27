import { getResidences } from "@/lib/residences-service";
import { SolenneExperience } from "@/components/SolenneExperience";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { residences } = await getResidences();

  return <SolenneExperience initialResidences={residences} />;
}

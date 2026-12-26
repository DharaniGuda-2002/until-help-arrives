import { Screen } from '@/components/Screen';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { SituationRow, StormOutageRow } from '@/modules/emergency/SituationRow';

export default function Category() {
  return (
    <Screen
      kind="emergency"
      title="Choose the closest match."
      subtitle="You can go back and change this."
    >
      <DangerNotice />
      <SituationRow id="kitchen_fire" />
      <SituationRow id="other_fire" />
      <SituationRow id="extreme_heat" />
      <StormOutageRow />
      <SituationRow id="carbon_monoxide" />
      <SituationRow id="medical_emergency" />
      <SituationRow id="gas_leak" />
    </Screen>
  );
}

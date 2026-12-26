import { useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import CloudLightning from 'lucide-react-native/icons/cloud-lightning';
import Cross from 'lucide-react-native/icons/cross';
import Flame from 'lucide-react-native/icons/flame';
import Sun from 'lucide-react-native/icons/sun';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Waves from 'lucide-react-native/icons/waves';
import Zap from 'lucide-react-native/icons/zap';

import { LinkRow } from '@/components/LinkRow';

import { findSituation, type SituationId } from './situations';

const icons: Record<SituationId, LucideIcon> = {
  kitchen_fire: Flame,
  other_fire: Flame,
  extreme_heat: Sun,
  severe_storm: CloudLightning,
  flooding: Waves,
  power_outage: Zap,
  carbon_monoxide: TriangleAlert,
  medical_emergency: Cross,
  gas_leak: TriangleAlert,
};

interface SituationRowProps {
  id: SituationId;
  /** Keeps the 911 instruction on the guide when danger was already reported. */
  escalated?: boolean;
}

export function SituationRow({ id, escalated = false }: SituationRowProps) {
  const router = useRouter();
  const situation = findSituation(id)!;
  return (
    <LinkRow
      title={situation.title}
      description={situation.description}
      icon={icons[id]}
      onPress={() =>
        router.push({
          pathname: '/emergency/guide/[scenarioId]',
          params: { scenarioId: id, ...(escalated && { escalated: 'true' }) },
        })
      }
    />
  );
}

export function StormOutageRow() {
  const router = useRouter();
  return (
    <LinkRow
      title="Storm or power outage"
      description="Severe weather, flooding or power loss."
      icon={CloudLightning}
      onPress={() => router.push('/emergency/storm-outage')}
    />
  );
}

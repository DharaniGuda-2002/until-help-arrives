
import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { AlertCard } from '@/modules/alerts/AlertCard';
import { refreshAlerts, statusText, useAlerts } from '@/modules/alerts/alerts';
import { OfficialSources } from '@/modules/emergency/OfficialSources';
import { CityPicker } from '@/modules/map/CityPicker';
import { useCityChoice } from '@/modules/settings/settings';

const localSources = [
  { name: 'National Weather Service Raleigh', url: 'https://www.weather.gov/rah/' },
  { name: 'City of Raleigh', url: 'https://raleighnc.gov/' },
  { name: 'City of Durham', url: 'https://www.durhamnc.gov/' },
] as const;

export default function WeatherAlerts() {
  const [city, setCity] = useCityChoice();
  const summary = useAlerts(city);
  const hasOthers = useAlerts().alerts.length > summary.alerts.length;
  return (
    <Screen
      kind="stack"
      title="Weather alerts"
      subtitle="From the National Weather Service, for Wake and Durham counties."
    >
      <CityPicker city={city} onChange={setCity} />
      <NoticeCard
        tone={summary.isCurrent || summary.isChecking ? 'information' : 'warning'}
        title={summary.isCurrent ? 'Latest check' : 'Not up to date'}
        text={statusText(summary)}
      />
      {hasOthers && (
        <NoticeCard
          tone="warning"
          title="More alerts nearby"
          text="There are other alerts for Raleigh–Durham. Choose Raleigh–Durham above to see them."
        />
      )}
      {summary.alerts.map((alert) => (
        <AlertCard key={alert.id} alert={alert} />
      ))}
      <Button label="Check again" variant="secondary" onPress={() => void refreshAlerts()} />
      <OfficialSources sources={localSources} />
    </Screen>
  );
}

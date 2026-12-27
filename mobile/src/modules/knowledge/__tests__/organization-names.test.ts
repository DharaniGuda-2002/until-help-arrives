import { organizationNames } from '../release';

it('names an organization once, even with two of its pages', () => {
  const page = (organization: string, id: string) => ({ id, organization, url: `https://${id}` });
  expect(organizationNames([page('Org A', '1'), page('Org B', '2'), page('Org A', '3')])).toBe(
    'Org A, Org B',
  );
});

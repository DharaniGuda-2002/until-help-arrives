import { expo } from '../../app.json';

// The build tools and libraries add these, but no feature uses them.
it.each(['SYSTEM_ALERT_WINDOW', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE'])(
  'keeps %s out of the Android app',
  (name) => {
    expect(expo.android).toHaveProperty(
      'blockedPermissions',
      expect.arrayContaining([`android.permission.${name}`]),
    );
  },
);
